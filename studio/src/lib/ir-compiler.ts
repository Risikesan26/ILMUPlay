import type {
  IrStatement,
  IrFunction,
  MissionProgram,
  IrComparison,
} from "./types";

// ---------------------------------------------------------------------------
// IR <-> text compiler for the supported game-code subset.
// Both the block editor and the text editor operate on MissionProgram; this
// module converts in both directions. Anything outside the subset throws a
// ParseError, which the Studio surfaces as a friendly message instead of
// silently discarding code.
// ---------------------------------------------------------------------------

export class ParseError extends Error {}

const FUNCTION_RE =
  /^function\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(\s*([a-zA-Z0-9_,\s]*)\s*\)\s*\{$/;
const STATEMENT_RES = {
  assign: /^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|=)\s*(-?\d+(?:\.\d+)?)\s*;?$/,
  call: /^([a-zA-Z_][a-zA-Z0-9_]*)\(\)\s*;?$/,
  repeat: /^repeat\s*\(\s*(\d+)\s*\)\s*\{$/,
  if: /^if\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(==|!=|>=|<=|>|<)\s*("?)([a-zA-Z0-9_-]+)\3\s*\)\s*\{$/,
  blockClose: /^\}$/,
};

// ---------------------------------------------------------------------------
// IR -> text
// ---------------------------------------------------------------------------

export function programToText(program: MissionProgram): string {
  return program.functions.map(functionToText).join("\n\n");
}

function functionToText(fn: IrFunction): string {
  const params = fn.params.join(", ");
  const body = fn.body
    .map((s) => indent(1) + statementToText(s, 1))
    .join("\n");
  return `function ${fn.name}(${params}) {\n${body}\n}`;
}

const indent = (depth: number) => "    ".repeat(depth);

export function statementToText(stmt: IrStatement, depth = 0): string {
  switch (stmt.kind) {
    case "assign":
      return `${stmt.target} ${stmt.op} ${stmt.value};`;
    case "call":
      return `${stmt.name}();`;
    case "repeat": {
      const body = stmt.body
        .map((s) => indent(depth + 1) + statementToText(s, depth + 1))
        .join("\n");
      return `repeat (${stmt.times}) {\n${body}\n${indent(depth)}}`;
    }
    case "if": {
      const conditions = stmt.conditions
        .map((c) => `${c.left} ${c.comparison} ${formatRight(c.right)}`)
        .join(" and ");
      const body = stmt.then
        .map((s) => indent(depth + 1) + statementToText(s, depth + 1))
        .join("\n");
      return `if (${conditions}) {\n${body}\n${indent(depth)}}`;
    }
  }
}

function formatRight(right: string | number): string {
  return typeof right === "string" && !/^-?\d+$/.test(right)
    ? `"${right}"`
    : String(right);
}

// ---------------------------------------------------------------------------
// Text -> IR
// ---------------------------------------------------------------------------

export function textToProgram(text: string): MissionProgram {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const functions: IrFunction[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("//")) {
      i++;
      continue;
    }
    const fnMatch = FUNCTION_RE.exec(line);
    if (!fnMatch) {
      throw new ParseError(
        `Line ${i + 1}: expected "function name() {" but found "${line}". Only simple game functions are supported.`
      );
    }
    const [, name, rawParams] = fnMatch;
    const params = rawParams
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
    i++;
    const { statements, next } = parseBlock(lines, i, fnMatch[1], "function");
    functions.push({ name, params, body: statements });
    i = next;
  }

  if (functions.length === 0) {
    throw new ParseError(
      "No functions found. The game code needs at least one function."
    );
  }

  return { functions };
}

function parseBlock(
  lines: string[],
  start: number,
  fnName: string,
  blockKind: string
): { statements: IrStatement[]; next: number } {
  const statements: IrStatement[] = [];
  let i = start;

  while (i < lines.length) {
    const line = lines[i];
    if (STATEMENT_RES.blockClose.test(line)) {
      return { statements, next: i + 1 };
    }

    if (line.startsWith("//")) {
      i++;
      continue;
    }

    let m: RegExpExecArray | null;

    if ((m = STATEMENT_RES.repeat.exec(line))) {
      i++;
      const inner = parseBlock(lines, i, fnName, "repeat");
      statements.push({
        kind: "repeat",
        times: parseInt(m[1], 10),
        body: inner.statements,
      });
      i = inner.next;
      continue;
    }

    if ((m = STATEMENT_RES.if.exec(line))) {
      const rawComparison = m[2] as IrComparison;
      const rawRight = m[4];
      const right: string | number = /^-?\d+$/.test(rawRight)
        ? parseInt(rawRight, 10)
        : rawRight;
      i++;
      const inner = parseBlock(lines, i, fnName, "if");
      statements.push({
        kind: "if",
        conditions: [{ left: m[1], comparison: rawComparison, right }],
        then: inner.statements,
      });
      i = inner.next;
      continue;
    }

    if ((m = STATEMENT_RES.assign.exec(line))) {
      statements.push({
        kind: "assign",
        target: m[1],
        op: m[2] as "+=" | "-=" | "=",
        value: Number(m[3]),
      });
      i++;
      continue;
    }

    if ((m = STATEMENT_RES.call.exec(line))) {
      statements.push({ kind: "call", name: m[1] });
      i++;
      continue;
    }

    throw new ParseError(
      `Line ${i + 1}: I can't read this line: "${line}". Supported lines look like "score += 1;", "fly();", "repeat (3) {" or "if (isTouching == "yes") {".`
    );
  }

  throw new ParseError(
    `The ${blockKind} "${fnName}" is missing its closing "}".`
  );
}

// ---------------------------------------------------------------------------
// Deep-equality helpers used by validation
// ---------------------------------------------------------------------------

export function programsEqual(a: MissionProgram, b: MissionProgram): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function cloneProgram(p: MissionProgram): MissionProgram {
  return JSON.parse(JSON.stringify(p)) as MissionProgram;
}
