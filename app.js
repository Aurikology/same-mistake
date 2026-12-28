import { TOPICS } from './rules.js';
import { diagnose, nextQuestion, NO_RULE } from './diagnose.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const btn = (text, on, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = on; return b; };

const EXAMPLES = {
  subtraction: { rule: 'jump-zero', problems: [[746, 382], [305, 128], [604, 237], [851, 326]] },
  fractions: { rule: 'tops-unchanged', problems: [[1, 5, 3, 5], [1, 2, 1, 3], [2, 3, 1, 4]] },
};
const GAME_LENGTH = 8;
const pools = Object.fromEntries(Object.entries(TOPICS).map(([id, t]) => [id, t.pool()]));

let topicId = 'subtraction', mode = 'check', rows = [], secret = null;
const topic = () => TOPICS[topicId];

const answered = () => rows
  .map(r => ({ problem: topic().parseProblem(r.p), answer: r.a.trim() ? topic().parseAnswer(r.a) : null }))
  .filter(w => w.problem && topic().valid(w.problem) && w.answer != null);

function reset() {
  secret = null;
  if (mode === 'play') rows = [ask([])];
  else {
    const { rule, problems } = EXAMPLES[topicId];
    rows = problems.map(p => ({ p: topic().show(p), a: topic().showAnswer(topic().solve(p, rule).value) }));
  }
  drawAll();
}
const ask = work => {
  const q = nextQuestion(topicId, diagnose(topicId, work).ranked, work.map(w => w.problem), pools[topicId]);
  return { p: topic().show(q), a: '', fixed: true };
};

function drawAll() {
  $('topics').replaceChildren(...Object.entries(TOPICS).map(([id, t]) => {
    const b = btn(t.title, () => { topicId = id; reset(); }); b.setAttribute('aria-pressed', id === topicId); return b;
  }));
  for (const b of $('modes').children) {
    b.setAttribute('aria-pressed', b.dataset.mode === mode);
    b.onclick = () => { mode = b.dataset.mode; reset(); if (mode === 'play') focusLast(); };
  }
  drawSecret(); drawRows(); drawFinding();
}

function drawSecret() {
  const box = $('secret'); box.hidden = mode !== 'play'; box.replaceChildren();
  if (mode !== 'play') return;
  if (!secret) {
    box.append(el('p', 'Pick a wrong way to do these and stick to it. Answer each question your way.'),
      btn('Give me a wrong rule', () => {
        const ids = Object.keys(topic().rules).filter(r => r !== 'correct');
        secret = ids[Math.floor(Math.random() * ids.length)];
        rows = [ask([])]; drawAll(); focusLast();
      }));
  } else {
    // Show the rule at work on an example where it goes wrong.
    const p = pools[topicId].find(q => { const r = topic().solve(q, secret); return r && !topic().same(r.value, topic().solve(q, 'correct').value) && !rows.some(x => x.p === topic().show(q)); });
    const r = topic().solve(p, secret), ul = el('ul', null, 'steps');
    r.steps.forEach(s => ul.append(el('li', s)));
    const b = el('p'); b.append(el('b', 'Your secret rule: ' + lower(topic().rules[secret].name) + '.'));
    box.append(b, el('p', `Example: ${topic().show(p)} = ${topic().showAnswer(r.value)}`), ul);
  }
}
const lower = s => s[0].toLowerCase() + s.slice(1);

