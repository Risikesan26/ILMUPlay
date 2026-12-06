"use client";

import * as Blockly from "blockly";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Compass, HelpCircle, Puzzle, Sparkles, X } from "lucide-react";
import { diagnoseMissionCode, type TargetDiagnostic } from "@/lib/mission-guide";

// ---------------------------------------------------------------------------
// Detailed Scratch-style Block Coding for all 5 Wau Adventure missions.
//
// Each mission defines its FULL connected block program (Event Hat -> Variable
// setup -> Control / Loop C-blocks -> Game Actions -> Return Cap) mirroring the
// starter JavaScript 1-to-1, so students read real control flow and edit the
// white value pill(s) inside the program to repair the bug.
// ---------------------------------------------------------------------------

type BlockCategory = "event" | "variable" | "control" | "loop" | "action" | "return";

type PatchOption = {
  /** Human-readable dropdown label shown on the block */
  label: string;
  /** Exact JavaScript value inserted into the source */
  value: string;
};

type Patch = {
  line: string;
  options?: PatchOption[];
  min?: number;
  max?: number;
};

type BlockNode = {
  /** Stable identifier within the mission */
  id: string;
  category: BlockCategory;
  /** Block shape in the stack */
  kind: "hat" | "statement" | "container" | "cap";
  /** Text template (uses `%1` where an editable field belongs) */
  label: string;
  /** Hover tooltip showing the equivalent JavaScript line */
  jsHint: string;
  /** Index into `fields[mission]` if this block contains an editable bug field */
  patchIndex?: number;
  /** Nested child blocks inside a C-shaped `container` block (if / repeat) */
  children?: BlockNode[];
};

const CATEGORY_META: Record<BlockCategory, { label: string; color: string }> = {
  event:    { label: "Event",    color: "#D97706" },
  variable: { label: "Variable", color: "#6D4AFF" },
  control:  { label: "Control",  color: "#2563EB" },
  loop:     { label: "Loop",     color: "#059669" },
  action:   { label: "Action",   color: "#0284C7" },
  return:   { label: "Return",   color: "#BE185D" },
};

const fields: Record<string, Patch[]> = {
  m1: [
    {
      line: "if (up) {\n    dy = speed;",
      options: [
        { label: "speed (+)", value: "speed" },
        { label: "-speed (-)", value: "-speed" },
        { label: "0", value: "0" },
      ],
    },
    {
      line: "if (down) {\n    dy = -speed;",
      options: [
        { label: "-speed (-)", value: "-speed" },
        { label: "speed (+)", value: "speed" },
        { label: "0", value: "0" },
      ],
    },
  ],
  m2: [
    {
      line: "score += 0;",
      min: -10,
      max: 100,
    },
  ],
  m3: [
    {
      line: "if (!isColliding)",
      options: [
        { label: "NOT isColliding (!isColliding)", value: "!isColliding" },
        { label: "isColliding", value: "isColliding" },
        { label: "shielded", value: "shielded" },
        { label: "isColliding AND shielded", value: "isColliding && shielded" },
        { label: "isColliding AND NOT shielded", value: "isColliding && !shielded" },
      ],
    },
  ],
  m4: [
    {
      line: "i < 1;",
      min: 0,
      max: 20,
    },
  ],
  m5: [
    {
      line: "return false;",
      options: [
        { label: "false", value: "false" },
        { label: "true", value: "true" },
        { label: "shieldActive", value: "shieldActive" },
        { label: "blockDamage", value: "blockDamage" },
      ],
    },
  ],
};

