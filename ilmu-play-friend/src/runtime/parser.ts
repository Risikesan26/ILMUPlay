/**
 * Recursive-descent parser for the student programming subset.
 * Produces the JSON-compatible AST defined in ast.ts. Rejects anything
 * outside the supported subset with child-friendly error messages.
 */

import {
  Program,
  FunctionDef,
  Statement,
  Expression,
  AssignStmt,
  BinaryOp,
} from './ast';
import { tokenize, Token, SyntaxErrorInfo } from './lexer';

export class ParseError extends SyntaxErrorInfo {
  constructor(message: string, line: number, col: number) {
    super(message, line, col);
    this.name = 'ParseError';
  }
}

export class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  static parse(source: string): Program {
    return new Parser(source).parseProgram();
  }

  // -- token helpers -------------------------------------------------------

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]!;
  }

  private next(): Token {
    const token = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return token;
  }

  private at(type: Token['type'], value?: string): boolean {
    const token = this.peek();
    return token.type === type && (value === undefined || token.value === value);
  }

  private atKeyword(...words: string[]): boolean {
    const token = this.peek();
    return token.type === 'keyword' && words.includes(token.value);
  }

  private eat(type: Token['type'], value?: string): Token {
    if (!this.at(type, value)) {
      const found = this.peek();
      const expected = value ?? (type === 'ident' ? 'a name, such as a function or variable name' : type);
      throw new ParseError(
        `I expected "${expected}" but found "${found.value || 'the end of the code'}".`,
        found.line,
        found.col,
      );
    }
    return this.next();
  }

  private err(message: string): never {
    const token = this.peek();
    throw new ParseError(message, token.line, token.col);
  }

  // -- program -------------------------------------------------------------

  parseProgram(): Program {
    const functions: FunctionDef[] = [];
    while (!this.at('eof')) {
      if (this.atKeyword('function')) {
        functions.push(this.parseFunctionDef());
      } else {
        this.err(
          'The program should be built from functions. Start with "function".',
        );
      }
    }
    return { kind: 'Program', functions };
  }

  private parseFunctionDef(): FunctionDef {
    this.eat('keyword', 'function');
    const name = this.eat('ident');
    this.eat('punct', '(');
    const params: string[] = [];
    if (!this.at('punct', ')')) {
      do {
        params.push(this.eat('ident').value);
      } while (this.at('punct', ',') && this.next());
    }
    this.eat('punct', ')');
    this.eat('punct', '{');
    const body = this.parseStatementsUntilBrace();
    this.eat('punct', '}');
    return { kind: 'FunctionDef', name: name.value, params, body };
  }

  private parseStatementsUntilBrace(): Statement[] {
    const body: Statement[] = [];
    while (!this.at('punct', '}') && !this.at('eof')) {
      body.push(this.parseStatement());
    }
    return body;
  }

  // -- statements ----------------------------------------------------------

  private parseStatement(): Statement {
    if (this.atKeyword('let', 'const', 'var')) {
      this.next();
      const name = this.eat('ident');
      this.eat('op', '=');
      const value = this.parseExpression();
      this.eat('punct', ';');
      return { kind: 'VarDecl', name: name.value, value };
    }

    if (this.atKeyword('if')) {
      return this.parseIf();
    }
    if (this.atKeyword('while')) {
      return this.parseWhile();
    }
    if (this.atKeyword('for')) {
      return this.parseFor();
    }
    if (this.atKeyword('return')) {
      this.next();
      let value: Expression | null = null;
      if (!this.at('punct', ';')) {
        value = this.parseExpression();
      }
      this.eat('punct', ';');
      return { kind: 'Return', value };
    }

    // assignment or expression statement
    const stmt = this.parseAssignOrExpr();
    this.eat('punct', ';');
    return stmt;
  }

  private parseAssignOrExpr(): Statement {
    // Look ahead for identifier/property followed by an assignment operator.
    if (this.at('ident')) {
      if (this.peek(1).value === '++' || this.peek(1).value === '--') return this.parseUpdate();
      let offset = 1;
      // member chains: ident ( . ident )*
      while (this.peek(offset).type === 'punct' && this.peek(offset).value === '.') {
        offset += 2;
      }
      const after = this.peek(offset);
      if (
        after.type === 'op' &&
        ['=', '+=', '-=', '*=', '/='].includes(after.value)
      ) {
        return this.parseAssignment();
      }
    }
    return { kind: 'ExprStmt', expr: this.parseExpression() };
  }

  private parseAssignment(): AssignStmt {
    let object: Expression | null = null;
    let property = '';
    const first = this.eat('ident');

    if (this.at('punct', '.')) {
      this.next();
      object = { kind: 'Ident', name: first.value };
      // support simple chains by folding, but keep assignment to a single
      // member: e.g. kite.y
      let current: Expression = object;
      while (true) {
        const prop = this.eat('ident');
        if (this.at('punct', '.')) {
          this.next();
          current = { kind: 'Member', object: current, property: prop.value };
        } else {
          property = prop.value;
          break;
        }
      }
      const op = this.eat('op').value as AssignStmt['op'];
      const value = this.parseExpression();
      return {
        kind: 'Assign',
        target: { kind: 'Member', object: current, property },
        op,
        value,
      };
    }

    const op = this.eat('op').value as AssignStmt['op'];
    const value = this.parseExpression();
    return { kind: 'Assign', target: { kind: 'Ident', name: first.value }, op, value };
  }

  private parseIf(): Statement {
    this.eat('keyword', 'if');
    this.eat('punct', '(');
    const test = this.parseExpression();
    this.eat('punct', ')');
    this.eat('punct', '{');
    const then = this.parseStatementsUntilBrace();
    this.eat('punct', '}');
    let elseBody: Statement[] = [];
    if (this.atKeyword('else')) {
      this.next();
      if (this.atKeyword('if')) {
        elseBody = [this.parseIf()];
      } else {
        this.eat('punct', '{');
        elseBody = this.parseStatementsUntilBrace();
        this.eat('punct', '}');
      }
    }
    return { kind: 'If', test, then, else: elseBody };
  }

  private parseWhile(): Statement {
    this.eat('keyword', 'while');
    this.eat('punct', '(');
    const test = this.parseExpression();
    this.eat('punct', ')');
    this.eat('punct', '{');
    const body = this.parseStatementsUntilBrace();
    this.eat('punct', '}');
    return { kind: 'While', test, body };
  }

  private parseFor(): Statement {
    this.eat('keyword', 'for');
    this.eat('punct', '(');
    let init: Statement | null = null;
    if (!this.at('punct', ';')) {
      if (this.atKeyword('let', 'const', 'var')) {
        this.next();
        const name = this.eat('ident');
        this.eat('op', '=');
        const value = this.parseExpression();
        init = { kind: 'VarDecl', name: name.value, value };
      } else {
        init = this.parseAssignment();
      }
    }
    this.eat('punct', ';');
    let test: Expression | null = null;
    if (!this.at('punct', ';')) {
      test = this.parseExpression();
    }
    this.eat('punct', ';');
    let update: Statement | null = null;
    if (!this.at('punct', ')')) {
      update = this.parseUpdate();
    }
    this.eat('punct', ')');
    this.eat('punct', '{');
    const body = this.parseStatementsUntilBrace();
    this.eat('punct', '}');
    return { kind: 'For', init, test, update, body };
  }

  /** for-update: "i++", "i--", "i += n" or a plain assignment. */
  private parseUpdate(): Statement {
    if (this.at('ident')) {
      const after = this.peek(1);
      if (after.type === 'op' && (after.value === '++' || after.value === '--')) {
        const name = this.next().value;
        const op = this.next().value;
        return {
          kind: 'Assign',
          target: { kind: 'Ident', name },
          op: op === '++' ? '+=' : '-=',
          value: { kind: 'Num', value: 1 },
        };
      }
    }
    return this.parseAssignment();
  }

  // -- expressions (precedence climbing) ------------------------------------

  parseExpression(): Expression {
    return this.parseOr();
  }

  private parseOr(): Expression {
    let left = this.parseAnd();
    while (this.at('op', '||')) {
      this.next();
      const right = this.parseAnd();
      left = { kind: 'Binary', op: '||', left, right };
    }
    return left;
  }

  private parseAnd(): Expression {
    let left = this.parseEquality();
    while (this.at('op', '&&')) {
      this.next();
      const right = this.parseEquality();
      left = { kind: 'Binary', op: '&&', left, right };
    }
    return left;
  }

  private parseEquality(): Expression {
    let left = this.parseComparison();
    while (this.at('op', '===') || this.at('op', '==') || this.at('op', '!==') || this.at('op', '!=')) {
      const op = this.next().value as BinaryOp;
      const right = this.parseComparison();
      left = { kind: 'Binary', op, left, right };
    }
    return left;
  }

  private parseComparison(): Expression {
    let left = this.parseAdditive();
    while (
      this.at('op', '<') || this.at('op', '>') ||
      this.at('op', '<=') || this.at('op', '>=')
    ) {
      const op = this.next().value as BinaryOp;
      const right = this.parseAdditive();
      left = { kind: 'Binary', op, left, right };
    }
    return left;
  }

  private parseAdditive(): Expression {
    let left = this.parseMultiplicative();
    while (this.at('op', '+') || this.at('op', '-')) {
      const op = this.next().value as BinaryOp;
      const right = this.parseMultiplicative();
      left = { kind: 'Binary', op, left, right };
    }
    return left;
  }

  private parseMultiplicative(): Expression {
    let left = this.parseUnary();
    while (this.at('op', '*') || this.at('op', '/') || this.at('op', '%')) {
      const op = this.next().value as BinaryOp;
      const right = this.parseUnary();
      left = { kind: 'Binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): Expression {
    if (this.at('op', '!')) {
      this.next();
      return { kind: 'Unary', op: '!', operand: this.parseUnary() };
    }
    if (this.at('op', '-')) {
      this.next();
      return { kind: 'Unary', op: '-', operand: this.parseUnary() };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expression {
    let expr = this.parsePrimary();
    while (this.at('punct', '.')) {
      this.next();
      const prop = this.eat('ident');
      expr = { kind: 'Member', object: expr, property: prop.value };
    }
    return expr;
  }

  private parsePrimary(): Expression {
    if (this.at('num')) {
      const value = Number(this.next().value);
      return { kind: 'Num', value };
    }
    if (this.at('str')) {
      return { kind: 'Str', value: this.next().value };
    }
    if (this.atKeyword('true')) {
      this.next();
      return { kind: 'Bool', value: true };
    }
    if (this.atKeyword('false')) {
      this.next();
      return { kind: 'Bool', value: false };
    }
    if (this.at('ident')) {
      const name = this.next().value;
      if (this.at('punct', '(')) {
        this.next();
        const args: Expression[] = [];
        if (!this.at('punct', ')')) {
          do {
            args.push(this.parseExpression());
          } while (this.at('punct', ',') && this.next());
        }
        this.eat('punct', ')');
        return { kind: 'Call', callee: { kind: 'Ident', name }, args };
      }
      return { kind: 'Ident', name };
    }
    if (this.at('punct', '(')) {
      this.next();
      const expr = this.parseExpression();
      this.eat('punct', ')');
      return expr;
    }
    this.err('I expected a value, a variable, or a function call here.');
  }
}

/** Convenience: parse text into a Program, or throw ParseError. */
export function parseProgram(source: string): Program {
  return Parser.parse(source);
}