function drawRows() {
  $('rows').replaceChildren(...rows.map((r, i) => {
    const row = el('div', null, 'row');
    const p = el('input'), a = el('input', null, 'a'), m = el('span', '', 'm');
    p.value = r.p; p.placeholder = topic().hint; p.readOnly = !!r.fixed; p.setAttribute('aria-label', `Problem ${i + 1}`);
    a.value = r.a; a.placeholder = topic().answerHint; a.setAttribute('aria-label', `Student's answer ${i + 1}`); a.autocomplete = 'off';
    if (topicId === 'subtraction') a.inputMode = 'numeric';
    const mark = () => {
      const q = topic().parseProblem(r.p), ok = q && topic().valid(q), v = topic().parseAnswer(r.a);
      p.setAttribute('aria-invalid', !!r.p.trim() && !ok);
      a.setAttribute('aria-invalid', !!r.a.trim() && v == null);
      const right = ok && v != null && topic().same(v, topic().solve(q, 'correct').value);
      m.textContent = ok && v != null ? (right ? '✓' : '✗') : ''; m.className = right ? 'm ok' : 'm';
      m.setAttribute('aria-label', m.textContent ? (right ? 'right' : 'wrong') : '');
    };
    p.oninput = () => { r.p = p.value; mark(); drawFinding(); };
    a.oninput = () => { r.a = a.value; mark(); if (mode === 'check') drawFinding(); };
    a.onkeydown = e => {
      if (e.key !== 'Enter') return;
      if (mode === 'play') submit(); else if (i === rows.length - 1) addRow({ p: '', a: '' });
    };
    mark();
    row.append(p, el('span', '='), a, m);
    if (mode === 'check') { const x = btn('×', () => { rows.splice(i, 1); drawRows(); drawFinding(); }, 'x'); x.setAttribute('aria-label', `Remove problem ${i + 1}`); row.append(x); }
    else if (i < rows.length - 1) a.readOnly = true;
    return row;
  }));
  $('tools').replaceChildren(...(mode === 'play'
    ? [playState().over ? btn('Play again', () => { reset(); focusLast(); }, 'solid') : btn('That\'s my answer', submit, 'solid')]
    : [btn('Add a problem', () => addRow({ p: '', a: '' })), btn('Clear', () => { rows = [{ p: '', a: '' }]; drawRows(); drawFinding(); focusLast(true); }), btn('Give me a blank quiz', quiz)]));
}
function addRow(r) { rows.push(r); drawRows(); drawFinding(); focusLast(!r.p); }
function focusLast(problem) { const i = $('rows').querySelectorAll(problem ? '.row:last-child input' : '.row:last-child input.a')[0]; i?.focus({ preventScroll: true }); }
function quiz() {
  const asked = [], blank = diagnose(topicId, []);
  while (asked.length < 5) asked.push(nextQuestion(topicId, blank.ranked, asked, pools[topicId]));
  rows = asked.map(p => ({ p: topic().show(p), a: '' })); drawRows(); drawFinding();
}

function playState() {
  const last = rows.at(-1), waiting = last && !last.done, work = answered().slice(0, waiting ? rows.length - 1 : undefined);
  const d = diagnose(topicId, work);
  return { d, work, over: d.verdict !== 'unsure' && d.verdict !== 'no-rule' || work.length >= GAME_LENGTH };
}
function submit() {
  const last = rows.at(-1);
  if (last.done || topic().parseAnswer(last.a) == null) { focusLast(); return; }
  last.done = true;
  const st = playState();
  if (!st.over) rows.push(ask(st.work));
  drawRows(); drawFinding(); if (!st.over) focusLast();
}

function drawFinding() {
  const box = $('finding'); box.replaceChildren();
  const work = mode === 'play' ? playState().work : answered(), d = diagnose(topicId, work), t = topic();
  const over = mode === 'play' && playState().over;
  if (!work.length) {
    box.append(el('h2', mode === 'play' ? 'I haven\'t seen anything yet.' : 'Type in a problem and what the student wrote.'));
    box.append(el('p', mode === 'play' ? `Answer the first question your way. I get ${GAME_LENGTH} questions at most.` : 'Include the right answers too. They rule things out.'));
    return;
  }
  if (d.verdict === 'found') {
    const { id, fits, wrongFits } = d.best, r = t.rules[id], h = el('h2');
    h.append(el('mark', r.name)); box.append(h);
    const right = d.total - d.wrong;
    box.append(el('p', (fits === d.total
      ? `This one rule gives all ${d.total} answers on the sheet` + (right ? `, including the ${right === 1 ? 'one that is' : right + ' that are'} right.` : '.')
      : `This one rule gives ${fits} of the ${d.total} answers, including ${wrongFits} of the ${d.wrong} wrong ones.`)
      + (mode === 'play' ? ` It took ${d.total} questions.` : '')));
    const w = work.find(x => { const s = t.solve(x.problem, id); return s && t.same(s.value, x.answer) && !t.same(x.answer, t.solve(x.problem, 'correct').value); });
    const ul = el('ul', null, 'steps'); t.solve(w.problem, id).steps.forEach(s => ul.append(el('li', s)));
    box.append(el('h3', `How they got ${t.show(w.problem)} = ${t.showAnswer(w.answer)}`), ul);
    const next = predict(id, work);
    if (next) {
      const p = el('p', `${t.show(next)} = `, 'predict'); p.append(el('span', t.showAnswer(t.solve(next, id).value)));
      box.append(el('h3', 'What they will write next'), p);
      if (mode === 'check') box.append(btn('Ask them this one', () => addRow({ p: t.show(next), a: '' })));
    }
    box.append(el('h3', 'Something to try'), el('p', r.fix));
    return;
  }
  if (d.verdict === 'correct') {
    box.append(el('h2', `${t.rules.correct.name}.`), el('p', d.wrong ? `${d.wrong} of ${d.total} answers ${d.wrong === 1 ? 'is' : 'are'} wrong, but no wrong rule explains ${d.wrong === 1 ? 'it' : 'them'} better than a slip.` : `All ${d.total} answers are right, and these questions would have caught the rules this app knows.`));
    if (mode === 'play') box.append(el('p', 'If you had a rule in mind, it never changed an answer.'));
    return;
  }
  const none = d.verdict === 'no-rule' || over;
  box.append(el('h2', none ? 'No rule I know fits this.' : 'Not sure yet.'));
  box.append(el('p', none
    ? 'The mistakes look scattered, or come from a rule that isn\'t in the app. Ask the student to talk through one of them.'
    : d.total === 1 ? 'One answer can fit several rules. This is where the odds stand.' : 'More than one explanation still fits. This is where the odds stand.'));
  const ol = el('ul', null, 'odds');
  for (const r of d.ranked.slice(0, 4)) if (r.p >= 0.005) {
    const li = el('li'), bar = el('i'), fill = el('b'); fill.style.width = r.p * 100 + '%'; bar.append(fill);
    li.append(el('span', r.id === NO_RULE ? 'No single rule' : t.rules[r.id].name), bar, el('span', Math.min(99, Math.round(r.p * 100)) + '%')); ol.append(li);
  }
  box.append(ol);
  if (mode === 'check') {
    const q = nextQuestion(topicId, d.ranked, work.map(w => w.problem), pools[topicId]);
    box.append(el('h3', 'Best question to ask next'), el('p', t.show(q), 'predict'), btn('Add it to the sheet', () => addRow({ p: t.show(q), a: '' }), 'solid'));
  }
}
function predict(id, work) {
  const t = topic(), seen = new Set(work.map(w => t.show(w.problem)));
  return pools[topicId].find(p => { const r = t.solve(p, id); return r && !seen.has(t.show(p)) && !t.same(r.value, t.solve(p, 'correct').value); });
}

