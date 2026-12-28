// The wrong rules, written as procedures that actually do the sum the wrong way.
// The subtraction rules follow the "bugs" catalogued by Brown & Burton (1978)
// and VanLehn (1990). The fraction rules are common errors in the same spirit.

const PLACES = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands'];
const digits = n => String(n).split('').reverse().map(Number);

// Does a - b column by column under one rule.
// Returns { value, steps } or null if the rule gets stuck on this problem.
export function subtract(a, b, rule = 'correct') {
  if (rule === 'add') return { value: a + b, steps: [`Added instead: ${a} + ${b} = ${a + b}.`] };
  const t = digits(a), orig = digits(a), u = digits(b), out = [], steps = [];
  for (let i = 0; i < t.length; i++) {
    const blank = u[i] === undefined, B = blank ? 0 : u[i], at = PLACES[i] + ': ';
    if (blank && rule === 'stop-at-blank') { steps.push(`${at}nothing underneath, so left it out.`); continue; }
    if (rule === 'zero-minus' && orig[i] === 0 && B > 0) { out[i] = B; steps.push(`${at}0 − ${B}, wrote ${B}.`); continue; }
    if (rule === 'zero-wins' && orig[i] === 0 && B > 0) { out[i] = 0; steps.push(`${at}0 − ${B}, wrote 0.`); continue; }
    if (rule === 'minus-zero' && !blank && B === 0 && t[i] > 0) { out[i] = 0; steps.push(`${at}${t[i]} − 0, wrote 0.`); continue; }
    if (rule === 'same-digit' && t[i] === B && B > 0) { out[i] = B; steps.push(`${at}${B} − ${B}, wrote ${B}.`); continue; }
    if (t[i] >= B) { out[i] = t[i] - B; if (!blank || t[i]) steps.push(`${at}${t[i]} − ${B} = ${out[i]}.`); continue; }
    if (rule === 'flip') { out[i] = B - t[i]; steps.push(`${at}${t[i]} − ${B}, flipped it: ${B} − ${t[i]} = ${out[i]}.`); continue; }
    if (rule === 'zero-out') { out[i] = 0; steps.push(`${at}${t[i]} − ${B} "can't be done", wrote 0.`); continue; }
    if (i === t.length - 1) return null;
    const note = borrow(t, i, rule);
    if (note === null) return null;
    const T = t[i] + 10;
    out[i] = T - B;
    steps.push(`${at}${t[i]} is too small, made it ${T}. ${note} ${T} − ${B} = ${out[i]}.`);
  }
  let value = 0;
  out.forEach((d, i) => { value += d * 10 ** i; });
  return { value, steps };
}

function borrow(t, i, rule) {
  let j = i + 1;
  const name = k => PLACES[k].toLowerCase();
  if (rule === 'free-ten') return 'Took the ten from nowhere.';
  if (rule === 'far-left') {
    j = t.length - 1;
    if (t[j] === 0) return null;
    t[j]--; return `Borrowed from the ${name(j)}, the first digit.`;
  }
  if (t[j] === 0) {
    if (rule === 'stop-at-zero') return `Next digit is 0, so changed nothing.`;
    if (rule === 'nine-only') { t[j] = 9; return `Changed the 0 to 9, but borrowed from no one.`; }
  }
  const from = j;
  while (j < t.length && t[j] === 0) { if (rule !== 'jump-zero') t[j] = 9; j++; }
  if (j >= t.length) return null;
  t[j]--;
  if (rule === 'jump-zero' && j > from) return `Skipped the 0 and borrowed from the ${name(j)}.`;
  return `Borrowed from the ${name(j)}.`;
}

export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const F = (n, d) => ({ n, d });

export function addFractions([a, b, c, d], rule = 'correct') {
  const L = (b * d) / gcd(b, d), x = (a * L) / b, y = (c * L) / d;
  const w = (n, dd, ...steps) => ({ value: F(n, dd), steps });
  switch (rule) {
    case 'correct': return b === d
      ? w(a + c, b, `Same bottoms, so add the tops: ${a} + ${c} = ${a + c}.`)
      : w(x + y, L, `Make both bottoms ${L}: ${x}/${L} + ${y}/${L}.`, `Add the tops: ${x} + ${y} = ${x + y}.`);
    case 'straight-across': return w(a + c, b + d, `Tops: ${a} + ${c} = ${a + c}.`, `Bottoms: ${b} + ${d} = ${b + d}.`);
    case 'bigger-bottom': return w(a + c, Math.max(b, d), `Tops: ${a} + ${c} = ${a + c}.`, `Kept the bigger bottom, ${Math.max(b, d)}.`);
    case 'tops-unchanged': return w(a + c, b === d ? b : L, `Found the common bottom, ${b === d ? b : L}.`, `Did not change the tops: ${a} + ${c} = ${a + c}.`);
    case 'multiply': return w(a * c, b * d, `Tops: ${a} × ${c} = ${a * c}.`, `Bottoms: ${b} × ${d} = ${b * d}.`);
    case 'cross-then-add': return w(a * d + c * b, b + d, `Cross-multiplied the tops: ${a * d} + ${c * b} = ${a * d + c * b}.`, `Added the bottoms: ${b} + ${d} = ${b + d}.`);
  }
}