/** Full connected visual block stack for every mission (1-to-1 with starter JS). */
const MISSION_PROGRAMS: Record<string, BlockNode[]> = {
  m1: [
    {
      id: "hat",
      category: "event",
      kind: "hat",
      label: "when applyVerticalMove (up, down, speed)",
      jsHint: "function applyVerticalMove(up, down, speed)",
    },
    {
      id: "init_dy",
      category: "variable",
      kind: "statement",
      label: "set dy to 0",
      jsHint: "let dy = 0;",
    },
    {
      id: "init_max",
      category: "variable",
      kind: "statement",
      label: "set maxStep to speed",
      jsHint: "let maxStep = speed;",
    },
    {
      id: "guard_neg",
      category: "control",
      kind: "container",
      label: "if  maxStep < 0  then",
      jsHint: "if (maxStep < 0) { ... }",
      children: [
        {
          id: "clamp_max",
          category: "variable",
          kind: "statement",
          label: "set maxStep to 0",
          jsHint: "maxStep = 0;",
        },
      ],
    },
    {
      id: "guard_both",
      category: "control",
      kind: "container",
      label: "if  up AND down pressed  then",
      jsHint: "if (up && down) { ... }",
      children: [
        {
          id: "cancel_both",
          category: "return",
          kind: "cap",
          label: "return 0  (cancel movement)",
          jsHint: "return 0;",
        },
      ],
    },
    {
      id: "if_up",
      category: "control",
      kind: "container",
      label: "if  UP button is pressed  then",
      jsHint: "if (up) { ... }",
      children: [
        {
          id: "set_up_dy",
          category: "action",
          kind: "statement",
          label: "set dy to %1",
          jsHint: "dy = ... (change vertical speed for UP)",
          patchIndex: 0,
        },
      ],
    },
    {
      id: "if_down",
      category: "control",
      kind: "container",
      label: "if  DOWN button is pressed  then",
      jsHint: "if (down) { ... }",
      children: [
        {
          id: "set_down_dy",
          category: "action",
          kind: "statement",
          label: "set dy to %1",
          jsHint: "dy = ... (change vertical speed for DOWN)",
          patchIndex: 1,
        },
      ],
    },
    {
      id: "ret",
      category: "return",
      kind: "cap",
      label: "return dy  (move kite)",
      jsHint: "return dy;",
    },
  ],

  m2: [
    {
      id: "hat",
      category: "event",
      kind: "hat",
      label: "when onCoinCollected (score)",
      jsHint: "function onCoinCollected(score)",
    },
    {
      id: "init_start",
      category: "variable",
      kind: "statement",
      label: "set startingScore to score",
      jsHint: "let startingScore = score;",
    },
    {
      id: "guard_neg",
      category: "control",
      kind: "container",
      label: "if  startingScore < 0  then",
      jsHint: "if (startingScore < 0) { ... }",
      children: [
        {
          id: "reset_zero",
          category: "variable",
          kind: "statement",
          label: "set score to 0",
          jsHint: "score = 0;",
        },
      ],
    },
    {
      id: "add_score",
      category: "action",
      kind: "statement",
      label: "change score by %1  (coin points)",
      jsHint: "score += ...;",
      patchIndex: 0,
    },
    {
      id: "save_updated",
      category: "variable",
      kind: "statement",
      label: "set updatedScore to score",
      jsHint: "let updatedScore = score;",
    },
    {
      id: "ret",
      category: "return",
      kind: "cap",
      label: "return updatedScore  (new score)",
      jsHint: "return updatedScore;",
    },
  ],

  m3: [
    {
      id: "hat",
      category: "event",
      kind: "hat",
      label: "when shouldLoseLife (isColliding, shielded)",
      jsHint: "function shouldLoseLife(isColliding, shielded)",
    },
    {
      id: "init_hit",
      category: "variable",
      kind: "statement",
      label: "set hitDetected to false",
      jsHint: "let hitDetected = false;",
    },
    {
      id: "init_dmg",
      category: "variable",
      kind: "statement",
      label: "set canTakeDamage to NOT shielded",
      jsHint: "let canTakeDamage = !shielded;",
    },
    {
      id: "if_hit",
      category: "control",
      kind: "container",
      label: "if  %1  then",
      jsHint: "if (...) { hitDetected = true; }",
      patchIndex: 0,
      children: [
        {
          id: "mark_hit",
          category: "action",
          kind: "statement",
          label: "set hitDetected to true",
          jsHint: "hitDetected = true;",
        },
      ],
    },
    {
      id: "if_damage",
      category: "control",
      kind: "container",
      label: "if  hitDetected AND canTakeDamage  then",
      jsHint: "if (hitDetected && canTakeDamage) { ... }",
      children: [
        {
          id: "ret_true",
          category: "return",
          kind: "cap",
          label: "return true  (lose 1 life)",
          jsHint: "return true;",
        },
      ],
    },
    {
      id: "ret_false",
      category: "return",
      kind: "cap",
      label: "return false  (stay safe)",
      jsHint: "return false;",
    },
  ],

  m4: [
    {
      id: "hat",
      category: "event",
      kind: "hat",
      label: "when spawnWaveObstacles ()",
      jsHint: "function spawnWaveObstacles()",
    },
    {
      id: "init_count",
      category: "variable",
      kind: "statement",
      label: "set spawnedCount to 0",
      jsHint: "let spawnedCount = 0;",
    },
    {
      id: "init_slot",
      category: "variable",
      kind: "statement",
      label: "set firstSlot to 0",
      jsHint: "let firstSlot = 0;",
    },
    {
      id: "repeat_wave",
      category: "loop",
      kind: "container",
      label: "repeat for i from firstSlot while i < %1",
      jsHint: "for (let i = firstSlot; i < ...; i++) { ... }",
      patchIndex: 0,
      children: [
        {
          id: "spawn_one",
          category: "action",
          kind: "statement",
          label: "spawn obstacle at slot (i)",
          jsHint: "spawnObstacle(i);",
        },
        {
          id: "inc_count",
          category: "variable",
          kind: "statement",
          label: "change spawnedCount by 1",
          jsHint: "spawnedCount += 1;",
        },
      ],
    },
    {
      id: "ret",
      category: "return",
      kind: "cap",
      label: "return spawnedCount  (obstacles spawned)",
      jsHint: "return spawnedCount;",
    },
  ],

  m5: [
    {
      id: "hat",
      category: "event",
      kind: "hat",
      label: "when canBlockDamage (shieldActive)",
      jsHint: "function canBlockDamage(shieldActive)",
    },
    {
      id: "init_ready",
      category: "variable",
      kind: "statement",
      label: "set shieldReady to shieldActive",
      jsHint: "let shieldReady = shieldActive;",
    },
    {
      id: "init_block",
      category: "variable",
      kind: "statement",
      label: "set blockDamage to false",
      jsHint: "let blockDamage = false;",
    },
    {
      id: "if_ready",
      category: "control",
      kind: "container",
      label: "if  shieldReady is true  then",
      jsHint: "if (shieldReady) { ... }",
      children: [
        {
          id: "set_block",
          category: "action",
          kind: "statement",
          label: "set blockDamage to true",
          jsHint: "blockDamage = true;",
        },
      ],
    },
    {
      id: "ret",
      category: "return",
      kind: "cap",
      label: "return %1  (block collision damage?)",
      jsHint: "return ...;",
      patchIndex: 0,
    },
  ],
};

