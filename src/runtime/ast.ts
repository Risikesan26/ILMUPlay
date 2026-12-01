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

/** Validate structured programs before the engine installs or executes them. */
export function isProgram(value: unknown): value is Program {
  const binaryOps = ['+', '-', '*', '/', '%', '<', '>', '<=', '>=', '==', '!=', '===', '!==', '&&', '||'];
  let budget = 20_000;
  const name = (input: unknown): boolean => typeof input === 'string' && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(input);
  type NodeType = 'program' | 'function' | 'statement' | 'expression';
  function matches(input: unknown, type: NodeType, depth: number): boolean {
    if (--budget < 0 || depth > 128 || input === null || typeof input !== 'object') return false;
    const n = input as Record<string, unknown>;
    const child = (value: unknown, type: NodeType) => matches(value, type, depth + 1);
    const many = (value: unknown, type: NodeType) =>
      Array.isArray(value) && value.length <= budget && Array.from(value).every(el => child(el, type));
    const expression = (value: unknown) => child(value, 'expression');

    if (type === 'program') return n.kind === 'Program' && many(n.functions, 'function');
    if (type === 'function') {
      return n.kind === 'FunctionDef' && name(n.name) && Array.isArray(n.params)
        && n.params.length <= budget && Array.from(n.params).every(name) && many(n.body, 'statement');
    }
    if (type === 'statement') {
      switch (n.kind) {
        case 'VarDecl': return name(n.name) && expression(n.value);
        case 'Assign': {
          const target = n.target as AssignTarget | null | undefined;
          return (target?.kind === 'Ident' || target?.kind === 'Member') && expression(target)
            && typeof n.op === 'string' && ['=', '+=', '-=', '*=', '/='].includes(n.op) && expression(n.value);
        }
        case 'If': return expression(n.test) && many(n['then'], 'statement') && many(n.else, 'statement');
        case 'While': return expression(n.test) && many(n.body, 'statement');
        case 'For': return (n.init === null || child(n.init, 'statement'))
          && (n.test === null || expression(n.test)) && (n.update === null || child(n.update, 'statement'))
          && many(n.body, 'statement');
        case 'Return': return n.value === null || expression(n.value);
        case 'ExprStmt': return expression(n.expr);
        default: return false;
      }
    }
    switch (n.kind) {
      case 'Num': return typeof n.value === 'number' && Number.isFinite(n.value);
      case 'Str': return typeof n.value === 'string';
      case 'Bool': return typeof n.value === 'boolean';
      case 'Ident': return name(n.name);
      case 'Member': return expression(n.object) && name(n.property);
      case 'Binary': return typeof n.op === 'string' && binaryOps.includes(n.op)
        && expression(n.left) && expression(n.right);
      case 'Unary': return (n.op === '!' || n.op === '-') && expression(n.operand);
      case 'Call': {
        const callee = n.callee as Identifier | null | undefined;
        return callee?.kind === 'Ident' && expression(callee) && many(n.args, 'expression');
      }
      default: return false;
    }
  }
  return matches(value, 'program', 0);
}

export function deserializeProgram(json: string): Program | null {
  try {
    const value: unknown = JSON.parse(json);
    return isProgram(value) ? value : null;
  } catch {
    return null;
  }
}
