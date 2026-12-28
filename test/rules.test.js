import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, subtract, addFractions } from '../rules.js';
import { diagnose, nextQuestion } from '../diagnose.js';

const v = (a, b, r) => subtract(a, b, r)?.value;

test('the correct procedure is right on every sum up to 1,100', () => {
  for (let a = 1; a <= 1100; a++) for (let b = 0; b < a; b += 1) assert.equal(v(a, b), a - b);
});

test('each wrong rule gives the answer worked out by hand', () => {
  // 305 - 128 = 177 done properly
  assert.equal(v(305, 128, 'flip'), 223);          // 8-5, 2-0, 3-1
  assert.equal(v(305, 128, 'free-ten'), 287);      // 15-8, 10-2, 3-1
  assert.equal(v(305, 128, 'stop-at-zero'), 187);  // 15-8 no change, 10-2 from the 3, 2-1
  assert.equal(v(305, 128, 'nine-only'), 277);     // 15-8, 9-2, 3-1
  assert.equal(v(305, 128, 'jump-zero'), 87);      // 15-8 from the 3, 10-2 from the 2, 1-1
  assert.equal(v(305, 128, 'zero-out'), 200);
  assert.equal(v(305, 124, 'zero-minus'), 221);
  assert.equal(v(305, 124, 'zero-wins'), 201);
  assert.equal(v(365, 120, 'minus-zero'), 240);
  assert.equal(v(365, 165, 'same-digit'), 265);
  assert.equal(v(345, 21, 'stop-at-blank'), 24);
  assert.equal(v(652, 238, 'far-left'), 324);      // 12-8, 5-3, 5-2
  assert.equal(v(52, 38, 'add'), 90);
});

test('every wrong rule can be told apart from every other', () => {
  for (const [id, t] of Object.entries(TOPICS)) {
    const pool = t.pool(), ids = Object.keys(t.rules);
    for (const a of ids) for (const b of ids) if (a < b)
      assert.ok(pool.some(p => { const x = t.solve(p, a), y = t.solve(p, b); return x && y && !t.same(x.value, y.value); }), `${id}: ${a} vs ${b}`);
  }
});

test('fraction rules', () => {
  const p = [1, 2, 1, 3], k = r => { const { n, d } = addFractions(p, r).value; return `${n}/${d}`; };
  assert.deepEqual(['correct', 'straight-across', 'bigger-bottom', 'tops-unchanged', 'multiply', 'cross-then-add'].map(k),
    ['5/6', '2/5', '2/3', '2/6', '1/6', '5/5']);
  const f = TOPICS.fractions;
  assert.ok(f.same(f.parseAnswer('1 1/6'), { n: 7, d: 6 }));
  assert.equal(f.parseAnswer('3/0'), null);
});

test('a steady student is found by asking', () => {
  for (const [id, t] of Object.entries(TOPICS)) for (const rule of Object.keys(t.rules)) {
    const work = []; let d = diagnose(id, work);
    while (d.verdict === 'unsure' && work.length < 10) {
      const problem = nextQuestion(id, d.ranked, work.map(w => w.problem));
      work.push({ problem, answer: t.solve(problem, rule).value }); d = diagnose(id, work);
    }
    assert.equal(d.best.id, rule); assert.ok(work.length <= 8, `${rule} took ${work.length}`);
  }
});

test('one wrong answer is never enough to name a rule', () => {
  assert.equal(diagnose('subtraction', [{ problem: [52, 38], answer: 26 }]).verdict, 'unsure');
});

test('scattered mistakes are not blamed on a rule', () => {
  const work = [[[52, 38], 15], [[305, 128], 171], [[611, 245], 366], [[430, 118], 302], [[803, 456], 340]]
    .map(([problem, answer]) => ({ problem, answer }));
  assert.equal(diagnose('subtraction', work).verdict, 'no-rule');
});

test('there is always a next question, even when no rule fits at all', () => {
  const work = [];
  for (let i = 0; i < 8; i++) {
    const problem = nextQuestion('subtraction', diagnose('subtraction', work).ranked, work.map(w => w.problem));
    assert.ok(problem); work.push({ problem, answer: 9000 + i });
  }
});