function changeLine(mission: string, index: number, line: string, value: string) {
  switch (mission) {
    case "m1": return `if (${index === 0 ? "up" : "down"}) {\n    dy = ${value};`;
    case "m2": return `score += ${value};`;
    case "m3": return `if (${value})`;
    case "m4": return `i < ${value};`;
    case "m5": return `return ${value};`;
    default: return line;
  }
}

export function blockValues(mission: string, starter: string, source: string): string[] | null {
  const patches = fields[mission];
  const normStarter = starter.replace(/\r\n/g, "\n");
  const normSource = source.replace(/\r\n/g, "\n");
  if (!patches?.every(({ line }) => normStarter.includes(line))) return null;
  let candidate = normStarter;
  const values: string[] = [];
  for (const [index, patch] of patches.entries()) {
    const options = patch.options
      ? patch.options.map((opt) => opt.value)
      : (normSource.match(/-?\d+/g) ?? []);
    const selected = options.find((value) => normSource.includes(changeLine(mission, index, patch.line, value)));
    if (selected === undefined) return null;
    values.push(selected);
    candidate = candidate.replace(patch.line, changeLine(mission, index, patch.line, selected));
  }
  return candidate === normSource ? values : null;
}

function collectCategories(nodes: BlockNode[], out = new Set<BlockCategory>()): BlockCategory[] {
  for (const node of nodes) {
    out.add(node.category);
    if (node.children) collectCategories(node.children, out);
  }
  return [...out];
}

function displayLabelForValue(mission: string, patchIndex: number, rawValue: string): string {
  const patch = fields[mission]?.[patchIndex];
  const match = patch?.options?.find((opt) => opt.value === rawValue);
  return match ? match.label : rawValue;
}

// ---------------------------------------------------------------------------
// Visual Read-Only Program Preview (used for "Your Working Blocks" & "Peek Blocks")
// ---------------------------------------------------------------------------

