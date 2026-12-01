/**
 * Lexer for the student programming subset. Produces a flat token stream
 * with line/column positions so the parser can raise friendly errors.
 */

export type TokenType =
  | 'num'
  | 'str'
  | 'ident'
  | 'keyword'
  | 'op'
  | 'punct'
  | 'eof';

export type Token = {
  type: TokenType;
  value: string;
  line: number;
  col: number;
};

const KEYWORDS = new Set([
  'function', 'return', 'let', 'const', 'var', 'if', 'else', 'while', 'for',
  'true', 'false',
]);

const OPERATORS = [
  '===', '!==', '==', '!=', '<=', '>=', '&&', '||',
  '+=', '-=', '*=', '/=', '++', '--',
  '+', '-', '*', '/', '%', '<', '>', '!', '=',
];

const PUNCT = ['(', ')', '{', '}', ',', ';', '[', ']', ':', '.'];

export class SyntaxErrorInfo extends Error {
  line: number;
  col: number;
  constructor(message: string, line: number, col: number) {
    super(`Line ${line}, column ${col}: ${message}`);
    this.name = 'SyntaxErrorInfo';
    this.line = line;
    this.col = col;
  }
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let lineStart = 0;

  const push = (type: TokenType, value: string): void => {
    tokens.push({ type, value, line, col: i - lineStart + 1 });
  };

  while (i < source.length) {
    const ch = source[i]!;

    // whitespace and newlines
    if (ch === '\n') {
      i++;
      line++;
      lineStart = i;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i++;
      continue;
    }

    // comments
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line;
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') {
          line++;
          lineStart = i + 1;
        }
        i++;
      }
      if (i >= source.length) {
        throw new SyntaxErrorInfo('A /* comment was opened but never closed.', startLine, 1);
      }
      i += 2;
      continue;
    }

    // numbers
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < source.length && /[0-9.]/.test(source[j]!)) j++;
      const text = source.slice(i, j);
      if ((text.match(/\./g) ?? []).length > 1) {
        throw new SyntaxErrorInfo(`"${text}" is not a valid number.`, line, i - lineStart + 1);
      }
      if (!Number.isFinite(Number(text))) {
        throw new SyntaxErrorInfo('This number is too large.', line, i - lineStart + 1);
      }
      push('num', text);
      i = j;
      continue;
    }

    // strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const startCol = i - lineStart + 1;
      let j = i + 1;
      let value = '';
      while (j < source.length && source[j] !== quote) {
        if (source[j] === '\n') {
          throw new SyntaxErrorInfo('A text value is missing its closing quote.', line, startCol);
        }
        value += source[j];
        j++;
      }
      if (j >= source.length) {
        throw new SyntaxErrorInfo('A text value is missing its closing quote.', line, startCol);
      }
      push('str', value);
      i = j + 1;
      continue;
    }

    // identifiers and keywords
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < source.length && /[A-Za-z0-9_]/.test(source[j]!)) j++;
      const word = source.slice(i, j);
      push(KEYWORDS.has(word) ? 'keyword' : 'ident', word);
      i = j;
      continue;
    }

    // operators
    const three = source.slice(i, i + 3);
    const two = source.slice(i, i + 2);
    if (OPERATORS.includes(three)) {
      push('op', three);
      i += 3;
      continue;
    }
    if (OPERATORS.includes(two)) {
      push('op', two);
      i += 2;
      continue;
    }
    if (OPERATORS.includes(ch)) {
      push('op', ch);
      i += 1;
      continue;
    }

    // punctuation
    if (PUNCT.includes(ch)) {
      push('punct', ch);
      i += 1;
      continue;
    }

    throw new SyntaxErrorInfo(
      `I found a symbol I don't understand: "${ch}".`,
      line,
      i - lineStart + 1,
    );
  }

  tokens.push({ type: 'eof', value: '', line, col: 1 });
  return tokens;
}
