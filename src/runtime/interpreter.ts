/**
 * Bounded interpreter for the student programming subset.
 *
 * Security model:
 *  - No eval, no Function constructors, no access to globals, `this`, or
 *    the DOM/window. Student code only sees the values we inject.
 *  - Functions are whitelisted: calls resolve only to functions defined in
 *    the student's own program or approved game command bindings.
 *  - Hard limits on total executed statements, loop iterations, call depth
 *    and evaluation depth, so an accidental infinite loop cannot hang the app.
 *  - Member access resolves only to plain object properties; no prototype
 *    chain access, no index-based access.
 */

import {
  Program,
  Statement,
  Expression,
  FunctionDef,
} from './ast';

export class RuntimeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuntimeError';
  }
}

export class InfiniteLoopError extends RuntimeError {
  constructor() {
    super(
      'This code ran for too long without stopping — it looks like a loop ' +
      'never ends. Check the loop condition!',
    );
    this.name = 'InfiniteLoopError';
  }
}

/** Values the interpreter understands. Plain data only. */
export type RuntimeValue = number | string | boolean | RuntimeValue[] | RuntimeObject | null;
export type RuntimeObject = { [key: string]: RuntimeValue };

export type CommandFn = (args: RuntimeValue[]) => RuntimeValue | void;

export interface InterpreterLimits {
  maxStatements: number;
  maxLoopIterations: number;
  maxCallDepth: number;
  maxExprDepth: number;
}

export const DEFAULT_LIMITS: InterpreterLimits = {
  maxStatements: 20_000,
  maxLoopIterations: 1_000,
  maxCallDepth: 64,
  maxExprDepth: 256,
};

/** Signals `return` through the call stack. */
class ReturnSignal {
  value: RuntimeValue;
  constructor(value: RuntimeValue) {
    this.value = value;
  }
}

export class Interpreter {
  private functions = new Map<string, FunctionDef>();
  private commands = new Map<string, CommandFn>();
  private limits: InterpreterLimits;
  private statements = 0;
  private loopIterations = 0;
  private depth = 0;

  /** Injected game state objects visible to student code, e.g. `kite`. */
  private hostObjects = new Map<string, RuntimeObject>();

  constructor(program: Program, limits: InterpreterLimits = DEFAULT_LIMITS) {
    this.limits = limits;
    for (const fn of program.functions) {
      this.functions.set(fn.name, fn);
    }
  }

  /** Register an approved game command callable from student code. */
  registerCommand(name: string, fn: CommandFn): void {
    this.commands.set(name, fn);
  }

  /** Expose a plain object under a name, e.g. expose('kite', {y: 100}). */
  expose(name: string, object: RuntimeObject): void {
    this.hostObjects.set(name, object);
  }

  /** Available function names (student functions + approved commands). */
  callableNames(): string[] {
    return [...this.functions.keys(), ...this.commands.keys()];
  }

  /**
   * Run a student function with arguments. Throws RuntimeError (or a
   * subclass) on invalid operations; never touches the outside world.
   */
  call(functionName: string, args: RuntimeValue[] = []): RuntimeValue {
    const fn = this.functions.get(functionName);
    if (!fn) {
      throw new RuntimeError(
        `There is no function named "${functionName}". ` +
        `Available functions: ${this.callableNames().join(', ') || 'none'}.`,
      );
    }
    if (args.length !== fn.params.length) {
      throw new RuntimeError(
        `"${functionName}" expects ${fn.params.length} value(s) but received ${args.length}.`,
      );
    }
    this.depth++;
    if (this.depth > this.limits.maxCallDepth) {
      this.depth--;
      throw new RuntimeError(
        'Too many functions calling functions — it never comes back down.',
      );
    }
    try {
      return this.invoke(fn, args);
    } finally {
      this.depth--;
    }
  }