// name: what the student does. fix: something a teacher can try next.
export const TOPICS = {
  subtraction: {
    title: 'Subtraction',
    rules: {
      'correct':       { name: 'Subtracts correctly' },
      'flip':          { name: 'Always takes the smaller digit from the bigger one', fix: 'Act out 52 − 38 with ten-sticks and single blocks. Eight singles cannot come out of two, so a stick has to be broken up.' },
      'free-ten':      { name: 'Borrows a ten, but never takes it from anywhere', fix: 'Have them trade a real ten-stick for ten singles, then count how many sticks are left.' },
      'stop-at-zero':  { name: 'Borrows correctly, except when the next digit is 0', fix: 'Try 402 − 7 with money: no tens in the wallet, so a hundred must be changed into tens first.' },
      'nine-only':     { name: 'Turns 0 into 9 when borrowing, but never pays for it', fix: 'Ask where the 90 came from. Write 400 as 3 hundreds, 9 tens and 10 ones, and add it back up.' },
      'jump-zero':     { name: 'Skips over a 0 when borrowing', fix: 'Trade a hundred for ten tens first, on paper, and only then a ten for ten ones.' },
      'far-left':      { name: 'Always borrows from the first digit', fix: 'Ask how many ones a hundred is worth. Trading it for only ten ones loses 90.' },
      'zero-minus':    { name: 'Thinks 0 take away a number is that number', fix: 'Ask: you have 0 apples and I want 4. How many do you have after?' },
      'zero-wins':     { name: 'Thinks 0 take away anything is 0', fix: 'Use a number line for 20 − 4. The answer is not 20.' },
      'zero-out':      { name: 'Writes 0 whenever the top digit is too small', fix: 'Estimate first. Is 52 − 38 closer to 10 or 20? Then check the answer against the guess.' },
      'minus-zero':    { name: 'Thinks a number take away 0 is 0', fix: 'Ask: you have 6 apples and I take none. How many now?' },
      'same-digit':    { name: 'Thinks a number take away itself is that number', fix: 'Ask: you have 4 apples and I take 4. How many now?' },
      'stop-at-blank': { name: 'Leaves out digits with nothing underneath', fix: 'Write the missing 0 in: 345 − 021. Then every column has a partner.' },
      'add':           { name: 'Adds instead of subtracting', fix: 'Check the sign first. Ask if the answer should be bigger or smaller than the first number.' },
    },
    solve: ([a, b], rule) => subtract(a, b, rule),
    same: (x, y) => x === y,
    key: v => String(v),
    show: ([a, b]) => `${a} − ${b}`,
    showAnswer: String,
    valid: ([a, b]) => Number.isInteger(a) && Number.isInteger(b) && a > b && b >= 0 && a <= 99999,
    parseProblem(text) { const m = /^\s*(\d{1,5})\s*[-−–]\s*(\d{1,5})\s*$/.exec(text); return m && [+m[1], +m[2]]; },
    parseAnswer(text) { return /^\s*\d{1,6}\s*$/.test(text) ? +text : null; },
    hint: '52 − 38', answerHint: '14',
    pool() {
      const out = [], r = lehmer(11);
      while (out.length < 400) {
        const a = 100 + Math.floor(r() * 900), three = r() < 0.7;
        const b = three ? 100 + Math.floor(r() * 900) : 11 + Math.floor(r() * 88);
        const A = r() < 0.4 ? Math.floor(a / 100) * 100 + (a % 10) : a; // plenty of middle zeros
        if (A - b > 9) out.push([A, b]);
      }
      return out;
    },
  },
  fractions: {
    title: 'Adding fractions',
    rules: {
      'correct':         { name: 'Adds fractions correctly' },
      'straight-across': { name: 'Adds the tops, then adds the bottoms', fix: 'Try 1/2 + 1/2 their way. It gives 2/4, which is one half. Does that make sense for two halves?' },
      'bigger-bottom':   { name: 'Adds the tops and keeps the bigger bottom', fix: 'Draw 1/2 and 1/4 as parts of the same bar. The half has to be cut into quarters before counting.' },
      'tops-unchanged':  { name: 'Finds a common bottom, but leaves the tops as they were', fix: 'Shade 1/2, then cut the bar into sixths. How many sixths are shaded? Not one.' },
      'multiply':        { name: 'Multiplies instead of adding', fix: 'Ask if the answer should be bigger or smaller than the first fraction. Then check.' },
      'cross-then-add':  { name: 'Cross-multiplies the tops, then adds the bottoms', fix: 'The tops are right for the bottom b × d. Ask what size the pieces are now.' },
    },
    solve: addFractions,
    same: (x, y) => x.n * y.d === y.n * x.d,
    key: v => { const g = gcd(v.n, v.d); return `${v.n / g}/${v.d / g}`; },
    show: ([a, b, c, d]) => `${a}/${b} + ${c}/${d}`,
    showAnswer: v => `${v.n}/${v.d}`,
    valid: p => p.every(n => Number.isInteger(n) && n > 0 && n < 100),
    parseProblem(text) { const m = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\+\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/.exec(text); return m && m.slice(1).map(Number); },
    parseAnswer(text) {
      const m = /^\s*(?:(\d{1,2})\s+)?(\d{1,4})\s*\/\s*(\d{1,4})\s*$/.exec(text);
      if (m && +m[3]) return F((+m[1] || 0) * +m[3] + +m[2], +m[3]);
      return /^\s*\d{1,3}\s*$/.test(text) ? F(+text, 1) : null;
    },
    hint: '1/2 + 1/3', answerHint: '5/6',
    pool() {
      const out = [];
      for (let b = 2; b <= 8; b++) for (let d = 2; d <= 8; d++)
        for (let a = 1; a < b; a++) for (let c = 1; c < d; c++)
          if (gcd(a, b) === 1 && gcd(c, d) === 1) out.push([a, b, c, d]);
      return out;
    },
  },
};

// Small seeded generator, so the question pool and the evaluation never change.
export function lehmer(seed) { let s = seed; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