function PreviewBlockNode({
  mission,
  node,
  values,
  highlightIds,
}: {
  mission: string;
  node: BlockNode;
  values: string[];
  highlightIds?: Set<string>;
}) {
  const color = CATEGORY_META[node.category].color;
  const hasField = node.patchIndex !== undefined;
  const isHighlighted = Boolean(highlightIds?.has(node.id));
  const [before, after = ""] = hasField ? node.label.split("%1") : [node.label, ""];
  const rawVal = hasField ? (values[node.patchIndex!] ?? "") : "";
  const shownVal = hasField ? displayLabelForValue(mission, node.patchIndex!, rawVal) : "";

  const headerRadius =
    node.kind === "hat"
      ? "rounded-t-[1.25rem] rounded-b-lg"
      : node.kind === "container"
        ? "rounded-t-xl rounded-br-xl"
        : "rounded-xl";

  return (
    <div className="flex flex-col items-start">
      <div
        style={{ backgroundColor: color }}
        title={node.jsHint}
        className={`inline-flex flex-wrap items-center gap-1.5 border px-3.5 py-2 font-display text-xs font-extrabold text-white shadow-xs sm:text-[13px] ${headerRadius} ${
          isHighlighted
            ? "border-[#FFC93C] ring-2 ring-[#FFC93C] shadow-[0_0_16px_rgba(255,201,60,0.65)]"
            : "border-black/15"
        }`}
      >
        <span>{before.trim()}</span>
        {hasField && (
          <span
            className={`rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs font-black text-navy shadow-inner ring-2 ${
              isHighlighted ? "ring-[#F4711C]" : "ring-white/50"
            }`}
          >
            {shownVal}
          </span>
        )}
        {after.trim() && <span>{after.trim()}</span>}
        {isHighlighted && (
          <span className="ml-1 rounded-full bg-[#FFC93C] px-2 py-0.5 text-[10px] font-black text-[#1B1F47]">
            Change here
          </span>
        )}
      </div>

      {node.kind === "container" && node.children && node.children.length > 0 && (
        <div
          style={{ borderLeftColor: color }}
          className="ml-3 flex flex-col items-start gap-1 border-l-[6px] py-1.5 pl-2.5"
        >
          {node.children.map((child) => (
            <PreviewBlockNode
              key={child.id}
              mission={mission}
              node={child}
              values={values}
              highlightIds={highlightIds}
            />
          ))}
        </div>
      )}

      {node.kind === "container" && (
        <div
          style={{ backgroundColor: color }}
          aria-hidden="true"
          className="h-2.5 w-24 rounded-b-lg border border-t-0 border-black/15"
        />
      )}
    </div>
  );
}

/**
 * Full structured visual rendering of the mission's Block Coding program.
 * Used both for "Peek Blocks" in JavaScript mode and for keeping Block coders
 * in visual Block view after solving a mission.
 */
