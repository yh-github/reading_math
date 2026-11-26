import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  shuffleArray,
  getOperandValue,
  canGroupAt,
  evaluatePairAt,
  createProblem,
} from '../src/utils/problemGenerator.js';
import { THEMES } from '../src/data/themes.js';

describe('shuffleArray', () => {
  it('preserves elements without mutating input', () => {
    const original = [1, 2, 3, 4, 5, 6];
    const snapshot = [...original];
    const shuffled = shuffleArray(original);

    assert.deepEqual(original, snapshot);
    assert.equal(shuffled.length, original.length);
    assert.deepEqual([...shuffled].sort((a, b) => a - b), original);
  });
});

describe('createProblem', () => {
  it('scales operands and distractors properly across levels', () => {
    const level1 = createProblem(1, 'fruits');
    assert.equal(level1.equation.filter((n) => n.type === 'operand').length, 2);
    assert.equal(level1.dictionary.filter((d) => !d.isUsed).length, 0);

    const level3 = createProblem(3, 'animals');
    assert.equal(level3.equation.filter((n) => n.type === 'operand').length, 2);
    assert.equal(level3.dictionary.filter((d) => !d.isUsed).length, 1);

    const level5 = createProblem(5, 'vehicles');
    assert.equal(level5.equation.filter((n) => n.type === 'operand').length, 3);
    assert.equal(level5.dictionary.filter((d) => !d.isUsed).length, 2);

    const level8 = createProblem(8, 'fruits');
    assert.equal(level8.equation.filter((n) => n.type === 'operand').length, 4);
    assert.equal(level8.dictionary.filter((d) => !d.isUsed).length, 2);
  });

  it('never produces negative intermediate left-to-right or final results', () => {
    for (const theme of Object.keys(THEMES)) {
      for (let level = 1; level <= 10; level++) {
        for (let run = 0; run < 25; run++) {
          const { equation, result, dictionary } = createProblem(level, theme);

          let running = getOperandValue(equation[0]);
          assert.ok(running >= 0);

          for (let i = 1; i < equation.length; i += 2) {
            const op = equation[i].op;
            if (level <= 2) {
              assert.equal(op, '+');
            }
            const val = getOperandValue(equation[i + 1]);
            running = op === '+' ? running + val : running - val;
            assert.ok(running >= 0, `Negative intermediate at level ${level}: ${running}`);
          }

          assert.equal(running, result);
          assert.ok(result >= 0);

          const names = dictionary.map((d) => d.name);
          const sortedNames = [...names].sort((a, b) => a.localeCompare(b, 'he'));
          assert.deepEqual(names, sortedNames);
        }
      }
    }
  });
});

describe('canGroupAt and evaluatePairAt', () => {
  const mkNum = (v) => ({ type: 'number', value: v });
  const mkOp = (op) => ({ type: 'operator', op });

  it('requires at least 3 operands (length >= 5)', () => {
    const shortEq = [mkNum(3), mkOp('+'), mkNum(4)];
    assert.equal(canGroupAt(shortEq, 1), false);
  });

  it('blocks grouping when preceded by minus to preserve order of operations', () => {
    // 10 - 3 + 2: grouping (3 + 2) would change result from 9 to 5
    const eq = [mkNum(10), mkOp('-'), mkNum(3), mkOp('+'), mkNum(2)];
    assert.equal(canGroupAt(eq, 1), true);
    assert.equal(canGroupAt(eq, 3), false);
  });

  it('allows grouping after plus even if sub-result is negative', () => {
    // 10 + 2 - 7 = 5; grouping (2 - 7) yields (-5), and 10 + (-5) = 5
    const eq = [mkNum(10), mkOp('+'), mkNum(2), mkOp('-'), mkNum(7)];
    assert.equal(canGroupAt(eq, 3), true);
    assert.equal(evaluatePairAt(eq, 3), -5);
  });
});
