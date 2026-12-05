"use client";

import * as Blockly from "blockly";
import { useEffect, useRef } from "react";
import { Check, Puzzle } from "lucide-react";

type Patch = {
  line: string;
  label: string;
  options?: string[];
};

const MISSION_BLOCK_COLORS: Record<string, string> = {
  m1: "#236B93",
  m2: "#6450D2",
  m3: "#C85A25",
  m4: "#198563",
  m5: "#AB488A",
};

const fields: Record<string, Patch[]> = {
  m1: [
    { line: "if (up) {\n    dy = speed;", label: "when UP is pressed, move by %1", options: ["speed", "-speed"] },
    { line: "if (down) {\n    dy = -speed;", label: "when DOWN is pressed, move by %1", options: ["-speed", "speed"] },
  ],
  m2: [{ line: "score += 0;", label: "add %1 to score" }],
  m3: [{ line: "if (!isColliding)", label: "lose a life if %1", options: [
    "!isColliding", "isColliding", "shielded", "isColliding && shielded", "isColliding && !shielded",
  ] }],
  m4: [{ line: "i < 1;", label: "repeat %1 times to spawn obstacles" }],
  m5: [{ line: "return false;", label: "can the shield block damage? return %1", options: ["false", "true", "shieldActive"] }],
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
  if (!patches?.every(({ line }) => starter.includes(line))) return null;
  let candidate = starter;
  const values: string[] = [];
  for (const [index, patch] of patches.entries()) {
    const options = patch.options ?? (source.match(/-?\d+/g) ?? []);
    const selected = options.find((value) => source.includes(changeLine(mission, index, patch.line, value)));
    if (selected === undefined) return null;
    values.push(selected);
    candidate = candidate.replace(patch.line, changeLine(mission, index, patch.line, selected));
  }
  return candidate === source ? values : null;
}

/**
 * Visual read-only rendering of the mission's Block Coding solution.
 * Used both for "Peek Blocks" in JavaScript mode and for keeping Block coders
 * in visual Block view after solving a mission!
 */
export function MissionBlocksPreview({
  mission,
  values,
  solved = false,
}: {
  mission: string;
  values: string[];
  solved?: boolean;
}) {
  const patches = fields[mission] ?? [];
  const color = MISSION_BLOCK_COLORS[mission] ?? "#6450D2";

  return (
    <div
      className={`rounded-2xl border-2 p-4 ${
        solved
          ? "border-emerald-300 bg-gradient-to-br from-emerald-50/80 to-white"
          : "border-primary/15 bg-[#F6F8FF]"
      }`}
      aria-label={solved ? "Solved block code" : "Matching visual blocks"}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
            solved ? "text-emerald-700" : "text-primary"
          }`}
        >
          {solved ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <Puzzle size={13} aria-hidden="true" />}
          {solved ? "Working Block Solution" : "Live Block View"}
        </span>
        {solved && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
            Active on Console
          </span>
        )}
      </div>

      <div className="flex flex-col items-start gap-2.5">
        {patches.map((patch, index) => {
          const [before, after = ""] = patch.label.split("%1");
          const val = values[index] ?? "";
          return (
            <div
              key={`${mission}-${index}`}
              style={{ backgroundColor: color }}
              className="inline-flex flex-wrap items-center gap-2 rounded-xl border-2 border-white/30 px-4 py-2.5 font-display text-sm font-extrabold text-white shadow-md"
            >
              <span>{before.trim()}</span>
              <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs font-black text-navy shadow-inner">
                {val}
              </span>
              {after.trim() && <span>{after.trim()}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MissionBlocks({ mission, starter, values, onChange }: {
  mission: string; starter: string; values: string[]; onChange: (code: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const initialValues = useRef(values);
  const commit = useRef(onChange);
  useEffect(() => { commit.current = onChange; }, [onChange]);
  useEffect(() => {
    if (!host.current) return;
    const patches = fields[mission];
    const color = MISSION_BLOCK_COLORS[mission] ?? "#6450D2";
    const workspace = Blockly.inject(host.current, {
      scrollbars: true,
      media: "/blockly-media/",
      grid: { spacing: 20, length: 3, colour: "#D8DFEF", snap: true },
      zoom: { startScale: 1.12 },
    });
    const blocks = patches.map((patch, index) => {
      const type = `ilmu_link_${mission}_${index}`;
      if (!Blockly.Blocks[type]) {
        Blockly.defineBlocksWithJsonArray([{
          type, message0: patch.label,
          args0: [patch.options
            ? { type: "field_dropdown", name: "VALUE", options: patch.options.map((value) => [value, value]) }
            : { type: "field_number", name: "VALUE", value: 0, precision: 1 }],
          colour: color,
          deletable: false, movable: false,
        }]);
      }
      const block = workspace.newBlock(type) as Blockly.BlockSvg;
      block.setFieldValue(initialValues.current[index], "VALUE");
      block.initSvg();
      block.render();
      block.moveBy(18, 20 + index * 64);
      return block;
    });
    workspace.addChangeListener((event) => {
      if (event.type !== Blockly.Events.BLOCK_CHANGE) return;
      const source = patches.reduce((code, patch, index) =>
        code.replace(patch.line, changeLine(mission, index, patch.line, String(blocks[index].getFieldValue("VALUE")))), starter);
      commit.current(source);
    });
    const resize = new ResizeObserver(() => Blockly.svgResize(workspace));
    resize.observe(host.current);
    return () => { resize.disconnect(); workspace.dispose(); };
  }, [mission, starter]);
  return (
    <div className="space-y-1.5">
      <div
        ref={host}
        aria-label="Mission block coding workspace"
        className="h-56 w-full overflow-hidden rounded-2xl border-2 border-navy/10 bg-[#F8FAFF]"
      />
      <p className="flex items-center gap-1.5 px-1 text-[11px] font-bold text-navy/55">
        <Puzzle size={12} className="text-primary" aria-hidden="true" />
        Tap the white value inside any block to change it, then beam your fix!
      </p>
    </div>
  );
}