export function MissionBlocksPreview({
  mission,
  values,
  solved = false,
  highlightBlockIds = [],
}: {
  mission: string;
  values: string[];
  solved?: boolean;
  highlightBlockIds?: string[];
}) {
  const program = MISSION_PROGRAMS[mission] ?? [];
  const categories = collectCategories(program);
  const highlightSet = useMemo(() => new Set(highlightBlockIds), [highlightBlockIds]);

  return (
    <div
      className={`rounded-2xl border-2 p-4 ${
        solved
          ? "border-emerald-300 bg-gradient-to-br from-emerald-50/80 to-white"
          : "border-primary/15 bg-[#F6F8FF]"
      }`}
      aria-label={solved ? "Solved block code" : "Matching visual blocks"}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
            solved ? "text-emerald-700" : "text-primary"
          }`}
        >
          {solved ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <Puzzle size={13} aria-hidden="true" />}
          {solved ? "Working Block Program" : "Live Block View"}
        </span>
        {solved && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
            Active on Console
          </span>
        )}
      </div>

      <div className="flex flex-col items-start gap-1">
        {program.map((node) => (
          <PreviewBlockNode
            key={node.id}
            mission={mission}
            node={node}
            values={values}
            highlightIds={solved ? undefined : highlightSet}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-2.5">
        {categories.map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1 text-[10px] font-extrabold text-navy/60">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: CATEGORY_META[cat].color }}
              aria-hidden="true"
            />
            {CATEGORY_META[cat].label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Interactive Google Blockly Workspace (Scratch-style Zelos renderer)
// ---------------------------------------------------------------------------

let ilmuThemeRegistered: Blockly.Theme | null = null;

function getIlmuBlocklyTheme(): Blockly.Theme {
  if (ilmuThemeRegistered) return ilmuThemeRegistered;
  ilmuThemeRegistered = Blockly.Theme.defineTheme("ilmu_zelos_v2", {
    name: "ilmu_zelos_v2",
    base: Blockly.Themes.Zelos,
    componentStyles: {
      workspaceBackgroundColour: "#F6F8FF",
      scrollbarColour: "#CBD5E1",
      scrollbarOpacity: 0.7,
    },
    fontStyle: {
      family: "Nunito, system-ui, -apple-system, sans-serif",
      weight: "700",
      size: 12,
    },
    startHats: true,
  });
  return ilmuThemeRegistered;
}

function registerBlockDefs(mission: string, nodes: BlockNode[], patches: Patch[]): void {
  const defs: Record<string, unknown>[] = [];

  const visit = (list: BlockNode[]) => {
    for (const node of list) {
      const type = `ilmu_v2_${mission}_${node.id}`;
      if (!Blockly.Blocks[type]) {
        const colour = CATEGORY_META[node.category].color;
        const patch = node.patchIndex !== undefined ? patches[node.patchIndex] : undefined;

        const args0: Record<string, unknown>[] = [];
        if (patch) {
          if (patch.options) {
            args0.push({
              type: "field_dropdown",
              name: "VALUE",
              options: patch.options.map((opt) => [opt.label, opt.value]),
            });
          } else {
            args0.push({
              type: "field_number",
              name: "VALUE",
              value: 0,
              min: patch.min ?? -100,
              max: patch.max ?? 100,
              precision: 1,
            });
          }
        }

        const def: Record<string, unknown> = {
          type,
          message0: node.label,
          ...(args0.length > 0 ? { args0 } : {}),
          colour,
          tooltip: `JavaScript: ${node.jsHint}`,
        };

        if (node.kind === "container") {
          def.message1 = "%1";
          def.args1 = [{ type: "input_statement", name: "DO" }];
          def.previousStatement = null;
          def.nextStatement = null;
        } else if (node.kind === "hat") {
          def.nextStatement = null;
        } else if (node.kind === "cap") {
          def.previousStatement = null;
        } else {
          def.previousStatement = null;
          def.nextStatement = null;
        }

        defs.push(def);
      }

      if (node.children) visit(node.children);
    }
  };

  visit(nodes);
  if (defs.length > 0) {
    Blockly.defineBlocksWithJsonArray(defs);
  }
}

type PointerMarker = {
  blockId: string;
  label: string;
  isFixed: boolean;
  left: number;
  top: number;
};

export default function MissionBlocks({
  mission,
  starter,
  values,
  onChange,
  spotlightActive = false,
  spotlightBlockIds = [],
  onRequestMentorGuide,
  onDismissSpotlight,
}: {
  mission: string;
  starter: string;
  values: string[];
  onChange: (code: string) => void;
  /** When true, ILMU Mentor visibly spotlights the target editable block(s) and explains why. */
  spotlightActive?: boolean;
  /** Optional explicit block IDs returned by ILMU Mentor; defaults to still-buggy blocks. */
  spotlightBlockIds?: string[];
  /** Triggered when the student clicks "Mentor: Where do I change?" in the Block Coding toolbar. */
  onRequestMentorGuide?: () => void;
  /** Dismisses the active spotlight overlay. */
  onDismissSpotlight?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const blockMapRef = useRef<Map<string, Blockly.BlockSvg>>(new Map());
  const latestValues = useRef(values);
  latestValues.current = values;
  const commit = useRef(onChange);
  useEffect(() => {
    commit.current = onChange;
  }, [onChange]);

  const program = MISSION_PROGRAMS[mission] ?? [];
  const categories = collectCategories(program);

  // Live per-block diagnostics (updates immediately whenever the student edits a pill!)
  const diagnosis = useMemo(
    () => diagnoseMissionCode(mission, undefined, values),
    [mission, values],
  );

  // Selected target chip inside the Mentor Spotlight banner
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [pointers, setPointers] = useState<PointerMarker[]>([]);

  // Active target IDs to spotlight: prefer still-buggy blocks so fixed ones turn green
  const activeTargetIds = useMemo(() => {
    if (!spotlightActive || !diagnosis) return [] as string[];
    const unfixed = diagnosis.unfixedBlockIds;
    if (unfixed.length > 0) return unfixed;
    if (spotlightBlockIds.length > 0) return spotlightBlockIds;
    return diagnosis.targets.map((t) => t.blockId);
  }, [spotlightActive, diagnosis, spotlightBlockIds]);

  const activeTarget: TargetDiagnostic | null = useMemo(() => {
    if (!diagnosis || diagnosis.targets.length === 0) return null;
    if (focusedBlockId) {
      const found = diagnosis.targets.find((t) => t.blockId === focusedBlockId);
      if (found) return found;
    }
    return (
      diagnosis.targets.find((t) => !t.isFixed) ??
      diagnosis.targets[0] ??
      null
    );
  }, [diagnosis, focusedBlockId]);

  // Keep focused target synced when mission changes or student fixes the currently focused block
  useEffect(() => {
    if (!diagnosis) return;
    const stillUnfixed = diagnosis.targets.find((t) => !t.isFixed);
    if (stillUnfixed) {
      setFocusedBlockId((prev) => {
        if (prev && diagnosis.targets.some((t) => t.blockId === prev && !t.isFixed)) {
          return prev;
        }
        return stillUnfixed.blockId;
      });
    } else if (diagnosis.targets[0]) {
      setFocusedBlockId((prev) => prev ?? diagnosis.targets[0].blockId);
    }
  }, [diagnosis]);

  const recomputePointers = useCallback(() => {
    const hostEl = host.current;
    if (!hostEl || !spotlightActive || !diagnosis) {
      setPointers([]);
      return;
    }
    const hostRect = hostEl.getBoundingClientRect();
    if (hostRect.width === 0 || hostRect.height === 0) return;

    const next: PointerMarker[] = [];
    for (const [idx, target] of diagnosis.targets.entries()) {
      const blk = blockMapRef.current.get(target.blockId);
      if (!blk) continue;
      const fieldEl = blk.getField("VALUE")?.getSvgRoot();
      const rootEl = blk.getSvgRoot();
      const pathEl = rootEl?.querySelector(":scope > path.blocklyPath");
      const anchorRect =
        fieldEl?.getBoundingClientRect() ??
        pathEl?.getBoundingClientRect() ??
        rootEl?.getBoundingClientRect();
      if (!anchorRect || anchorRect.width === 0) continue;

      const relTop = anchorRect.top - hostRect.top + anchorRect.height / 2;

      // Place badge neatly outside the right edge of the block's top row so it
      // never overlaps trailing labels like "then" or "(coin points)".
      let rowRight = anchorRect.right;
      if (rootEl) {
        const directEls = rootEl.querySelectorAll(":scope > g.blocklyEditableField, :scope > g > text, :scope > text");
        directEls.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && Math.abs((r.top + r.height / 2) - (anchorRect.top + anchorRect.height / 2)) < 22) {
            if (r.right > rowRight) rowRight = r.right;
          }
        });
      }
      const relRight = rowRight - hostRect.left + 16;

      // Only show badge while inside the visible canvas viewport
      if (relTop < 14 || relTop > hostRect.height - 14) continue;

      const clampedLeft = Math.min(Math.max(relRight, 16), Math.max(16, hostRect.width - 134));
      const badgeLabel = target.isFixed
        ? "Looks good!"
        : diagnosis.targets.length > 1
          ? `Edit #${idx + 1}`
          : "Edit here";

      next.push({
        blockId: target.blockId,
        label: badgeLabel,
        isFixed: target.isFixed,
        left: clampedLeft,
        top: relTop,
      });
    }
    setPointers(next);
  }, [spotlightActive, diagnosis]);

  const recomputeRef = useRef(recomputePointers);
  recomputeRef.current = recomputePointers;

  const focusBlock = useCallback((blockId: string) => {
    setFocusedBlockId(blockId);
    const ws = workspaceRef.current;
    const blk = blockMapRef.current.get(blockId);
    if (ws && blk) {
      try {
        ws.centerOnBlock(blk.id, true);
      } catch {
        // ignore if workspace is mid-dispose
      }
      window.requestAnimationFrame(() => recomputeRef.current());
    }
  }, []);

  useEffect(() => {
    if (!host.current) return;
    const patches = fields[mission];
    const nodes = MISSION_PROGRAMS[mission];
    if (!patches || !nodes) return;

    registerBlockDefs(mission, nodes, patches);

    const workspace = Blockly.inject(host.current, {
      renderer: "zelos",
      theme: getIlmuBlocklyTheme(),
      scrollbars: true,
      media: "/blockly-media/",
      grid: { spacing: 22, length: 3, colour: "#D8DFEF", snap: false },
      move: { scrollbars: { horizontal: true, vertical: true }, drag: true, wheel: false },
      zoom: { controls: true, wheel: false, startScale: 0.9, maxScale: 1.35, minScale: 0.55, scaleSpeed: 1.15 },
    });
    workspaceRef.current = workspace;

    const patchBlocks: (Blockly.BlockSvg | null)[] = patches.map(() => null);
    const blockMap = new Map<string, Blockly.BlockSvg>();

    const buildStack = (list: BlockNode[]): Blockly.BlockSvg | null => {
      let first: Blockly.BlockSvg | null = null;
      let prev: Blockly.BlockSvg | null = null;

      for (const node of list) {
        const type = `ilmu_v2_${mission}_${node.id}`;
        const block = workspace.newBlock(type) as Blockly.BlockSvg;
        block.setDeletable(false);
        block.setMovable(false);
        blockMap.set(node.id, block);

        if (node.patchIndex !== undefined) {
          const val = latestValues.current[node.patchIndex];
          if (val !== undefined) {
            block.setFieldValue(val, "VALUE");
          }
          patchBlocks[node.patchIndex] = block;
        }

        block.initSvg();

        if (node.patchIndex !== undefined) {
          block.getSvgRoot()?.classList.add("ilmu-block-editable");
        }

        if (node.kind === "container" && node.children && node.children.length > 0) {
          const childHead = buildStack(node.children);
          const doInput = block.getInput("DO");
          if (childHead?.previousConnection && doInput?.connection) {
            doInput.connection.connect(childHead.previousConnection);
          }
        }

        if (prev?.nextConnection && block.previousConnection) {
          prev.nextConnection.connect(block.previousConnection);
        }

        if (!first) first = block;
        prev = block;
      }
      return first;
    };

    const rootBlock = buildStack(nodes);
    blockMapRef.current = blockMap;
    if (rootBlock) {
      rootBlock.moveBy(16, 14);
      workspace.render();
    }

    const fitWorkspace = () => {
      Blockly.svgResize(workspace);
      if (rootBlock) {
        workspace.zoomToFit();
        // Clamp zoom so short stacks don't blow up oversized and tall stacks stay legible
        const scale = workspace.getScale();
        if (scale > 0.95) {
          workspace.setScale(0.95);
        } else if (scale < 0.6) {
          workspace.setScale(0.6);
        }
        workspace.scrollCenter();
      }
      window.requestAnimationFrame(() => recomputeRef.current());
    };

    const rafId = window.requestAnimationFrame(fitWorkspace);

    workspace.addChangeListener((event) => {
      if (event.type === Blockly.Events.VIEWPORT_CHANGE) {
        recomputeRef.current();
        return;
      }
      if (event.type !== Blockly.Events.BLOCK_CHANGE) return;
      const normStarter = starter.replace(/\r\n/g, "\n");
      const source = patches.reduce((code, patch, index) => {
        const blk = patchBlocks[index];
        const nextVal = blk ? String(blk.getFieldValue("VALUE")) : (latestValues.current[index] ?? "");
        return code.replace(patch.line, changeLine(mission, index, patch.line, nextVal));
      }, normStarter);
      commit.current(source);
      window.requestAnimationFrame(() => recomputeRef.current());
    });

    const resize = new ResizeObserver(() => {
      Blockly.svgResize(workspace);
      recomputeRef.current();
    });
    resize.observe(host.current);

    return () => {
      window.cancelAnimationFrame(rafId);
      resize.disconnect();
      blockMapRef.current = new Map();
      workspaceRef.current = null;
      workspace.dispose();
    };
  }, [mission, starter]);

  // Apply SVG spotlight / fixed / muted classes dynamically without rebuilding Blockly
  useEffect(() => {
    const map = blockMapRef.current;
    if (map.size === 0) return;

    const spotlightSet = new Set(activeTargetIds);
    const fixedSet = new Set(diagnosis?.fixedBlockIds ?? []);
    const allEditableSet = new Set(diagnosis?.targets.map((t) => t.blockId) ?? []);

    for (const [nodeId, block] of map.entries()) {
      const root = block.getSvgRoot();
      if (!root) continue;
      root.classList.remove("ilmu-block-spotlight", "ilmu-block-fixed", "ilmu-block-muted");

      if (!spotlightActive) continue;

      if (spotlightSet.has(nodeId) && !fixedSet.has(nodeId)) {
        root.classList.add("ilmu-block-spotlight");
      } else if (allEditableSet.has(nodeId) && fixedSet.has(nodeId)) {
        root.classList.add("ilmu-block-fixed");
      } else {
        root.classList.add("ilmu-block-muted");
      }
    }

    if (spotlightActive) {
      const primaryId =
        (focusedBlockId && spotlightSet.has(focusedBlockId) ? focusedBlockId : null) ??
        activeTargetIds[0] ??
        diagnosis?.targets[0]?.blockId;
      const ws = workspaceRef.current;
      const targetBlk = primaryId ? map.get(primaryId) : undefined;
      if (ws && targetBlk) {
        try {
          ws.centerOnBlock(targetBlk.id, true);
        } catch {
          // ignore
        }
      }
      const raf = window.requestAnimationFrame(() => recomputeRef.current());
      return () => window.cancelAnimationFrame(raf);
    }

    setPointers([]);
  }, [spotlightActive, activeTargetIds, diagnosis, focusedBlockId]);

  const unfixedCount = diagnosis?.unfixedBlockIds.length ?? 0;

  return (
    <div className="space-y-2.5">
      {/* Category Legend Strip + Direct ILMU Mentor Spotlight Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {categories.map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-navy/70">
              <span
                className="h-2.5 w-2.5 rounded-full shadow-2xs"
                style={{ backgroundColor: CATEGORY_META[cat].color }}
                aria-hidden="true"
              />
              {CATEGORY_META[cat].label}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (spotlightActive && onDismissSpotlight) {
              onDismissSpotlight();
            } else {
              onRequestMentorGuide?.();
            }
          }}
          data-testid="block-mentor-guide-btn"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black transition-all ${
            spotlightActive
              ? "border border-amber-400 bg-amber-100 text-amber-950 shadow-xs hover:bg-amber-200/80"
              : "bg-gradient-to-r from-[#F4711C] to-[#FF9436] text-white shadow-[0_3px_10px_rgba(244,113,28,0.3)] hover:brightness-105"
          }`}
        >
          <Sparkles size={12} aria-hidden="true" />
          {spotlightActive ? "Hide Block Spotlight" : "Mentor: Show Where & Why"}
        </button>
      </div>

      {/* Interactive ILMU Mentor Spotlight Callout Banner */}
      {spotlightActive && diagnosis && activeTarget && (
        <div
          role="region"
          aria-label="ILMU Mentor Block Spotlight"
          data-testid="block-mentor-spotlight"
          className={`rounded-2xl border-2 p-3.5 shadow-sm transition-colors ${
            diagnosis.allTargetsFixed
              ? "border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50/70 text-emerald-950"
              : "border-amber-300 bg-gradient-to-r from-amber-50 via-[#FFF9EC] to-orange-50/70 text-navy"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-tangerine-deep">
              <Compass size={13} aria-hidden="true" />
              {diagnosis.allTargetsFixed
                ? "ILMU Mentor · All blocks look ready!"
                : `ILMU Mentor Spotlight · ${unfixedCount} ${unfixedCount === 1 ? "block" : "blocks"} to adjust`}
            </span>
            {onDismissSpotlight && (
              <button
                type="button"
                onClick={onDismissSpotlight}
                aria-label="Close block spotlight"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold text-navy/60 hover:bg-white hover:text-navy"
              >
                <X size={11} aria-hidden="true" />
                Hide
              </button>
            )}
          </div>

          {/* Clickable target step chips (jump straight to each editable block!) */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {diagnosis.targets.map((target, index) => {
              const selected = target.blockId === activeTarget.blockId;
              return (
                <button
                  key={target.blockId}
                  type="button"
                  onClick={() => focusBlock(target.blockId)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition-all ${
                    target.isFixed
                      ? selected
                        ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                        : "border-emerald-300 bg-emerald-100/90 text-emerald-900 hover:bg-emerald-200/70"
                      : selected
                        ? "border-tangerine bg-tangerine text-white shadow-xs"
                        : "border-amber-300 bg-white text-navy hover:border-tangerine/60"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-black ${
                      target.isFixed
                        ? selected
                          ? "bg-white/25 text-white"
                          : "bg-emerald-600 text-white"
                        : selected
                          ? "bg-white/25 text-white"
                          : "bg-amber-200 text-amber-950"
                    }`}
                  >
                    {target.isFixed ? <Check size={10} strokeWidth={3} /> : index + 1}
                  </span>
                  <span>{target.shortLabel}:</span>
                  <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[10px] font-black">
                    {target.displayValue}
                  </code>
                </button>
              );
            })}
          </div>

          {/* Crystal-clear WHERE & WHY for the focused block */}
          <div className="mt-2.5 space-y-1 rounded-xl bg-white/90 px-3 py-2 text-xs leading-relaxed shadow-2xs">
            <p className="font-bold text-navy">
              <span className="mr-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
                Where
              </span>
              {activeTarget.whereBlocks}
            </p>
            <p className="font-semibold text-navy/80">
              <span className="mr-1.5 inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-black uppercase text-primary">
                Why
              </span>
              {activeTarget.why}
            </p>
          </div>
        </div>
      )}

      {/* Scratch-Style Interactive Blockly Canvas + Live-Tracked Pointer Badges */}
      <div className="relative">
        <div
          ref={host}
          aria-label="Mission block coding workspace"
          className={`w-full overflow-hidden rounded-2xl border-2 bg-[#F6F8FF] transition-all ${
            spotlightActive
              ? "h-[300px] border-amber-400 shadow-[0_0_0_3px_rgba(255,201,60,0.25)] sm:h-[330px]"
              : "h-[380px] border-navy/10 sm:h-[420px]"
          }`}
        />

        {/* Floating non-blocking pointer pills anchored directly beside target white boxes */}
        {spotlightActive && pointers.length > 0 && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
            {pointers.map((marker) => (
              <div
                key={marker.blockId}
                style={{ left: `${marker.left}px`, top: `${marker.top}px` }}
                className={`ilmu-pointer-badge absolute inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-black shadow-md ${
                  marker.isFixed
                    ? "border-emerald-300 bg-emerald-600 text-white"
                    : "border-[#FFE58F] bg-[#1B1F47] text-[#FFE58F]"
                }`}
              >
                {marker.isFixed ? (
                  <Check size={11} strokeWidth={3} />
                ) : (
                  <ArrowLeft size={12} strokeWidth={3} className="text-[#FFC93C]" />
                )}
                <span>{marker.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-bold text-navy/60">
        <p className="flex items-center gap-1.5">
          <Puzzle size={12} className="shrink-0 text-primary" aria-hidden="true" />
          Tap any gold-outlined white box to adjust a value, then beam your fix!
        </p>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary/80">
          <HelpCircle size={12} aria-hidden="true" />
          Hover any block to peek its JS
        </span>
      </div>
    </div>
  );
}