  private invoke(fn: FunctionDef, args: RuntimeValue[]): RuntimeValue {
    const scope: RuntimeObject = {};
    fn.params.forEach((param, index) => {
      scope[param] = args[index] ?? null;
    });
    try {
      this.execBlock(fn.body, scope);
    } catch (error) {
      if (error instanceof ReturnSignal) return error.value;
      throw error;
    }
    return null;
  }

  // -- statements -----------------------------------------------------------

  private tick(): void {
    this.statements++;
    if (this.statements > this.limits.maxStatements) {
      throw new InfiniteLoopError();
    }
  }

  private execBlock(body: Statement[], scope: RuntimeObject): void {
    for (const stmt of body) {
      this.execStatement(stmt, scope);
    }
  }

  private execScopedBlock(body: Statement[], scope: RuntimeObject): void {
    const inner = { ...scope };
    const locals = new Set(body.flatMap((stmt) => stmt.kind === 'VarDecl' ? [stmt.name] : []));
    for (const name of locals) delete inner[name];
    this.execBlock(body, inner);
    for (const name of Object.keys(scope)) {
      if (!locals.has(name)) scope[name] = inner[name]!;
    }
  }

  private execStatement(stmt: Statement, scope: RuntimeObject): void {
    this.tick();
    switch (stmt.kind) {
      case 'VarDecl': {
        if (Object.prototype.hasOwnProperty.call(scope, stmt.name)) {
          throw new RuntimeError(`"${stmt.name}" is already defined in this function.`);
        }
        scope[stmt.name] = this.evaluate(stmt.value, scope, 0);
        return;
      }
      case 'Assign':
        this.execAssign(stmt, scope);
        return;
      case 'If': {
        if (this.truthy(this.evaluate(stmt.test, scope, 0))) {
          this.execScopedBlock(stmt.then, scope);
        } else {
          this.execScopedBlock(stmt.else, scope);
        }
        return;
      }
      case 'While': {
        while (this.truthy(this.evaluate(stmt.test, scope, 0))) {
          this.loopIterations++;
          if (this.loopIterations > this.limits.maxLoopIterations) {
            throw new InfiniteLoopError();
          }
          this.execScopedBlock(stmt.body, scope);
        }
        return;
      }
      case 'For': {
        const loopScope: RuntimeObject = { ...scope };
        const counter = stmt.init?.kind === 'VarDecl' ? stmt.init.name : null;
        if (counter !== null) delete loopScope[counter];
        if (stmt.init) this.execStatement(stmt.init, loopScope);
        while (stmt.test === null || this.truthy(this.evaluate(stmt.test, loopScope, 0))) {
          this.loopIterations++;
          if (this.loopIterations > this.limits.maxLoopIterations) {
            throw new InfiniteLoopError();
          }
          this.execScopedBlock(stmt.body, loopScope);
          if (stmt.update) this.execStatement(stmt.update, loopScope);
        }
        for (const name of Object.keys(scope)) {
          if (name !== counter) scope[name] = loopScope[name]!;
        }
        return;
      }
      case 'Return':
        throw new ReturnSignal(
          stmt.value === null ? null : this.evaluate(stmt.value, scope, 0),
        );
      case 'ExprStmt':
        this.evaluate(stmt.expr, scope, 0);
        return;
    }
  }

  private execAssign(stmt: Extract<Statement, { kind: 'Assign' }>, scope: RuntimeObject): void {
    const value = this.evaluate(stmt.value, scope, 0);
    this.assignTo(stmt.target, stmt.op, value, scope);
  }

