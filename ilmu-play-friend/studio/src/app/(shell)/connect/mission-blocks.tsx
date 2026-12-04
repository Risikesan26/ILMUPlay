"use client";

import * as Blockly from "blockly";
import { useEffect, useRef } from "react";

type Patch = {
  line: string;
  label: string;
  options?: string[];
};

const fields: Record<string, Patch[]> = {
  m1: [{ line: "score += 0;", label: "add %1 to score" }],
  m2: [
    { line: "if (up) {\n    dy = speed;", label: "when UP is pressed, move by %1", options: ["speed", "-speed"] },
    { line: "if (down) {\n    dy = -speed;", label: "when DOWN is pressed, move by %1", options: ["-speed", "speed"] },
  ],
  m3: [{ line: "if (!isColliding)", label: "lose a life if %1", options: [
    "!isColliding", "isColliding", "shielded", "isColliding && shielded", "isColliding && !shielded",
  ] }],
  m4: [{ line: "i < 1;", label: "repeat %1 times to spawn obstacles" }],
  m5: [{ line: "return false;", label: "can the shield block damage? return %1", options: ["false", "true", "shieldActive"] }],
};

function changeLine(mission: string, index: number, line: string, value: string) {
  switch (mission) {
    case "m1": return `score += ${value};`;
    case "m2": return `if (${index === 0 ? "up" : "down"}) {\n    dy = ${value};`;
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
    const workspace = Blockly.inject(host.current, { scrollbars: true, media: "/blockly-media/" });
    const blocks = patches.map((patch, index) => {
      const type = `ilmu_link_${mission}_${index}`;
      if (!Blockly.Blocks[type]) {
        Blockly.defineBlocksWithJsonArray([{
          type, message0: patch.label,
          args0: [patch.options
            ? { type: "field_dropdown", name: "VALUE", options: patch.options.map((value) => [value, value]) }
            : { type: "field_number", name: "VALUE", value: 0, precision: 1 }],
          colour: ["#6450D2", "#236B93", "#C85A25", "#198563", "#AB488A"][Number(mission[1]) - 1],
          deletable: false, movable: false,
        }]);
      }
      const block = workspace.newBlock(type) as Blockly.BlockSvg;
      block.setFieldValue(initialValues.current[index], "VALUE");
      block.initSvg();
      block.render();
      block.moveBy(20, 20 + index * 64);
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
  return <div ref={host} aria-label="Mission blocks" className="h-52 w-full overflow-hidden rounded-2xl border border-navy/10" />;
}
