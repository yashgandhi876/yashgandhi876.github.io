/* The exercises of this guide. The kit (../guide-kit/kit.js) starts them. */
(() => {
  const { el, btn, row, say, save, paint, $$ } = KIT, T = () => KIT.state.text;
  const sub = t => el('p', { className: 'sub', textContent: t }), head = (r, h, t) => r.append(el('h3', { textContent: h }), sub(t));
  const words = s => (s.trim().match(/\S+/g) || []).length;
  let ids = 0;
  /* a labelled box that remembers what you typed */
  const field = (key, label, hint, big = true, onchange = () => {}) => {
    const id = 'f' + ++ids, box = el(big ? 'textarea' : 'input', { id, value: T()[key] || '', oninput: () => { T()[key] = box.value; save(); onchange(); } });
    if (!big) box.type = 'text';
    return { box, node: el('div', {}, el('label', { className: 'f', htmlFor: id }, label, hint ? el('small', { textContent: hint }) : null), box) };
  };
  const pick = (label, opts, onchange) => { const s = el('select', { onchange }); s.append(...opts.map(([value, textContent]) => el('option', { value, textContent }))); return { s, node: el('label', { className: 'fld' }, label, s) }; };
  const notes = (ul, list) => ul.replaceChildren(...list.map(([ok, t]) => el('li', { className: ok ? 'ok' : '' }, el('span', { className: 'sr', textContent: ok ? 'Done: ' : 'To do: ' }), t)));
  const copy = (get, label = 'Copy') => { const b = btn(label, async () => { try { await navigator.clipboard.writeText(get()); b.textContent = 'Copied'; } catch { b.textContent = 'Could not copy'; } setTimeout(() => { b.textContent = label; }, 1800); }); return b; };
  const timer = (secs, idle) => {
    const out = el('span', { className: 'sub', textContent: idle }); let t, from;
    const stop = () => { clearInterval(t); t = 0; b.textContent = 'Start the clock'; };
    const b = btn('Start the clock', () => { if (t) { const s = Math.round((Date.now() - from) / 1000); stop(); out.textContent = `You took ${s} seconds. ${s > secs ? 'Cut one sentence and try again.' : s < secs / 3 ? 'Quite short. Is the proof in it?' : 'Good length.'}`; say(out.textContent); return; }
      from = Date.now(); b.textContent = 'Stop'; const tick = () => { const s = Math.round((Date.now() - from) / 1000); out.textContent = `${s} seconds${s > secs ? ', time to finish' : ''}`; }; tick(); t = setInterval(tick, 500); }, 'go');
    return row(b, out);
  };

  const ROUNDS = [
    ['CV check', 'A recruiter or a program', 'Often under a minute', 'Do your skills and years match? Is it easy to read?', 'Put the lines that match this job at the top.', 'CV and introduction', 'intro'],
    ['First call', 'A recruiter', '15 to 30 minutes', 'Are you clear, interested, available and within the budget?', 'Know your introduction, notice period and pay range.', 'CV and introduction', 'intro'],
    ['Coding', 'An engineer', '45 to 60 minutes', 'Can you break down a problem, write working code and explain it?', 'Solve problems aloud with a clock.', 'The coding round', 'coding'],
    ['Technical', 'One or two engineers', '45 to 60 minutes', 'Do you understand the tools on your CV, and why you used them?', 'Prepare two projects down to the fifth “why”.', 'Talk about your projects', 'projects'],
    ['System design', 'A senior engineer', '45 to 60 minutes', 'Can you turn a big, unclear problem into clear parts?', 'Practise asking before drawing.', 'The system design round', 'design'],
    ['Manager', 'Your future manager', '30 to 60 minutes', 'How do you act when people disagree or things go wrong?', 'Bring six true stories.', 'Behavioural questions', 'stories'],
    ['HR', 'Someone from HR', '15 to 45 minutes', 'Will you accept, when can you join, and are your papers in order?', 'Decide your numbers before the call.', 'HR and salary', 'salary'],
  ];

  const LADDER = [
    ['What did you build?', 'A search for orders, so shop staff can find one while the customer is on the phone.'],
    ['How does it work?', 'The service asks a search index for matching orders, then loads the details from the database.'],
    ['Why a separate index and not the database?', 'Staff type part of a name. The database had to read almost every row for that. The index is made for it.'],
    ['What did that cost you?', 'There are now two copies. The index can be a few seconds behind, and we have one more thing to run.'],
    ['What happens when the index is down?', 'Search by order number still works, because it goes to the database. Search by name shows a clear message. I would like to rebuild the index faster than we can today.'],
  ];

  const STEPS = ['Repeat the problem and ask about odd cases', 'Do a small example by hand', 'Say the simple way, then a better way', 'Check that they agree with your plan', 'Write the code, saying what each part is for', 'Run it by hand with an empty and a normal case'];

  KIT.start({
    rounds(root) {
      head(root, 'Open a round', 'See who you meet, what they check and what to prepare.');
      const out = el('div', { className: 'msg' }), bs = ROUNDS.map((r, i) => btn(r[0], () => show(i)));
      const show = i => { const [n, who, time, test, prep, title, ch] = ROUNDS[i]; bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
        out.replaceChildren(...[['You meet', who], ['Usual length', time], ['They ask themselves', test], ['Prepare', prep]].map(([a, b]) => el('p', {}, el('strong', { textContent: a + ': ' }), b)), el('a', { href: ch + '.html', textContent: `Go to “${title}”` })); say(`${n}. ${test}`); };
      root.append(row(...bs), out); show(0);
    },

    plan(root) {
      head(root, 'Your plan', 'Choose your days and hours. The plan changes as you do.');
      const draw = () => {
        const d = +days.s.value, h = +hours.s.value, f = lvl.s.value === 'f', w = weak.s.value;
        /* each topic has small tasks, done in this order; the last ones repeat */
        const JOBS = {
          code: ['Three easy coding problems aloud', 'One new coding problem, and repeat one from before', 'One coding problem with a clock while someone watches'],
          tech: [f ? 'Main language: explain ten basics aloud' : 'Main skill of the job: explain ten ideas aloud, with one cost for each', 'The skill in the job description that you know least', 'Ten technical questions without notes, then check'],
          proj: ['First project: five steps and a drawing', 'Second project: five steps and a drawing', 'Five whys on both projects'],
          story: ['Write two stories', 'Write two more stories', 'Write the last two stories', 'Say all six stories aloud'],
          design: ['One design question: ask, draw, go deep'], money: ['Decide your three pay numbers and your questions for them'],
        };
        const share = { code: 3, tech: 3, proj: 2, story: 2, ...(f ? {} : { design: 1.5 }), money: .6 }; share[w] *= 2;
        const debt = Object.fromEntries(Object.keys(share).map(k => [k, k === w ? 5 : k === 'proj' ? 2 : 0])), done = {}, total = Object.values(share).reduce((a, b) => a + b, 0);
        /* the topic that has waited longest comes next, so topics are spread out and not studied in one lump */
        const next = used => { const ks = Object.keys(share); ks.forEach(k => { debt[k] += share[k]; }); const k = ks.filter(x => !used.has(x)).sort((x, y) => debt[y] - debt[x])[0]; debt[k] -= total; used.add(k); const n = done[k] = (done[k] || 0) + 1; return [k, JOBS[k][n <= JOBS[k].length ? n - 1 : JOBS[k].length - 1 - (k === 'code' ? n % 2 : 0)]]; };
        const plan = [];
        for (let i = 1; i < d; i++) { const used = new Set(), day = []; if (i === 1) day.push(['intro', 'Write your introduction and say it five times']); if (i === d - 1 && d > 3) day.push(['mock', 'Full mock interview, then fix one thing']); while (day.length < Math.max(h, i === 1 ? 2 : 1)) day.push(next(used)); plan.push(day); }
        const NAME = { code: 'coding problems', tech: 'technical questions', proj: 'projects', story: 'stories', design: 'design', money: 'pay and your questions', intro: 'introduction', mock: 'mock interview' };
        const rows = [], LAST = 'Light day: introduction, two projects, your stories, one easy problem and your setup. Then rest.';
        if (d <= 7) plan.forEach((p, i) => rows.push([i + 1, i + 1, p.map(x => x[1]).join('. ') + '.' + (i ? ' First, 10 minutes on what you missed before.' : '')]));
        else { const weeks = []; for (let i = 0; i < plan.length; i += 7) weeks.push([i, plan.slice(i, i + 7)]); if (weeks.at(-1)[1].length < 3) { const x = weeks.pop(); weeks.at(-1)[1].push(...x[1]); }
          for (const [i, wk] of weeks) { const jobs = wk.flat(), n = {}; jobs.forEach(([k]) => { n[k] = (n[k] || 0) + 1; }); const top = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; rows.push([i + 1, i + wk.length, `Most time on ${NAME[top]}. ${[...new Set(jobs.map(x => x[1]))].join('. ')}. Start each day with 10 minutes on what you missed before.`]); } }
        rows.push([d, d, LAST]);
        body.replaceChildren(...rows.map(([a, b, t]) => el('tr', {}, el('th', { scope: 'row', textContent: a === b ? `Day ${a}` : `Days ${a} to ${b}` }), el('td', { textContent: t }))));
        plain = rows.map(([a, b, t]) => `${a === b ? `Day ${a}` : `Days ${a} to ${b}`}: ${t}`).join('\n'); T().plan = [days, hours, lvl, weak].map(x => x.s.value).join(); save();
      };
      let plain = '';
      const days = pick('Days left', [1, 2, 3, 5, 7, 14, 30].map(n => [n, n === 1 ? '1 day' : n + ' days']), draw), hours = pick('Time each day', [[1, '1 hour'], [2, '2 hours'], [3, '3 hours or more']], draw),
        lvl = pick('You are', [['f', 'a fresher'], ['e', 'experienced']], draw), weak = pick('You feel least ready for', [['code', 'coding problems'], ['tech', 'technical questions'], ['proj', 'project questions'], ['story', 'behavioural questions']], draw);
      const body = el('tbody'); const old = (T().plan || '7,1,e,code').split(','); [days, hours, lvl, weak].forEach((x, i) => { x.s.value = old[i]; });
      root.append(row(days.node, hours.node, lvl.node, weak.node), el('div', { className: 'tbl' }, el('table', { className: 'stack' }, body)), row(copy(() => plain, 'Copy my plan'))); draw();
    },

    cvline(root) {
      head(root, 'Fix one line of your CV', 'Fill in the three parts. Do not write anything private. It stays in this browser.');
      const VAGUE = /\b(responsible for|worked on|involved in|helped with|handled|various|etc)\b/i, ul = el('ul', { className: 'notes' }), out = el('p', { className: 'big' });
      const draw = () => { const [a, b, c] = [act, thing, res].map(f => f.box.value.trim().replace(/[.,]+$/, '')), line = [a, b].filter(Boolean).join(' ') + (c ? `, ${c}` : '');
        out.textContent = line ? line[0].toUpperCase() + line.slice(1) + '.' : 'Rebuilt the order search for an online bookshop, so staff find an order in 2 seconds instead of 15.';
        notes(ul, [[a && !VAGUE.test(line), a && VAGUE.test(line) ? `“${line.match(VAGUE)[0]}” hides what you did. Try: built, fixed, moved, cut, led, designed.` : 'It starts with what you did, not with your duty'], [!!c, 'It says what changed'], [/\d/.test(line) || /\b(no longer|stopped|every|all|half|twice|instead)\b/i.test(c), 'It has a number, or something they can picture'], [!!line && words(line) <= 30, `It is short enough to read in one breath (${words(line)} of 30 words)`]]); };
      const act = field('cv1', 'Action', 'A verb: built, cut, fixed, moved', false, draw), thing = field('cv2', 'Thing', 'What, and for whom', false, draw), res = field('cv3', 'Result', 'so ... / which ...', false, draw);
      root.append(act.node, thing.node, res.node, out, ul, row(copy(() => out.textContent, 'Copy the line'))); draw();
    },

    intro(root) {
      head(root, 'Build your introduction', 'Write as you speak. Then put the text away and say it with the clock.');
      const ul = el('ul', { className: 'notes' }), parts = () => [now, proof, next].map(f => f.box.value);
      const draw = () => { const p = parts(), n = p.reduce((s, x) => s + words(x), 0), secs = Math.round(n / 130 * 60);
        notes(ul, [[p.every(x => words(x) > 3), 'All three parts are there'], [/\d/.test(p[1]) || /\b(instead|faster|fewer|stopped|first)\b/i.test(p[1]), 'The proof shows what changed'], [n > 0 && secs >= 25 && secs <= 90, n ? `About ${secs} seconds at a calm speed (aim for 25 to 90)` : 'Length: 25 to 90 seconds at a calm speed'], [n > 0 && words(p[1]) >= words(p[0]), 'The proof is at least as long as “now”']]); };
      const now = field('in1', 'Now', 'I am a ... and I look after ...', true, draw), proof = field('in2', 'Proof', 'Last year I ... and now ...', true, draw), next = field('in3', 'Next', 'I enjoy ..., and this role ...', true, draw);
      root.append(now.node, proof.node, next.node, ul, timer(90, 'Up to 90 seconds'), row(copy(() => parts().map(x => x.trim()).filter(Boolean).join(' '), 'Copy my introduction'))); draw();
    },

    ladder(root) {
      head(root, 'Go down the ladder', 'The project is the order search from above. Answer each question for your own project before you open the next.');
      const ol = el('ol', { className: 'rungs' }), msg = sub(''); let n = 0;
      const go = btn('', () => { const [q, a] = LADDER[n++], li = el('li', {}, el('b', { textContent: q }), el('p', { textContent: a })); ol.append(li); say(`${q} ${a}`); draw(); }, 'go'), again = btn('Start again', () => { n = 0; ol.replaceChildren(); draw(); });
      const draw = () => { go.hidden = n === LADDER.length; again.hidden = !n; go.textContent = n ? 'Ask one level deeper' : 'Ask the first question'; msg.textContent = n === LADDER.length ? 'The last answer admits a limit. That is where you want to end: at a limit that you can explain.' : ''; };
      root.append(ol, msg, row(go, again)); draw();
    },

    order(root) {
      head(root, 'Put the steps in order', 'Move the steps until they are in the order you would follow in the round.');
      let list = [4, 0, 3, 5, 2, 1]; const ol = el('ol', { className: 'rank' }), msg = el('p', { className: 'msg', role: 'status', hidden: true });
      const move = (i, d) => { [list[i], list[i + d]] = [list[i + d], list[i]]; draw(); const b = $$('button', ol.children[i + d]); (b[d < 0 ? 0 : 1].disabled ? b[d < 0 ? 1 : 0] : b[d < 0 ? 0 : 1]).focus(); say(`${STEPS[list[i + d]]}, now step ${i + d + 1}`); };
      const draw = check => { ol.replaceChildren(...list.map((s, i) => { const up = btn('↑', () => move(i, -1)), dn = btn('↓', () => move(i, 1)); up.ariaLabel = `Move up: ${STEPS[s]}`; dn.ariaLabel = `Move down: ${STEPS[s]}`; up.disabled = !i; dn.disabled = i === list.length - 1; return el('li', { className: check ? (s === i ? 'ok' : 'no') : '' }, el('span', { textContent: STEPS[s] }), up, dn); })); if (!check) msg.hidden = true; };
      root.append(ol, row(btn('Check', () => { draw(true); const n = list.filter((s, i) => s === i).length; msg.hidden = false; msg.className = 'msg ' + (n === 6 ? 'good' : 'bad'); msg.textContent = n === 6 ? 'Right. Four steps come before the first line of code.' : `${n} of 6 are in place. Ask yourself: could I do this step without the one above it?`; }, 'go')), msg); draw();
    },

    star(root) {
      head(root, 'Write a story', 'Choose a theme and write it as you would say it. Leave out private names.');
      const THEMES = ['A disagreement about work', 'Something I broke or got wrong', 'A deadline that was too close', 'Someone I helped', 'Something new I had to learn fast', 'A problem I fixed without being asked'];
      const P = [['s', 'Situation', 'Where were we? One or two sentences.', ''], ['t', 'Task', 'What was my job in it?', 'k2'], ['a', 'Action', 'What did I do, step by step, and why?', 'k3'], ['r', 'Result', 'What changed, and what did I learn?', 'k4']];
      const key = (i, p) => `star${i}${p}`, full = i => P.every(([p]) => words(T()[key(i, p)] || '') > 3);
      const bar = el('div', { className: 'meter', ariaHidden: 'true' }), ul = el('ul', { className: 'notes' }), hold = el('div'), count = sub('');
      const which = pick('Story', THEMES.map((t, i) => [i, t]), () => open());
      const draw = () => { const i = which.s.value, v = P.map(([p]) => T()[key(i, p)] || ''), n = v.map(words), all = n.reduce((a, b) => a + b, 0), txt = v[2], I = (txt.match(/\bI\b/g) || []).length, we = (txt.match(/\bwe\b/gi) || []).length;
        bar.hidden = !all; bar.replaceChildren(...P.map(([, name, , c], k) => { const s = el('span', { className: c, textContent: name }); s.style.flex = `${n[k]} 1 0`; return s; }));
        notes(ul, [[all > 0 && n[2] >= all / 2, all ? `Action is ${Math.round(n[2] / all * 100)}% of the story (aim for half or more)` : 'Action is half of the story or more'], [I > 0 && I >= we, I + we ? `Action says “I” ${I} times and “we” ${we} times` : 'Action says “I”, not only “we”'], [words(v[3]) > 3, 'There is a result'], [/\b(learned|learnt|now I|since then|next time)\b/i.test(v[3]), 'There is a lesson: “Since then I ...”'], [all >= 80 && all <= 300, all ? `About ${Math.round(all / 130 * 60)} seconds long (aim for 40 to 140)` : 'Length: 40 to 140 seconds']]);
        [...which.s.options].forEach((o, k) => { o.textContent = (full(k) ? '✓ ' : '') + THEMES[k]; }); count.textContent = `${THEMES.filter((_, k) => full(k)).length} of 6 stories written.`; };
      const open = () => { const i = which.s.value; hold.replaceChildren(...P.map(([p, name, hint]) => field(key(i, p), name, hint, true, draw).node)); draw(); };
      root.append(row(which.node), hold, bar, ul, timer(140, 'Say it aloud, up to 2 minutes'), row(copy(() => P.map(([p, name]) => `${name}: ${T()[key(which.s.value, p)] || ''}`).join('\n'), 'Copy this story')), count); open();
    },

    breathe(root) {
      head(root, 'One calm minute', 'Breathe in for 4 seconds and out for 6. Stop if you feel dizzy.');
      const ball = el('i'), word = el('span', { textContent: 'Ready?' }), left = sub(''); let t;
      const stop = m => { clearInterval(t); t = 0; ball.style.transform = ''; word.textContent = m; left.textContent = ''; b.textContent = 'Start'; say(m); };
      const b = btn('Start', () => { if (t) return stop('Ready?'); let s = 0; b.textContent = 'Stop'; const tick = () => { if (s === 60) return stop('Well done'); const k = s % 10, inn = k < 4; if (k === 0 || k === 4) { word.textContent = inn ? 'Breathe in' : 'Breathe out'; say(word.textContent); } ball.style.transform = `scale(${inn ? .55 + .45 * (k + 1) / 4 : 1 - .45 * (k - 3) / 6})`; left.textContent = `${60 - s} seconds left`; s++; }; tick(); t = setInterval(tick, 1000); }, 'go');
      root.append(el('div', { className: 'lung' }, ball, word), row(b, left));
    },

    offers(root) {
      head(root, 'Compare two offers', 'All numbers are in lakh rupees a year, before tax. These two have the same CTC. Change them to match yours.');
      const F = [['fix', 'Fixed pay', 12, 15.5], ['vary', 'Variable pay, if paid in full', 4, 1], ['join', 'Joining bonus, once', 1.5, 0], ['ben', 'Employer PF, gratuity, insurance', 1.5, 2.5]], out = el('div'), box = {};
      const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-IN'), num = i => Math.max(0, +i.value || 0);
      const paid = el('input', { type: 'range', min: 0, max: 100, step: 10, value: 50, oninput: () => draw() }), plab = el('span');
      const side = (k, name) => el('div', {}, el('h4', { textContent: name }), ...F.map(([f, label, a, b]) => { const i = box[k + f] = el('input', { type: 'number', min: 0, step: .5, value: k ? b : a, inputMode: 'decimal', oninput: () => draw() }); return el('label', { className: 'f' }, label, i); }));
      const pair = el('div', { className: 'pair' }, side(0, 'Offer A'), side(1, 'Offer B'));
      const draw = () => { plab.textContent = `Variable pay that you really expect: ${paid.value}%`; paid.ariaLabel = plab.textContent;
        const c = [0, 1].map(k => { const [f, v, j, b] = F.map(([x]) => num(box[k + x])), r = v * paid.value / 100; return { ctc: f + v + j + b, month: f / 12 * 100, y1: f + r + j, y2: f + r }; }), R = [['CTC on paper', 'ctc', x => fmt(x)], ['Fixed pay each month, in thousands', 'month', x => fmt(Math.round(x))], ['Cash in year one', 'y1', fmt], ['Cash in year two', 'y2', fmt]];
        const w = c[0].y2 - c[1].y2;
        out.replaceChildren(el('div', { className: 'tbl' }, el('table', { className: 'stack' }, el('thead', {}, el('tr', {}, ...['', 'Offer A', 'Offer B'].map(t => el('th', { textContent: t, scope: 'col' })))), el('tbody', {}, ...R.map(([n, k, g]) => el('tr', {}, el('th', { scope: 'row', textContent: n }), ...c.map((x, i) => { const td = el('td', { textContent: g(x[k]) }); td.dataset.l = 'Offer ' + 'AB'[i]; return td; })))))),
          el('p', { className: 'msg', textContent: Math.abs(w) < .01 ? 'From year two, both pay the same cash.' : `From year two, offer ${w > 0 ? 'A' : 'B'} pays about ${fmt(Math.abs(w))} lakh more cash a year, before tax.` })); };
      root.append(pair, el('label', { className: 'f' }, plab, paid), out); draw();
    },

    log(root) {
      head(root, 'Interview notes', 'One line for each question that you want to answer better next time. Saved only in this browser.');
      const list = () => { try { return JSON.parse(T().log) || []; } catch { return []; } }, put = l => { T().log = JSON.stringify(l); save(); draw(); };
      const q = field('logq', 'They asked', '', false), a = field('loga', 'Next time I will say', '', true), round = pick('Round', ROUNDS.slice(1).map(r => [r[0], r[0]]), () => {}), ul = el('ul', { className: 'saved' }), msg = sub('');
      const draw = () => { const l = list(); ul.replaceChildren(...l.map((x, i) => { const b = btn('Remove', () => put(list().filter((_, k) => k !== i))); b.ariaLabel = 'Remove: ' + x.q; return el('li', {}, el('div', {}, el('b', { textContent: x.q }), el('p', { textContent: x.a }), el('p', { textContent: `${x.r}, ${x.d}` })), b); })); const by = {}; l.forEach(x => { by[x.r] = (by[x.r] || 0) + 1; }); const top = Object.entries(by).sort((x, y) => y[1] - x[1])[0]; msg.textContent = l.length > 2 && top[1] > 1 ? `Most of your notes are about this round: ${top[0]}. Practise that one first.` : ''; cp.hidden = !l.length; };
      const cp = copy(() => list().map(x => `${x.d} ${x.r}\n${x.q}\n${x.a}`).join('\n\n'), 'Copy all notes');
      root.append(row(round.node), q.node, a.node, row(btn('Add the note', () => { if (!q.box.value.trim()) { q.box.focus(); msg.textContent = 'Write the question first.'; return; } const l = list(); l.unshift({ r: round.s.value, q: q.box.value.trim(), a: a.box.value.trim(), d: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }); q.box.value = a.box.value = ''; delete T().logq; delete T().loga; put(l); say('Note added'); }, 'go'), cp), msg, ul); draw();
    },
  });

  $$('[data-can]').forEach(b => { b.checked = !!KIT.state.task[b.dataset.can]; b.onchange = () => { if (b.checked) KIT.state.task[b.dataset.can] = 1; else delete KIT.state.task[b.dataset.can]; save(); paint(); }; });
})();