  private assignTo(
    target: Extract<Statement, { kind: 'Assign' }>['target'],
    op: string,
    value: RuntimeValue,
    scope: RuntimeObject,
  ): void {
    if (target.kind === 'Ident') {
      if (!this.isNameVisible(target.name, scope)) {
        throw new RuntimeError(
          `"${target.name}" has not been set up yet. Create it first with "let ${target.name} = ...".`,
        );
      }
      const current = this.lookup(target.name, scope);
      scope[target.name] = this.applyOp(op, current, value, target.name);
      return;
    }
    // member assignment: kite.y = ...
    const object = this.evaluate(target.object, scope, 0);
    if (typeof object !== 'object' || object === null || Array.isArray(object)) {
      throw new RuntimeError(
        'Only simple objects like "kite" can have properties set here.',
      );
    }
    const current = (object as RuntimeObject)[target.property] ?? null;
    (object as RuntimeObject)[target.property] = this.applyOp(op, current, value, target.property);
  }

  private applyOp(op: string, current: RuntimeValue, value: RuntimeValue, targetName: string): RuntimeValue {
    switch (op) {
      case '=':
        return value;
      case '+=':
        if (typeof current === 'number' && typeof value === 'number') return current + value;
        if (typeof current === 'string' || typeof value === 'string') {
          return this.toDisplay(current) + this.toDisplay(value);
        }
        if (current === null) return value;
        throw new RuntimeError(
          `Cannot use "+=" between ${this.typeName(current)} and ${this.typeName(value)} for "${targetName}".`,
        );
      case '-=':
        this.requireNumbers(current, value, '-=');
        return (current as number) - (value as number);
      case '*=':
        this.requireNumbers(current, value, '*=');
        return (current as number) * (value as number);
      case '/=':
        this.requireNumbers(current, value, '/=');
        if (value === 0) {
          throw new RuntimeError('A number cannot be divided by zero.');
        }
        return (current as number) / (value as number);
    }
    throw new RuntimeError(`"${op}" is not a supported assignment.`);
  }

