import { describe, it, expect } from 'vitest';
import { parseProgram } from '../src/runtime/parser';
import { Interpreter, RuntimeError, InfiniteLoopError } from '../src/runtime/interpreter';
import { tokenize } from '../src/runtime/lexer';

describe('lexer', () => {
  it('tokenizes numbers, identifiers, keywords and operators', () => {
    const tokens = tokenize('let score = 0;\nscore += 1;');
    const values = tokens.map((t) => t.value);
    expect(values).toContain('let');
    expect(values).toContain('score');
    expect(values).toContain('+=');
    expect(values).toContain('1');
  });

  it('tracks line numbers for errors', () => {
    expect(() => tokenize('let a = 1;\nlet b @ 2;')).toThrow(/symbol I don't understand/);
  });
});

describe('parser', () => {
  it('parses functions, params, if/else, loops and returns', () => {
    const program = parseProgram(`
      function canBlockDamage(shieldActive) {
        if (shieldActive) {
          return true;
        } else {
          return false;
        }
      }
      function spawnWaveObstacles() {
        for (let i = 0; i < 5; i++) {
          spawnObstacle(i);
        }
        return 0;
      }
    `);
    expect(program.functions).toHaveLength(2);
    expect(program.functions[0]!.params).toEqual(['shieldActive']);
  });

  it('rejects statements outside functions', () => {
    expect(() => parseProgram('let x = 1;')).toThrow(/function/);
  });

  it('rejects unclosed blocks with a friendly message', () => {
    expect(() => parseProgram('function f() { return 1;')).toThrow(/expected/i);
  });

  it('parses comments without treating them as code', () => {
    const program = parseProgram('// hi\nfunction f() {\n  return 1; // trailing\n}\n');
    expect(program.functions).toHaveLength(1);
  });
});

describe('interpreter', () => {
  const run = (source: string, fn: string, args: (number | string | boolean)[] = []) => {
    const program = parseProgram(source);
    return new Interpreter(program).call(fn, args);
  };

  it('runs variables, arithmetic and returns', () => {
    expect(run('function f() { let a = 2; let b = 3; return a * b + 1; }', 'f')).toBe(7);
  });

  it('supports alternative equivalent solutions (score = score + 1)', () => {
    expect(run('function f() { let score = 5; score = score + 1; return score; }', 'f')).toBe(6);
    expect(run('function f() { let score = 5; score += 1; return score; }', 'f')).toBe(6);
  });

  it('evaluates conditionals and boolean logic', () => {
    expect(run('function f(x) { if (x > 10 && x < 20) { return true; } return false; }', 'f', [15])).toBe(true);
    expect(run('function f(x) { return !x; }', 'f', [false])).toBe(true);
  });

  it('executes bounded loops', () => {
    expect(run('function f() { let total = 0; for (let i = 0; i < 5; i++) { total += i; } return total; }', 'f')).toBe(10);
  });

  it('exposes host objects like kite for member access', () => {
    const interp = new Interpreter(parseProgram('function f(speed) { kite.y -= speed; return kite.y; }'));
    interp.expose('kite', { y: 100 });
    expect(interp.call('f', [10])).toBe(90);
  });

  it('throws a friendly error for unknown variables', () => {
    expect(() => run('function f() { return mystery; }', 'f')).toThrow(/mystery/);
  });

  it('throws division-by-zero with a child-friendly message', () => {
    expect(() => run('function f() { let a = 1 / 0; return a; }', 'f')).toThrow(/divided by zero/);
  });

  it('rejects calls to unknown functions', () => {
    expect(() => run('function f() { return stealAllLives(); }', 'f')).toThrow(/not a function I know/);
  });

  it('guards against infinite while loops', () => {
    expect(() => run('function f() { let i = 0; while (true) { i += 1; } return i; }', 'f')).toThrow(InfiniteLoopError);
  });

  it('guards against infinite for loops', () => {
    expect(() => run('function f() { for (let i = 0; i > -1; i++) { } return 0; }', 'f')).toThrow(InfiniteLoopError);
  });

  it('guards against runaway recursion', () => {
    expect(() => run('function f() { return f(); }', 'f')).toThrow(RuntimeError);
  });

  it('registered game commands are callable from student code', () => {
    const interp = new Interpreter(parseProgram('function f() { spawnObstacle(3); return 1; }'));
    let spawnedWith: number | null = null;
    interp.registerCommand('spawnObstacle', (args) => { spawnedWith = args[0] as number; });
    interp.call('f');
    expect(spawnedWith).toBe(3);
  });

  it('function parameters receive argument values', () => {
    expect(run('function f(x, y) { return x + y; }', 'f', [3, 4])).toBe(7);
  });
});
