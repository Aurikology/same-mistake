import { TOPICS } from './rules.js';

// Bayes' rule over the rules in the book, plus one more explanation: no rule at
// all, just scattered mistakes. Without that last one, the nearest rule would
// always win, even when nothing fits.
export const SLIP = 0.08;          // chance a student slips on one question
const SPREAD = 40;                 // a slip could land on many answers
const RANDOM_RIGHT = 0.5;
export const NO_RULE = 'no-rule';

export function diagnose(topicId, work) {
  const topic = TOPICS[topicId], ids = Object.keys(topic.rules);
  const log = {};
  for (const id of ids) log[id] = Math.log(id === 'correct' ? 0.3 : 0.55 / (ids.length - 1));
  log[NO_RULE] = Math.log(0.15);
  const fits = Object.fromEntries(ids.map(id => [id, 0]));
  const wrongFits = { ...fits };
  let wrong = 0;
  for (const { problem, answer } of work) {
    const right = topic.same(topic.solve(problem, 'correct').value, answer);
    if (!right) wrong++;
    for (const id of ids) {
      const r = topic.solve(problem, id), hit = !!r && topic.same(r.value, answer);
      if (hit) { fits[id]++; if (!right) wrongFits[id]++; }
      log[id] += Math.log((hit ? 1 - SLIP : 0) + SLIP / SPREAD);
    }
    log[NO_RULE] += Math.log(right ? RANDOM_RIGHT : (1 - RANDOM_RIGHT) / SPREAD);
  }
  const top = Math.max(...Object.values(log));
  let sum = 0; const p = {};
  for (const id in log) sum += p[id] = Math.exp(log[id] - top);
  const ranked = Object.keys(p).map(id => ({ id, p: p[id] / sum, fits: fits[id] ?? 0, wrongFits: wrongFits[id] ?? 0 }))
    .sort((a, b) => b.p - a.p);
  return { ranked, best: ranked[0], wrong, total: work.length, verdict: verdict(ranked, work.length) };
}

// Say nothing until it is earned: 90% sure, and two wrong answers explained.
function verdict(ranked, total) {
  const b = ranked[0];
  if (b.p < 0.9) return 'unsure';
  if (b.id === NO_RULE) return total >= 4 ? 'no-rule' : 'unsure';
  if (b.id === 'correct') return total >= 3 ? 'correct' : 'unsure';
  return b.wrongFits >= 2 ? 'found' : 'unsure';
}

// The next question is the one whose answer tells us most: the rules still in
// play should disagree on it as evenly as possible.
export function nextQuestion(topicId, ranked, asked, pool = TOPICS[topicId].pool()) {
  const topic = TOPICS[topicId], seen = new Set(asked.map(topic.show));
  // Compare rules with each other, not with "no rule", or none may be left.
  const rules = ranked.filter(r => r.id !== NO_RULE);
  const live = rules.filter(r => r.p > 0.001 * rules[0].p);
  const mass = live.reduce((a, r) => a + r.p, 0);
  let best = null, bestScore = -1;
  for (const problem of pool) {
    if (seen.has(topic.show(problem))) continue;
    const by = new Map(); let ok = true;
    for (const r of live) {
      const got = topic.solve(problem, r.id);
      if (!got) { ok = false; break; }
      const k = topic.key(got.value);
      by.set(k, (by.get(k) ?? 0) + r.p / mass);
    }
    if (!ok) continue;
    let h = 0;
    for (const q of by.values()) h -= q * Math.log2(q);
    // Once one rule is left, prefer a question where it goes wrong.
    if (live[0].id !== 'correct') {
      const mine = topic.key(topic.solve(problem, live[0].id).value);
      if (mine !== topic.key(topic.solve(problem, 'correct').value)) h += 0.01;
    }
    if (h > bestScore + 1e-12) { bestScore = h; best = problem; }
  }
  return best;
}
