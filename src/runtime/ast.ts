/**
 * JSON-compatible abstract syntax tree for the student programming subset.
 *
 * This is the *shared program representation* used by:
 *  - the temporary text editor (parses code text into this AST)
 *  - the future Blockly workspace (will generate this AST directly)
 *  - the bounded interpreter (executes it)
 *
 * Supported subset: variables, assignment, arithmetic, comparisons, boolean
 * expressions, if/else, bounded loops, function parameters and return values,
 * and calls to approved game commands.
 */

export type Program = {
  kind: 'Program';
  functions: FunctionDef[];
};

export type FunctionDef = {
  kind: 'FunctionDef';
  name: string;
  params: string[];
  body: Statement[];
};

export type Statement =
  | VarDeclStmt
  | AssignStmt
  | IfStmt
  | WhileStmt
  | ForStmt
  | ReturnStmt
  | ExprStmt;

export type VarDeclStmt = {
  kind: 'VarDecl';
  name: string;
  value: Expression;
};

/** Compound targets: plain identifiers (score) or host-object members (kite.y). */
export type AssignTarget =
  | { kind: 'Ident'; name: string }
  | { kind: 'Member'; object: Expression; property: string };

export type AssignStmt = {
  kind: 'Assign';
  target: AssignTarget;
  op: '=' | '+=' | '-=' | '*=' | '/=';
  value: Expression;
};

export type IfStmt = {
  kind: 'If';
  test: Expression;
  then: Statement[];
  else: Statement[];
};

export type WhileStmt = {
  kind: 'While';
  test: Expression;
  body: Statement[];
};

export type ForStmt = {
  kind: 'For';
  init: Statement | null;
  test: Expression | null;
  update: Statement | null;
  body: Statement[];
};

export type ReturnStmt = {
  kind: 'Return';
  value: Expression | null;
};

export type ExprStmt = {
  kind: 'ExprStmt';
  expr: Expression;
};

export type Expression =
  | NumLiteral
  | StrLiteral
  | BoolLiteral
  | Identifier
  | MemberExpr
  | BinaryExpr
  | UnaryExpr
  | CallExpr;

export type NumLiteral = { kind: 'Num'; value: number };
export type StrLiteral = { kind: 'Str'; value: string };
export type BoolLiteral = { kind: 'Bool'; value: boolean };
export type Identifier = { kind: 'Ident'; name: string };
export type MemberExpr = { kind: 'Member'; object: Expression; property: string };
export type BinaryExpr = {
  kind: 'Binary';
  op: BinaryOp;
  left: Expression;
  right: Expression;
};
export type UnaryExpr = { kind: 'Unary'; op: '!' | '-'; operand: Expression };
export type CallExpr = { kind: 'Call'; callee: Identifier; args: Expression[] };

export type BinaryOp =
  | '+' | '-' | '*' | '/' | '%'
  | '<' | '>' | '<=' | '>='
  | '==' | '!=' | '===' | '!=='
  | '&&' | '||';

/** Collect the names of every function defined in a program. */
export function functionNames(program: Program): string[] {
  return program.functions.map((fn) => fn.name);
}

/** Serialize to a plain JSON-compatible value (the AST already is one). */
export function serializeProgram(program: Program): string {
  return JSON.stringify(program);
}

export function deserializeProgram(json: string): Program | null {
  try {
    const value = JSON.parse(json) as unknown;
    if (
      typeof value === 'object' && value !== null &&
      (value as Program).kind === 'Program' &&
      Array.isArray((value as Program).functions)
    ) {
      return value as Program;
    }
    return null;
  } catch {
    return null;
  }
}
