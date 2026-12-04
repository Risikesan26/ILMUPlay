"use client";

import * as Blockly from "blockly";
import type {
  IrStatement,
  IrComparison,
  MissionProgram,
  IrFunction,
} from "./types";
import { statementToText } from "./ir-compiler";

/** newBlock returns Block; rendering APIs live on BlockSvg. */
type SvgBlock = Blockly.Block & Blockly.BlockSvg;

// ---------------------------------------------------------------------------
// Blockly integration for ILMUplay Studio.
//
// The block workspace IS the shared IR: every block here serialises to
// IrStatement / IrFunction values, and the IR deserialises back to blocks.
// Blockly's standard JSON blocks keep this two-way mapping simple.
// ---------------------------------------------------------------------------

// Game-specific "function" root blocks are generated dynamically per mission
// so students can see the exact functions their game owns.
export const FUNCTION_ROOT_TYPE = "ilmu_function_root";

let blocksRegistered = false;

export function registerIlmuBlocks(functionNames: string[]) {
  if (blocksRegistered) return;
  blocksRegistered = true;

  // --- Assign statement: score += 1 ---------------------------------------
  Blockly.defineBlocksWithJsonArray([
    {
      type: "ilmu_assign",
      message0: "%1 %2 %3",
      args0: [
        {
          type: "field_variable",
          name: "TARGET",
          variable: "score",
        },
        {
          type: "field_dropdown",
          name: "OP",
          options: [
            ["+=", "+="],
            ["-=", "-="],
            ["=", "="],
          ],
        },
        {
          type: "field_number",
          name: "VALUE",
          value: 0,
          precision: 1,
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: "2855E8",
      tooltip: "Change a game variable.",
    },
    // --- Function call -----------------------------------------------------
    {
      type: "ilmu_call",
      message0: "run %1",
      args0: [
        {
          type: "field_dropdown",
          name: "NAME",
          options: [["fly", "fly"]],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: "A78BFA",
      tooltip: "Call another game function.",
    },
    // --- Repeat loop -------------------------------------------------------
    {
      type: "ilmu_repeat",
      message0: "repeat %1",
      args0: [{ type: "field_number", name: "TIMES", value: 3, min: 0, precision: 1 }],
      message1: "%1",
      args1: [{ type: "input_statement", name: "BODY" }],
      previousStatement: null,
      nextStatement: null,
      colour: "22A06B",
      tooltip: "Repeat actions a number of times.",
    },
    // --- Condition ---------------------------------------------------------
    {
      type: "ilmu_if",
      message0: "if %1 %2 %3",
      args0: [
        {
          type: "field_dropdown",
          name: "LEFT",
          options: [
            ["isTouching", "isTouching"],
            ["score", "score"],
            ["coins", "coins"],
          ],
        },
        {
          type: "field_dropdown",
          name: "CMP",
          options: [
            ["==", "=="],
            ["!=", "!="],
            [">", ">"],
            ["<", "<"],
            [">=", ">="],
            ["<=", "<="],
          ],
        },
        {
          type: "field_dropdown",
          name: "RIGHT",
          options: [
            ['"yes"', '"yes"'],
            ['"no"', '"no"'],
            ["0", "0"],
            ["1", "1"],
            ["3", "3"],
            ["10", "10"],
          ],
        },
      ],
      message1: "%1",
      args1: [{ type: "input_statement", name: "THEN" }],
      previousStatement: null,
      nextStatement: null,
      colour: "E45858",
      tooltip: "Run code only when the condition is true.",
    },
    // --- Function root (the mission's actual functions) --------------------
    {
      type: FUNCTION_ROOT_TYPE,
      message0: "function %1",
      args0: [
        {
          type: "field_label_serializable",
          name: "NAME",
          text: "collectCoin",
        },
      ],
      message1: "%1",
      args1: [{ type: "input_statement", name: "BODY" }],
      colour: "FFB86B",
      tooltip: "A game function — snap statements inside it.",
      deletable: false,
      editable: false,
      movable: false,
    },
  ]);

  // Function roots are per-mission; the shared definition uses a label field
  // whose text is set at load time (see loadProgramIntoWorkspace).
  void functionNames;
}

// ---------------------------------------------------------------------------
// IR -> Blockly workspace loading
// ---------------------------------------------------------------------------

export function loadProgramIntoWorkspace(
  workspace: Blockly.Workspace,
  program: MissionProgram
) {
  workspace.clear();
  let yOffset = 20;
  for (const fn of program.functions) {
    const root = workspace.newBlock(FUNCTION_ROOT_TYPE) as SvgBlock;
    const label = root.getField("NAME") as
      | (Blockly.Field & { text_: string })
      | null;
    if (label) {
      label.setValue(fn.name);
    }
    root.initSvg();
    root.render();
    root.moveTo(new Blockly.utils.Coordinate(20, yOffset));
    connectStatements(root, fn.body);
    yOffset += Math.max(root.getHeightWidth().height + 40, 100);
  }
}

function connectStatements(parentBlock: Blockly.Block, stmts: IrStatement[]) {
  const input = parentBlock.getInput("BODY") ?? parentBlock.getInput("THEN");
  if (!input) return;
  let previousConnection = input.connection;
  for (const stmt of stmts) {
    const block = createStatementBlock(parentBlock.workspace, stmt);
    if (!block) continue;
    if (previousConnection && block.previousConnection) {
      previousConnection.connect(block.previousConnection);
    }
    previousConnection = block.nextConnection;
  }
}

function createStatementBlock(
  workspace: Blockly.Workspace,
  stmt: IrStatement
): Blockly.Block | null {
  switch (stmt.kind) {
    case "assign": {
      const block = workspace.newBlock("ilmu_assign") as SvgBlock;
      // Register the variable first: field_variable stores variable IDs, so
      // setting a name that isn't in the workspace corrupts the field.
      const varField = block.getField("TARGET") as
        | Blockly.FieldVariable
        | null;
      if (varField) {
        const id = Blockly.Variables.getOrCreateVariablePackage(
          workspace,
          null,
          stmt.target,
          ""
        ).getId();
        varField.setValue(id);
      }
      block.setFieldValue(stmt.op, "OP");
      block.setFieldValue(String(stmt.value), "VALUE");
      block.initSvg();
      block.render();
      return block;
    }
    case "call": {
      const block = workspace.newBlock("ilmu_call") as SvgBlock;
      // Ensure the call target exists in the dropdown, else append.
      const field = block.getField("NAME") as Blockly.FieldDropdown;
      const options = field.getOptions();
      const exists = options.some((o) => o[1] === stmt.name);
      if (!exists) {
        // Add a dynamic option via cached source
        addCallOption(block, stmt.name);
      }
      block.setFieldValue(stmt.name, "NAME");
      block.initSvg();
      block.render();
      return block;
    }
    case "repeat": {
      const block = workspace.newBlock("ilmu_repeat") as SvgBlock;
      block.setFieldValue(String(stmt.times), "TIMES");
      block.initSvg();
      block.render();
      connectStatements(block, stmt.body);
      return block;
    }
    case "if": {
      const block = workspace.newBlock("ilmu_if") as SvgBlock;
      const cond = stmt.conditions[0];
      if (cond) {
        block.setFieldValue(cond.left, "LEFT");
        block.setFieldValue(cond.comparison, "CMP");
        block.setFieldValue(String(cond.right), "RIGHT");
      }
      block.initSvg();
      block.render();
      connectStatements(block, stmt.then);
      return block;
    }
    default:
      return null;
  }
}

function addCallOption(block: Blockly.Block, name: string) {
  // Replace the field with an extended dropdown.
  const old = block.getField("NAME") as Blockly.FieldDropdown;
  const options = [...old.getOptions(), [name, name]];
  const dropdown = new Blockly.FieldDropdown(options as unknown as Blockly.MenuOption[]);
  block.inputList[0]?.removeField("NAME");
  block.inputList[0]?.appendField(dropdown, "NAME");
}

// ---------------------------------------------------------------------------
// Blockly workspace -> IR
// ---------------------------------------------------------------------------

export function workspaceToProgram(
  workspace: Blockly.Workspace
): MissionProgram {
  const functions: IrFunction[] = [];
  const roots = workspace.getTopBlocks(false);
  for (const root of roots) {
    if (root.type === FUNCTION_ROOT_TYPE) {
      const name = root.getFieldValue("NAME");
      functions.push({
        name,
        params: [],
        body: readStatementChain(root.getInputTargetBlock("BODY")),
      });
    } else {
      // Stray statements outside functions are wrapped in a helper so no
      // work is silently lost; the IR keeps them as a "__main" function.
      functions.push({
        name: "__main",
        params: [],
        body: readStatementChain(root),
      });
    }
  }
  return { functions };
}

function readStatementChain(startBlock: Blockly.Block | null): IrStatement[] {
  const stmts: IrStatement[] = [];
  let block = startBlock;
  while (block) {
    const stmt = blockToStatement(block);
    if (stmt) stmts.push(stmt);
    block = block.getNextBlock();
  }
  return stmts;
}

function blockToStatement(block: Blockly.Block): IrStatement | null {
  switch (block.type) {
    case "ilmu_assign":
      return {
        kind: "assign",
        // field_variable returns a variable ID; resolve it to the name.
        target:
          Blockly.Variables.getVariable(
            block.workspace,
            block.getFieldValue("TARGET")
          )?.getName() ?? block.getFieldValue("TARGET"),
        op: block.getFieldValue("OP") as "+=" | "-=" | "=",
        value: Number(block.getFieldValue("VALUE")),
      };
    case "ilmu_call":
      return { kind: "call", name: block.getFieldValue("NAME") };
    case "ilmu_repeat":
      return {
        kind: "repeat",
        times: Number(block.getFieldValue("TIMES")),
        body: readStatementChain(block.getInputTargetBlock("BODY")),
      };
    case "ilmu_if":
      return {
        kind: "if",
        conditions: [
          {
            left: block.getFieldValue("LEFT"),
            comparison: block.getFieldValue("CMP") as IrComparison,
            right: parseRight(block.getFieldValue("RIGHT")),
          },
        ],
        then: readStatementChain(block.getInputTargetBlock("THEN")),
      };
    default:
      return null;
  }
}

function parseRight(value: string): string | number {
  const unquoted = value.replace(/^"|"$/g, "");
  return /^-?\d+$/.test(unquoted) ? parseInt(unquoted, 10) : unquoted;
}

// ---------------------------------------------------------------------------
// Toolbox definition
// ---------------------------------------------------------------------------

export function createToolbox(functionNames: string[]): Blockly.utils.toolbox.ToolboxDefinition {
  const callBlocks = functionNames.map((n) => ({
    kind: "block",
    type: "ilmu_call",
    fields: { NAME: n },
  }));

  return {
    kind: "categoryToolbox",
    contents: [
      {
        kind: "category",
        name: "Variables",
        colour: "2855E8",
        contents: [
          {
            kind: "block",
            type: "ilmu_assign",
            fields: { TARGET: "score", OP: "+=", VALUE: 1 },
          },
          {
            kind: "block",
            type: "variables_get",
          },
        ],
      },
      {
        kind: "category",
        name: "Math & Operators",
        colour: "A78BFA",
        contents: [
          {
            kind: "block",
            type: "ilmu_assign",
            fields: { TARGET: "x", OP: "+=", VALUE: 10 },
          },
        ],
      },
      {
        kind: "category",
        name: "Logic",
        colour: "E45858",
        contents: [
          {
            kind: "block",
            type: "ilmu_if",
            fields: {
              LEFT: "isTouching",
              CMP: "==",
              RIGHT: '"yes"',
            },
          },
        ],
      },
      {
        kind: "category",
        name: "Loops",
        colour: "22A06B",
        contents: [
          {
            kind: "block",
            type: "ilmu_repeat",
            fields: { TIMES: 3 },
          },
        ],
      },
      {
        kind: "category",
        name: "Functions",
        colour: "FFB86B",
        contents: callBlocks,
      },
    ],
  };
}

export { statementToText };
export type { IrFunction };
