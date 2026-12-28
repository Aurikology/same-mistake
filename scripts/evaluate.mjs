// Simulated students: each follows one rule but slips on some questions.
// Compares questions picked by the app with questions picked at random.
import { writeFileSync } from 'node:fs';
import { TOPICS, lehmer } from '../rules.js';
import { diagnose, nextQuestion } from '../diagnose.js';

const EACH = 100, MAX = 8, SLIPS = [0, 0.1, 0.2];
const out = { studentsPerRule: EACH, topics: {} };
for (const [id, t] of Object.entries(TOPICS)) {
  const pool = t.pool(), rules = Object.keys(t.rules), rnd = lehmer(2026), res = {};
  const slip = v => typeof v === 'number' ? Math.max(0, v + [-10, -2, -1, 1, 2, 10][Math.floor(rnd() * 6)]) : { n: v.n + 1 + Math.floor(rnd() * 2), d: v.d };
  const memo = new Map();
  const pick = (ranked, asked, work) => {
    const k = JSON.stringify(work); if (!memo.has(k)) memo.set(k, nextQuestion(id, ranked, asked, pool)); return memo.get(k);
  };
  for (const s of SLIPS) for (const mode of ['chosen', 'random']) {
    const right = Array(MAX).fill(0); let named = 0, namedWrong = 0;
    for (const rule of rules) for (let n = 0; n < EACH; n++) {
      const work = []; let d = diagnose(id, work);
      for (let q = 0; q < MAX; q++) {
        let problem;
        if (mode === 'chosen') problem = pick(d.ranked, work.map(w => w.problem), work);
        else do problem = pool[Math.floor(rnd() * pool.length)]; while (!t.solve(problem, rule));
        const got = t.solve(problem, rule), base = (got ?? t.solve(problem, 'correct')).value;
        work.push({ problem, answer: rnd() < s ? slip(base) : base });
        d = diagnose(id, work);
        if (d.best.id === rule) right[q]++;
      }
      if (d.verdict === 'found') { named++; if (d.best.id !== rule) namedWrong++; }
    }
    const N = rules.length * EACH;
    res[`${mode}-${s}`] = { right: right.map(x => +(100 * x / N).toFixed(1)), named, namedWrong };
  }
  // Students with no rule: right half the time, otherwise a stray answer.
  let blamed = 0; const M = 1000;
  for (let n = 0; n < M; n++) {
    const work = []; let d = diagnose(id, work);
    for (let q = 0; q < MAX; q++) {
      const problem = nextQuestion(id, d.ranked, work.map(w => w.problem), pool);
      const c = t.solve(problem, 'correct').value;
      work.push({ problem, answer: rnd() < 0.5 ? c : slip(c) }); d = diagnose(id, work);
    }
    if (d.verdict === 'found') blamed++;
  }
  res.noRule = { students: M, blamed };
  out.topics[id] = { rules: rules.length, results: res };
}
writeFileSync(new URL('../evaluation.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
for (const [id, t] of Object.entries(out.topics)) { console.log(id); for (const [k, r] of Object.entries(t.results)) console.log(' ', k, JSON.stringify(r)); }