  private requireNumbers(a: RuntimeValue, b: RuntimeValue, op: string): void {
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new RuntimeError(
        `"${op}" only works between two numbers, but found ` +
        `${this.typeName(a)} and ${this.typeName(b)}.`,
      );
    }
  }

  private isNameVisible(name: string, scope: RuntimeObject): boolean {
    if (Object.prototype.hasOwnProperty.call(scope, name)) return true;
    return this.hostObjects.has(name);
  }

  private lookup(name: string, scope: RuntimeObject): RuntimeValue {
    if (Object.prototype.hasOwnProperty.call(scope, name)) return scope[name]!;
    const host = this.hostObjects.get(name);
    if (host) return host;
    throw new RuntimeError(
      `"${name}" has not been set up yet. Create it first with "let ${name} = ...".`,
    );
  }

  // -- expressions ----------------------------------------------------------

  private evaluate(expr: Expression, scope: RuntimeObject, depth: number): RuntimeValue {
    if (depth > this.limits.maxExprDepth) {
      throw new RuntimeError('This expression is nested too deeply.');
    }
    switch (expr.kind) {
      case 'Num':
        return expr.value;
      case 'Str':
        return expr.value;
      case 'Bool':
        return expr.value;
      case 'Ident':
        return this.lookup(expr.name, scope);
      case 'Member': {
        const object = this.evaluate(expr.object, scope, depth + 1);
        if (typeof object === 'object' && object !== null && !Array.isArray(object)) {
          const value = (object as RuntimeObject)[expr.property];
          return value === undefined ? null : value;
        }
        throw new RuntimeError(
          `${this.toDisplay(object)} doesn't have a "${expr.property}" property.`,
        );
      }
      case 'Unary': {
        const operand = this.evaluate(expr.operand, scope, depth + 1);
        if (expr.op === '!') return !this.truthy(operand);
        if (typeof operand !== 'number') {
          throw new RuntimeError('"-" needs a number to work on.');
        }
        return -operand;
      }
      case 'Binary':
        return this.evalBinary(expr, scope, depth);
      case 'Call':
        return this.evalCall(expr, scope, depth);
    }
  }

  private evalBinary(
    expr: Extract<Expression, { kind: 'Binary' }>,
    scope: RuntimeObject,
    depth: number,
  ): RuntimeValue {
    // short-circuit
    if (expr.op === '&&') {
      const left = this.evaluate(expr.left, scope, depth + 1);
      return this.truthy(left)
        ? this.evaluate(expr.right, scope, depth + 1)
        : left;
    }
    if (expr.op === '||') {
      const left = this.evaluate(expr.left, scope, depth + 1);
      return this.truthy(left)
        ? left
        : this.evaluate(expr.right, scope, depth + 1);
    }

    const left = this.evaluate(expr.left, scope, depth + 1);
    const right = this.evaluate(expr.right, scope, depth + 1);

    switch (expr.op) {
      case '+':
        if (typeof left === 'number' && typeof right === 'number') return left + right;
        if (typeof left === 'string' || typeof right === 'string') {
          return this.toDisplay(left) + this.toDisplay(right);
        }
        throw new RuntimeError(
          `"+" cannot join ${this.typeName(left)} and ${this.typeName(right)}.`,
        );
      case '-':
      case '*':
      case '/':
      case '%':
        this.requireNumbers(left, right, expr.op);
        const l = left as number;
        const r = right as number;
        if (expr.op === '/' && r === 0) {
          throw new RuntimeError('A number cannot be divided by zero.');
        }
        if (expr.op === '-' ) return l - r;
        if (expr.op === '*') return l * r;
        if (expr.op === '/') return l / r;
        return l % r;
      case '<':
      case '>':
      case '<=':
      case '>=':
        this.requireNumbers(left, right, expr.op);
        const a = left as number;
        const b = right as number;
        if (expr.op === '<') return a < b;
        if (expr.op === '>') return a > b;
        if (expr.op === '<=') return a <= b;
        return a >= b;
      case '==':
      case '===':
        return this.isEqual(left, right);
      case '!=':
      case '!==':
        return !this.isEqual(left, right);
    }
  }

  private evalCall(
    expr: Extract<Expression, { kind: 'Call' }>,
    scope: RuntimeObject,
    depth: number,
  ): RuntimeValue {
    if (expr.callee.kind !== 'Ident') {
      throw new RuntimeError('Only simple function names can be called.');
    }
    const name = expr.callee.name;
    const args = expr.args.map((arg) => this.evaluate(arg, scope, depth + 1));

    const command = this.commands.get(name);
    if (command && !this.functions.has(name)) {
      return command(args) ?? null;
    }
    if (this.functions.has(name)) {
      this.depth++;
      if (this.depth > this.limits.maxCallDepth) {
        this.depth--;
        throw new RuntimeError('Too many functions calling functions — it never comes back down.');
      }
      try {
        return this.call(name, args);
      } finally {
        this.depth--;
      }
    }
    throw new RuntimeError(
      `"${name}" is not a function I know. Available functions: ${this.callableNames().join(', ') || 'none'}.`,
    );
  }

  // -- helpers --------------------------------------------------------------

  private truthy(value: RuntimeValue): boolean {
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') return value.length > 0;
    if (typeof value === 'boolean') return value;
    if (value === null) return false;
    return true;
  }

  private isEqual(a: RuntimeValue, b: RuntimeValue): boolean {
    if (a === null && b === null) return true;
    if (typeof a === 'number' && typeof b === 'number') return a === b;
    if (typeof a === 'string' && typeof b === 'string') return a === b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((item, i) => this.isEqual(item, b[i]!));
    }
    if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
      return a === b;
    }
    return false;
  }

  private typeName(value: RuntimeValue): string {
    if (value === null) return 'nothing';
    if (typeof value === 'number') return 'a number';
    if (typeof value === 'string') return 'text';
    if (typeof value === 'boolean') return 'true/false';
    if (Array.isArray(value)) return 'a list';
    return 'an object';
  }

  private toDisplay(value: RuntimeValue): string {
    if (value === null) return 'nothing';
    if (typeof value === 'string') return value;
    return JSON.stringify(value);
  }
}