async function evaluation() {
  const e = await (await fetch('evaluation.json')).json(), s = e.topics.subtraction, c = s.results['chosen-0.1'].right, r = s.results['random-0.1'].right;
  const all = Object.values(e.topics).flatMap(t => Object.entries(t.results).filter(([k]) => k !== 'noRule').map(([, v]) => v));
  const named = all.reduce((a, v) => a + v.named, 0), bad = all.reduce((a, v) => a + v.namedWrong, 0);
  const none = Object.values(e.topics).map(t => t.results.noRule), blamed = none.reduce((a, v) => a + v.blamed, 0), stu = none.reduce((a, v) => a + v.students, 0);
  $('evaltext').textContent = `I tested it on simulated students who each follow one rule but slip on 1 question in 10. After 3 questions chosen by the app, its top guess is right for ${Math.round(c[2])} in 100 students. With random questions it is ${Math.round(r[2])} in 100. Across every test it named a wrong rule ${named.toLocaleString('en')} times and ${bad === 0 ? 'never picked the wrong one' : `picked the wrong one ${bad} times`}. When students made mistakes with no rule behind them, it blamed a rule for ${blamed} of ${stu.toLocaleString('en')}.`;
  const W = 720, H = 300, L = 46, R = 150, T = 14, B = 44, X = i => L + i * (W - L - R) / 7, Y = v => T + (100 - v) / 100 * (H - T - B);
  const line = v => v.map((y, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(y)}`).join('');
  const dots = (v, col) => v.map((y, i) => `<circle cx="${X(i)}" cy="${Y(y)}" r="4" fill="${col}"><title>${i + 1} questions: ${y}%</title></circle>`).join('');
  $('chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of students diagnosed correctly by number of questions" font-size="15" fill="#5a6180">
    ${[0, 50, 100].map(v => `<path d="M${L} ${Y(v)}H${W - R}" stroke="#c9cfe4"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`).join('')}
    ${c.map((_, i) => `<text x="${X(i)}" y="${H - B + 22}" text-anchor="middle">${i + 1}</text>`).join('')}
    <text x="${(L + W - R) / 2}" y="${H - 3}" text-anchor="middle">Questions asked</text>
    <path d="${line(r)}" fill="none" stroke="#8f97b5" stroke-width="2.5"/>${dots(r, '#8f97b5')}
    <path d="${line(c)}" fill="none" stroke="#1d3fbb" stroke-width="3"/>${dots(c, '#1d3fbb')}
    <text x="${X(7) + 12}" y="${Y(c[7]) + 5}" fill="#1d3fbb" font-weight="700">App's questions</text><text x="${X(7) + 12}" y="${Y(r[7]) + 9}">Random questions</text></svg>`;
  $('chartcap').textContent = `Right rule ranked first, subtraction, ${(s.rules * e.studentsPerRule).toLocaleString('en')} simulated students per line.`;
}

reset();
evaluation().catch(() => { $('evaltext').textContent = 'The test results could not be loaded. They are in evaluation.json in the code.'; });
