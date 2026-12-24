/* The interactive demos of the AI Field Guide. Plain JS, no build step. */
(() => {
const KEY = 'aifg';
let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
S.done ||= {}; S.weak ||= {}; S.days ||= {}; S.ask ||= {}; S.night ||= {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- small helpers ---------- */
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (/^aria[A-Z]/.test(k)) n.setAttribute('aria-' + k.slice(4).toLowerCase(), v);
    else if (k === 'style') n.style.cssText = v;
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(x => x != null));
  return n;
};
const btn = (text, fn, cls = '') => el('button', { type: 'button', textContent: text, className: cls, onclick: fn });
const row = (...k) => el('div', { className: 'lrow' }, ...k);
const p = (cls, ...k) => el('p', { className: cls }, ...k);
const live = el('div', { className: 'sr', ariaLive: 'polite' });
document.body.append(live);
let sayT;
const say = t => { clearTimeout(sayT); live.textContent = ''; sayT = setTimeout(() => { live.textContent = t; }, 60); };
const msgBox = () => el('div', { className: 'msg', hidden: true });
const msg = (box, text, good) => {
  box.className = 'msg' + (good === undefined ? '' : good ? ' good' : ' bad');
  box.textContent = text; box.hidden = false; say(text);
};
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const time = min => { const m = Math.max(1, Math.round(min)), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
async function copy(text, b) {
  const old = b.dataset.t ||= b.textContent;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Select the text and copy it'; }
  setTimeout(() => { b.textContent = old; }, 1800);
}
/* a slider with its value shown in words */
function slider(label, min, max, step, value, words, change) {
  const out = el('b', {}, words(value));
  const input = el('input', { type: 'range', min, max, step, value, ariaValuetext: words(value) });
  const show = () => { const v = +input.value; out.textContent = words(v); input.setAttribute('aria-valuetext', words(v)); };
  input.oninput = () => { show(); change(); };
  return { box: el('label', { className: 'fld' }, el('span', {}, label + ': ', out), input), get v() { return +input.value; }, set v(x) { input.value = x; show(); } };
}

/* ---------- goals and progress ---------- */
const total = {}, prog = {};
const tally = () => {
  const g = Object.values(total).flat(), n = g.filter(k => S.done[k]).length;
  document.getElementById('bar').style.width = n / g.length * 100 + '%';
  document.getElementById('ptext').textContent = `${n} of ${g.length} goals done`;
  for (const [id, v] of Object.entries(total)) {
    const d = v.filter(k => S.done[k]).length;
    prog[id].textContent = d === v.length ? '✓ Complete' : `${d} of ${v.length} done`;
    prog[id].className = 'lprog' + (d === v.length ? ' all' : '');
  }
};
function goals(id, list) {
  total[id] = list.map((_, i) => `${id}:${i}`);
  prog[id] = el('span', { className: 'lprog' });
  const items = list.map(([t, how], i) => el('li', { className: S.done[`${id}:${i}`] ? 'ok' : '' }, t, ' ', el('details', { className: 'how' }, el('summary', {}, 'Show me how'), ' ' + how)));
  return {
    ol: el('ol', { className: 'miss' }, items),
    win(i) {
      const k = `${id}:${i}`;
      if (S.done[k]) return;
      S.done[k] = 1; save(); items[i].className = 'ok'; tally();
      setTimeout(() => say(live.textContent + ' Goal done: ' + list[i][0]), 150);
    },
  };
}
const mount = (root, id, title, sub, m, ...body) => root.append(el('h3', {}, title, prog[id]), p('lsub', sub), ...body, p('goals', 'Try this'), m.ol);
const demos = {};

/* ---------- 1. how much faster? ---------- */
/* your time, as a share of doing it all by hand: what you keep + (explain and check) x tries */
const speed = (share, minutes, wrong) => { const keep = 1 - share / 100, cost = share / 100 * (minutes / 60) / (1 - wrong / 100); return { keep, cost, x: 1 / (keep + cost) }; };
demos.speed = root => {
  const m = goals('speed', [
    ['Hand over only half. Try to get past 2 times faster', 'Set the first slider to 50%, and the other two as low as they go.'],
    ['Reach 10 times faster', 'You need about 95% handed over, 3 minutes per hour, and almost nothing wrong. Or press “A practised agent user”.'],
    ['Reach 100 times faster', 'Press “Same change, 200 files”. Look at how little may be left for you.'],
  ]);
  const big = el('b'), words = el('span'), y = el('i', { className: 'y' }), k = el('i', { className: 'k' }), out = msgBox();
  const draw = () => {
    const r = speed(a.v, b.v, c.v), x = r.x >= 20 ? Math.round(r.x) : Math.round(r.x * 10) / 10;
    big.textContent = r.x < .95 ? `${x}×` : `${x}× faster`;
    words.textContent = `A 10-hour job takes ${time((r.keep + r.cost) * 600)} of your time.`;
    y.style.width = Math.min(100, r.keep * 100) + '%'; k.style.width = Math.min(100, r.cost * 100) + '%';
    const best = 1 / Math.max(r.keep, .0001);
    const t = r.x < .95 ? 'Slower than doing it yourself. Explaining, checking and fixing cost more than you saved.'
      : r.cost > r.keep ? 'Explaining and checking now take the most. Give it a check to run, so you look only once.'
      : `You still do ${Math.round(r.keep * 1000) / 10}% by hand. Even a perfect AI could make you only ${best >= 20 ? Math.round(best) : Math.round(best * 10) / 10} times faster.`;
    out.hidden = false; out.className = 'msg'; out.textContent = t;
    if (a.v === 50 && b.v <= 1 && c.v === 0) m.win(0);
    if (Math.round(r.x * 10) / 10 >= 10) m.win(1);
    if (r.x >= 100) m.win(2);
  };
  const a = slider('You hand over', 0, 99.5, .5, 30, v => `${v}% of the job`, draw);
  const b = slider('Explaining and checking', .25, 60, .25, 30, v => v < 1 ? `${v * 60} seconds for each hour handed over` : `${v} min for each hour handed over`, draw);
  const c = slider('Comes back wrong', 0, 70, 1, 30, v => `${v}% of the time`, draw);
  const set = (name, ...v) => btn(name, () => { [a.v, b.v, c.v] = v; draw(); say(big.textContent + '. ' + words.textContent); });
  mount(root, 'speed', 'Try it: how much faster are you really?', 'Three numbers decide it. Start with an example, then change one slider at a time.', m,
    row(set('Copying from a chat', 30, 30, 30), set('Agent, clear request', 60, 12, 20), set('Agent that checks itself', 80, 6, 10), set('A practised agent user', 95, 3, 5), set('Same change, 200 files', 99.5, .25, 5)),
    a.box, b.box, c.box, el('div', { className: 'out' }, big, words),
    el('div', { className: 'sbar', ariaHidden: 'true' }, y, k),
    el('div', { className: 'key' }, el('span', {}, 'You do it yourself'), el('span', { className: 'k' }, 'You explain and check'), el('span', { className: 'a' }, 'Saved')), out);
  draw();
};

/* ---------- a sorting game, used five times ---------- */
function sorter(id, title, sub, bins, cards, goalText) {
  demos[id] = root => {
    const m = goals(id, [[goalText, 'Read the card and press the button that fits. Wrong ones come back.']]);
    let left, cur, right, first;
    const card = el('div', { className: 'item' }), count = p('ptext'), out = msgBox();
    const buttons = el('div', { className: 'lrow bins' }), again = btn('Play again', start, 'go');
    function start() { left = shuffle(cards); right = first = 0; left.forEach(c => { c.miss = false; }); buttons.hidden = false; again.hidden = true; out.hidden = true; next(); }
    function next() {
      count.textContent = `${right} of ${cards.length} sorted`;
      if (left.length) { cur = left[0]; card.textContent = cur.t; return; }
      buttons.hidden = true; again.hidden = false;
      card.textContent = `All sorted. ${first} of ${cards.length} right the first time.`;
      m.win(0);
    }
    bins.forEach((name, i) => buttons.append(btn(name, () => {
      const c = left.shift(), ok = c.a === i;
      if (ok) { right++; if (!c.miss) first++; } else { c.miss = true; left.push(c); }
      msg(out, ok ? c.why : `Not quite. “${c.t}” ${c.hint}`, ok);
      next(); if (left.length) setTimeout(() => { if (left.length) say(live.textContent + ' Next: ' + left[0].t); }, 120);
    })));
    mount(root, id, title, sub, m, count, card, buttons, row(again), out);
    start();
  };
}
const c = (t, a, why, hint) => ({ t, a, why, hint });

sorter('where', 'Try it: where would you do this?', 'Eight jobs from a normal week.', ['Chat', 'Agent on my computer', 'Agent in the cloud', 'Schedule or script'], [
  c('Rewrite a difficult email', 0, 'A chat is enough. There are no files to change.', 'needs no files and no tools.'),
  c('Explain what a database index is', 0, 'Just a question, so just a chat.', 'is only a question.'),
  c('Change a page and look at each version with me', 1, 'You want to see and steer, so work next to it.', 'needs you to look at each version.'),
  c('Find a bug that only happens on my laptop', 1, 'Only your laptop has the problem, so the agent must be there.', 'can only be seen on your laptop.'),
  c('Write the missing tests while I’m on the train', 2, 'Clear job, no steering needed, laptop closed. Perfect for the cloud.', 'must go on while your laptop is closed.'),
  c('Try three different fixes at the same time', 2, 'Each cloud session has its own copy, so they can’t get in each other’s way.', 'needs several separate copies at once.'),
  c('Every Monday: list what changed last week', 3, 'It comes back every week, so put it on a schedule.', 'comes back every week.'),
  c('Add the same line to 200 files', 3, 'One small request, repeated by a script.', 'is one small job, many times.'),
], 'Sort all eight jobs');

/* ---------- build a request ---------- */
demos.ask = root => {
  const m = goals('ask', [['Fill in all four parts', 'Write something in each box, or press “Fill in an example”.'], ['Copy your request and use it on a real job', 'Press “Copy the request”.']]);
  const parts = [['goal', 'Goal', 'What should be true at the end?'], ['context', 'Context', 'Where should it look? What can’t it know?'], ['limits', 'Limits', 'What must stay as it is?'], ['done', 'Done when', 'How will we both see that it works?']];
  const samples = [
    ['Visitors can search the product list by name.', 'The list is in src/pages/Products.tsx. It gets everything at once from /api/products. There are about 300 products.', 'No new libraries. Keep the current design.', 'Typing “tea” shows only products with tea in the name, an unknown word shows “Nothing found”, and all tests pass. Show me a screenshot.'],
    ['A one-page summary of the attached report that my manager can read in two minutes.', 'She hasn’t followed the project. She decides on Friday if we get two more people.', 'Use only facts from the report. No jargon.', 'It starts with the decision she has to make, and each number has the page it came from.'],
    ['The monthly report runs in less than 10 seconds.', 'It takes about 2 minutes now. The query is in reports/monthly.sql. The orders table has 4 million rows.', 'The numbers must stay exactly the same. Don’t change tables without asking.', 'Run the old and the new version for the last three months, show both times, and show that the results are the same.'],
  ];
  let n = 0;
  const boxes = {}, out = el('div', { className: 'msg outbox' }), hint = p('sub');
  const text = () => parts.filter(([k]) => boxes[k].value.trim()).map(([k, name]) => `${name}: ${boxes[k].value.trim()}`).join('\n');
  const draw = () => {
    parts.forEach(([k]) => { S.ask[k] = boxes[k].value; }); save();
    const t = text(), miss = parts.filter(([k]) => boxes[k].value.trim().length < 5).map(x => x[1]);
    out.textContent = t || 'Your request appears here.'; send.disabled = !t;
    hint.textContent = !t ? '' : miss.length ? `Still empty: ${miss.join(', ')}. For a small job that can be fine.` : 'All four parts are there.';
    if (!miss.length) m.win(0);
  };
  const send = btn('Copy the request', () => { copy(text(), send); m.win(1); }, 'go');
  const fields = parts.map(([k, name, ask]) => el('label', { className: 'fld', style: 'max-width:none;margin:10px 0' }, el('span', {}, el('b', {}, name), ' · ' + ask), boxes[k] = el('textarea', { rows: 2, value: S.ask[k] || '', oninput: draw })));
  mount(root, 'ask', 'Try it: build your own request', 'Think of a job you have today. What you type stays in this browser.', m, ...fields, out, hint,
    row(send, btn('Fill in an example', () => { samples[n++ % 3].forEach((v, i) => { boxes[parts[i][0]].value = v; }); draw(); }), btn('Empty the boxes', () => { parts.forEach(([k]) => { boxes[k].value = ''; }); draw(); })));
  draw();
};
sorter('missing', 'Try it: what is missing?', 'Each request will go wrong. Find the biggest gap.', ['Goal', 'Context', 'Limits', 'Done when'], [
  c('“Do something about the settings page. It’s in src/settings. No new libraries. Tests must pass.”', 0, 'Right. Do what? Faster, prettier, simpler? It can only guess.', 'names the place, the limits and the check. But what should change?'),
  c('“Here is our sales data, in euros, one row per order. Don’t change the file. Send me one page.”', 0, 'Right. One page about what? Say which question it should answer.', 'explains the data and the size. But which question should it answer?'),
  c('“Fix the error customers told us about. Don’t change the database. Add a test for it.”', 1, 'Right. Which error? It wasn’t in the meeting. Paste the message.', 'has a goal, a limit and a check. But the AI has never seen this error.'),
  c('“Write a reply to this customer. Friendly, at most five lines, no refund. It should answer all her questions.”', 1, 'Right. Her message isn’t there. Paste it.', 'is clear about the style and the size. But where is her message?'),
  c('“Make the start page faster. It’s in pages/index. Loading must take less than a second.”', 2, 'Right. It could remove your pictures or your analytics. Say what must stay.', 'has a goal, a place and a number. But what is it allowed to throw out?'),
  c('“Shorten my CV to one page. It’s attached. Done when it fits on one page.”', 2, 'Right. Say what must stay, or your best project may be gone.', 'says how short. But what may not be cut?'),
  c('“Speed up the report in reports/monthly.sql. Don’t change any tables.”', 3, 'Right. How fast is fast enough? And are the numbers still the same?', 'has a goal, a place and a limit. But when is it good enough?'),
  c('“Move our dates to the new format. The helper is in utils/date. Don’t touch the invoices.”', 3, 'Right. Give it a test or a search that must find nothing old.', 'has a goal, a place and a limit. But how do you know nothing was forgotten?'),
], 'Find the gap in all eight requests');

/* ---------- who finds the mistake? ---------- */
demos.catch = root => {
  const m = goals('catch', [['Let it work with no checks at all', 'Leave every box empty and press “Let it work”.'], ['Get down to one mistake for you', 'Tick all four boxes and press “Let it work”.'], ['Find out why the last one is left', 'Open “Why is one left?” after ticking all four.']]);
  const checks = ['Run the tests', 'Check types and build', 'Open the page and look at it', 'A second agent compares it with the request'];
  const bugs = [['The total is wrong when the cart is empty', 0], ['A function gets text where it needs a number', 1], ['On a phone, the button is off the screen', 2], ['The request said “also by email”. It’s missing', 3], ['You asked for the wrong feature', 4]];
  const on = checks.map(() => el('input', { type: 'checkbox' })), list = el('ul', { className: 'steps7' }), out = msgBox();
  const why = el('details', { className: 'how', hidden: true, ontoggle: () => { if (why.open) m.win(2); } }, el('summary', {}, 'Why is one left?'), ' No check can tell you that the idea was wrong. That is why you plan first, and why you look at the result yourself. This part of the job stays yours.');
  const go = btn('Let it work', () => {
    let you = 0;
    list.replaceChildren(...bugs.map(([t, k]) => { const ok = on[k]?.checked; if (!ok) you++; return el('li', { className: ok ? 'ok' : 'stop' }, `${t}: `, el('b', {}, ok ? 'it found and fixed this itself' : 'you find it later')); }));
    msg(out, `${5 - you} fixed by the AI, ${you} left for you. If each costs you 20 minutes to find, explain and check again, that is ${time(you * 20)} of your time.`, you < 2);
    if (you === 5) m.win(0);
    if (you === 1) { m.win(1); why.hidden = false; }
  }, 'go');
  mount(root, 'catch', 'Try it: who finds the mistake?', 'The AI builds a checkout page and makes five mistakes. Choose which checks it may run before it says “done”.', m,
    el('div', {}, checks.map((t, i) => el('label', { className: 'opt', style: 'display:flex' }, on[i], t))), row(go), list, out, why);
};

sorter('rules', 'Try it: where does this belong?', 'Nine things you might want your AI to know.', ['Just this request', 'Instruction file', 'Skill', 'Hook or deny rule', 'Connection'], [
  c('Make this one title a bit larger', 0, 'Only for now, so only in the request.', 'is only about this one title.'),
  c('Use the photo I’m sending you as the background', 0, 'Only this job needs it.', 'is only for this one job.'),
  c('The command to run a single test', 1, 'Needed for almost every job. This is the most useful line in the file.', 'is needed in almost every job.'),
  c('src/legacy looks unused, but it’s live', 1, 'A trap that nobody can see in the code. Write it down.', 'is a trap that matters for every job here.'),
  c('The nine steps to publish a new version', 2, 'Long, and only needed on release day. A skill is read only then.', 'is long and only needed on release day.'),
  c('How we write our monthly customer letter', 2, 'One kind of job with its own steps and examples: a skill.', 'is one kind of job with its own steps.'),
  c('Never open the file with our passwords', 3, '“Never” needs a lock, not a request.', 'must never happen, so a sentence isn’t enough.'),
  c('Format each file after it was changed', 3, 'It must happen each time, so let a hook do it. Nobody can forget.', 'must happen every single time, without thinking.'),
  c('Read the tickets in our project tool', 4, 'The information lives in another app, so connect it.', 'is about information that lives in another app.'),
], 'Sort all nine');

/* ---------- the desk ---------- */
/* Prices per million tokens for Opus 5.6 through the API: 4 new, 5 saved for five minutes, 0.20 read again, 20 written. */
const PRICE = { read: .2, save: 5, write: 20 }, START = 8000, JOB = 60000, TURNS = 20;
const turnCost = (kept, fresh, out) => (kept * PRICE.read + fresh * PRICE.save + out * PRICE.write) / 1e6;
demos.desk = root => {
  const m = goals('desk', [
    ['Do three jobs in one chat. How much of the desk is still useful?', 'Press “Do a new job” three times.'],
    ['Do three jobs with a clear desk each time, and compare', 'Press “Start over”. Then “Do a new job”, “/clear”, and so on, three times.'],
    ['Take a long break with a full desk', 'Do a job or two, then press “Take a long break” and look at the next message.'],
  ]);
  let old, now, sum, jobs, cold, clean;
  const s = el('i', { className: 's' }), o = el('i', { className: 'o' }), n = el('i', { className: 'n' }), out = msgBox();
  const st = ['On the desk', 'Useful for this job', 'Next message costs', 'Spent so far'].map(t => { const b = el('b'); return { b, box: el('div', {}, b, t) }; });
  const money = x => x < .095 ? `${(x * 100).toFixed(1)} cents` : `$${x.toFixed(2)}`;
  const size = () => START + old + now;
  const next = () => cold ? turnCost(0, size() + 200, 800) : turnCost(size(), 200, 800);
  const draw = () => {
    const W = 260000, t = size();
    s.style.width = START / W * 100 + '%'; o.style.width = old / W * 100 + '%'; n.style.width = now / W * 100 + '%';
    st[0].b.textContent = Math.round(t / 1000) + 'k tokens';
    st[1].b.textContent = now ? Math.round((START + now) / t * 100) + '%' : old ? 'Almost nothing' : 'Empty and ready';
    st[2].b.textContent = money(next()); st[3].b.textContent = `$${sum.toFixed(2)}`;
  };
  const reset = () => { old = now = sum = jobs = 0; cold = false; clean = true; };
  const job = btn('Do a new job', () => {
    if (size() + JOB > 260000) { msg(out, 'The desk is full. Now the tool shortens the chat by itself and you don’t choose what stays. Press /clear or /compact.', false); return; }
    if (now) { old += now; now = 0; clean = false; }
    for (let i = 0; i < TURNS; i++) { const add = JOB / TURNS; sum += cold ? turnCost(0, size() + add, 800) : turnCost(size(), add, 800); cold = false; now += add; }
    jobs++;
    draw();
    msg(out, jobs >= 3 && clean ? `Three jobs for $${sum.toFixed(2)}, and the AI only saw what it needed.` : old ? `Job ${jobs} is done. The old papers were read again with each of its ${TURNS} messages.` : `Job ${jobs} is done: ${TURNS} messages, about ${JOB / 1000}k tokens of files and answers.`, old ? false : true);
    if (jobs >= 3 && old >= 2 * JOB) m.win(0);
    if (jobs >= 3 && clean) m.win(1);
  }, 'go');
  const clear = btn('/clear', () => { old = now = 0; cold = false; draw(); msg(out, 'The desk is empty. Only the start-up papers are left, such as your instruction file.', true); });
  const compact = btn('/compact', () => {
    if (!old && !now) { msg(out, 'There is nothing to shorten yet.'); return; }
    sum += cold ? turnCost(0, size(), 2000) : turnCost(size(), 0, 2000);
    old = 0; now = 3000; cold = false; draw();
    msg(out, 'The pile is now a short note. You can go on with the same job.', true);
  });
  const rest = btn('Take a long break', () => {
    if (!old && !now) { msg(out, 'With an empty desk, a break costs nothing. Do a job first.'); return; }
    const before = next(); cold = true; draw();
    msg(out, `The saved copy has expired. The next message costs ${money(next())} instead of ${money(before)}, because the whole desk is read again at full price.`, false); m.win(2);
  });
  mount(root, 'desk', 'Try it: fill the desk', 'A job is 20 messages here. The cost uses Anthropic’s prices for Opus 5.6 through the API. On a subscription you see the same effect in your limit.', m,
    el('div', { className: 'deskbox', role: 'img', ariaLabel: 'The desk: start-up papers, papers from old jobs and papers for this job' }, s, o, n),
    el('div', { className: 'key', style: 'margin-top:8px' }, el('span', { className: 's' }, 'Start-up'), el('span', { className: 'k' }, 'Old jobs'), el('span', { className: 'a' }, 'This job')),
    el('div', { className: 'stats' }, st.map(x => x.box)),
    row(job, clear, compact, rest, btn('Start over', () => { reset(); out.hidden = true; draw(); })), out);
  reset(); draw();
};

sorter('effort', 'Try it: more, less or normal?', 'How hard should it think about this job?', ['Less', 'Normal', 'More'], [
  c('Give me ten ideas for a name', 0, 'You choose anyway. Quick and many beats slow and perfect.', 'is quick back and forth, and you pick the best.'),
  c('Rename a function in four files', 0, 'Simple and easy to check.', 'is simple and easy to check.'),
  c('Add a filter to a list, like the one on the next page', 1, 'A clear, normal job. The default is made for this.', 'is a clear, everyday job.'),
  c('Write tests for this file', 1, 'Everyday work.', 'is everyday work.'),
  c('A test that fails once in twenty runs', 2, 'The cause is hidden. More thinking pays off.', 'has a hidden cause that is easy to miss.'),
  c('Change how we store prices, and find everything that reads them', 2, 'One forgotten place breaks things. Let it look twice.', 'goes wrong if one single place is forgotten.'),
], 'Sort all six jobs');

sorter('steer', 'Try it: what do you do now?', 'You are watching it work.', ['Stop it (Esc)', 'Clear and ask again', 'Go back (/rewind)', 'Let it work'], [
  c('It starts to change a file you never mentioned, and you see it’s the wrong one', 0, 'Stop at once. What it did so far stays, and you can point it the right way.', 'is happening right now, and it’s wrong.'),
  c('It begins to install a big library you don’t want', 0, 'Stop it, say “no new libraries”, and let it go on.', 'should not finish.'),
  c('You corrected the same thing twice. It’s still wrong', 1, 'A third try only adds to the pile. Start clean, with what you learned.', 'means the chat is full of failed tries.'),
  c('The bug is fixed. Now you want to write a newsletter', 1, 'A new job deserves an empty desk.', 'has nothing to do with the old chat.'),
  c('Its last idea made everything worse. Before that, all was fine', 2, 'Go back to the moment before. Files and chat return together.', 'was fine one step ago.'),
  c('It reads several files and hasn’t changed anything for a minute', 3, 'Looking first is good. Give it time.', 'is just the “look” part of the circle.'),
  c('A test fails, and it’s reading the error', 3, 'That is the check doing its job. Don’t interrupt.', 'is exactly what a check is for.'),
], 'Choose well in all seven moments');

/* ---------- lanes ---------- */
/* One person, several agents. You check finished work first, then start the next job. */
function plan(jobs, lanes, brief, work, check) {
  const list = [], open = [];
  let t = 0, started = 0, done = 0, busy = 0;
  while (done < jobs) {
    const ready = open.filter(j => j.ready <= t).sort((a, b) => a.ready - b.ready)[0];
    if (ready) { ready.check = t; t += check; ready.end = t; busy += check; open.splice(open.indexOf(ready), 1); done++; }
    else if (started < jobs && open.length < lanes) {
      const used = new Set(open.map(j => j.lane)); let lane = 0; while (used.has(lane)) lane++;
      const j = { lane, start: t, go: t + brief, ready: t + brief + work }; t += brief; busy += brief; list.push(j); open.push(j); started++;
    } else t = Math.min(...open.map(j => j.ready));
  }
  return { list, total: t, wait: t - busy };
}
demos.lanes = root => {
  const m = goals('lanes', [
    ['Do six jobs one at a time. How long do you sit and wait?', 'Set “Agents at once” to 1.'],
    ['Find the point where one more agent doesn’t help', 'Add agents one by one until the finish time stays the same.'],
    ['Then make checking shorter, and see it help again', 'With 4 or more agents, set checking to 5 minutes or less.'],
  ]);
  const chart = el('div', { className: 'gantt', role: 'img' }), big = el('b'), words = el('span'), out = msgBox(), J = 6, B = 5, W = 40;
  const draw = () => {
    const r = plan(J, a.v, B, W, k.v), max = plan(J, 1, B, W, k.v).total, same = a.v > 1 && plan(J, a.v - 1, B, W, k.v).total <= r.total;
    chart.replaceChildren(...Array.from({ length: a.v }, (_, lane) => el('div', {}, r.list.filter(j => j.lane === lane).flatMap(j => [['y', j.start, j.go], ['a', j.go, j.ready], ['w', j.ready, j.check], ['y', j.check, j.end]].filter(x => x[2] > x[1]).map(([cls, from, to]) => el('i', { className: cls, style: `left:${from / max * 100}%;width:${(to - from) / max * 100}%` }))))));
    chart.setAttribute('aria-label', `${a.v} agents, six jobs, finished after ${time(r.total)}`);
    big.textContent = time(r.total); words.textContent = `for six jobs. You wait ${r.wait ? time(r.wait) : 'never'}.`;
    out.hidden = false; out.className = 'msg';
    out.textContent = a.v === 1 ? 'You explain, then you wait 40 minutes, six times.' : same ? 'This agent didn’t help. You are the narrow part now: finished work waits until you have time (striped).' : `${Math.round(max / r.total * 10) / 10} times faster than one at a time.`;
    if (a.v === 1) { if (touched) m.win(0); } else if (same) m.win(1);
    if (a.v >= 4 && k.v <= 5) m.win(2);
  };
  let touched = false;
  const change = () => { touched = true; draw(); };
  const a = slider('Agents at once', 1, 6, 1, 2, v => String(v), change), k = slider('You check each job for', 2, 40, 1, 15, v => `${v} min`, change);
  mount(root, 'lanes', 'Try it: how many agents can you handle?', 'Six jobs. Each takes you 5 minutes to explain and the AI 40 minutes to do.', m, a.box, k.box, el('div', { className: 'out' }, big, words), chart,
    el('div', { className: 'key' }, el('span', {}, 'You explain or check'), el('span', { className: 'a' }, 'The AI works'), el('span', { className: 'w' }, 'Finished, waiting for you')), out);
  draw();
};

/* ---------- overnight ---------- */
const quote = s => "'" + s.replace(/'/g, "'\\''") + "'";
function command(tool, f) {
  const text = [f.job.trim(), `Done when: ${f.done.trim()}`, `Check it yourself with: ${f.check.trim()}. If it fails, fix it and run it again.`, `Only change files in ${f.where.trim()}. Do not push.`, 'At the end, write what you did, the last check output and anything still open.'].join('\n');
  return tool === 'claude'
    ? `claude -p ${quote(text)} \\\n  --worktree night --permission-mode auto \\\n  --max-turns ${f.turns} --max-budget-usd ${f.money} > report.md`
    : `timeout ${f.hours}h codex exec --worktree --sandbox workspace-write \\\n  -o report.md ${quote(text)}`;
}
demos.night = root => {
  const m = goals('night', [['Answer all five questions', 'Fill in every box, or press “Fill in an example”.'], ['Look at the command for both tools', 'Press “Claude Code”, then “Codex”.']]);
  const seen = new Set(), F = {}, sample = { job: 'Update all small dependencies, one at a time.', done: 'every small update is in, and nothing that worked before is broken', check: 'npm test && npm run build', where: 'package.json, package-lock.json and src/' };
  const q = [['job', 'The job', ''], ['done', '1. What does done look like?', ''], ['check', '2. How does it check itself?', 'A command that passes or fails'], ['where', '3. What may it touch?', 'A folder or some files']];
  let tool = 'claude';
  const pre = el('pre', { tabIndex: 0 }), five = el('ul', { className: 'five' }), note = p('sub');
  const cap = slider('4. What stops it', 1, 8, 1, 2, v => `about ${v} hour${v > 1 ? 's' : ''}, or ${v * 5} dollars`, () => draw());
  const values = () => ({ ...Object.fromEntries(q.map(([k]) => [k, F[k].value])), hours: cap.v, turns: cap.v * 60, money: cap.v * 5 });
  const draw = () => {
    q.forEach(([k]) => { S.night[k] = F[k].value; }); save();
    const v = values(), has = k => v[k].trim().length > 2, all = q.every(([k]) => has(k));
    five.replaceChildren(...[['It knows what done looks like', has('done')], ['It can check itself', has('check')], ['It knows what it may touch, in its own copy', has('where')], ['Something stops it', true], ['You read report.md and decide what is merged', true]].map(([t, ok]) => el('li', { className: ok ? 'ok' : '' }, t)));
    pre.textContent = all ? command(tool, v) : 'Fill in the boxes and the command appears here.';
    take.disabled = !all;
    note.textContent = tool === 'claude' ? 'Claude stops at the number of steps or the amount of money, whichever comes first. Start it in your project folder.' : 'Codex has no limit for steps here, so the timeout command stops it. On a Mac, install it with “brew install coreutils”.';
    if (all) { m.win(0); seen.add(tool); if (seen.size > 1) m.win(1); }
  };
  const tools = ['claude', 'codex'].map(t => btn(t === 'claude' ? 'Claude Code' : 'Codex', () => { tool = t; mark(); draw(); }));
  const mark = () => tools.forEach((b, i) => b.setAttribute('aria-pressed', tool === ['claude', 'codex'][i]));
  const take = btn('Copy the command', () => copy(pre.textContent, take), 'go');
  const fields = q.map(([k, name, ph]) => el('label', { className: 'fld', style: 'max-width:none;margin:10px 0' }, el('span', {}, name), F[k] = el('input', { type: 'text', value: S.night[k] || '', placeholder: ph, oninput: draw })));
  mount(root, 'night', 'Try it: prepare an overnight job', 'Five questions, and you get the command. Read it before you run it.', m, ...fields, cap.box, five, row(...tools), pre, note, row(take, btn('Fill in an example', () => { for (const k in sample) F[k].value = sample[k]; draw(); })));
  mark(); draw();
};

sorter('trust', 'Try it: allow, ask or block?', 'Decide once, and stop pressing “yes” all day.', ['Always allow', 'Ask me first', 'Always block'], [
  c('Read the files of this project', 0, 'It changes nothing, and it needs this all the time.', 'changes nothing.'),
  c('Run the tests', 0, 'You want this to happen as often as possible.', 'should happen as often as possible.'),
  c('Change files in its own worktree', 0, 'A separate copy, and git can undo it.', 'happens in a separate copy that git can undo.'),
  c('Send a finished branch to GitHub', 1, 'Now others can see it. A quick look is worth it.', 'makes the work visible to others.'),
  c('Send an email to a customer', 1, 'You can’t take back an email. Read it first.', 'can’t be undone, but sometimes you do want it.'),
  c('Change the live database', 1, 'Sometimes needed, never without you.', 'is sometimes needed, but never without you.'),
  c('Open the file with your passwords', 2, 'It never needs them. Block it.', 'is never needed for its work.'),
  c('Force-push over the main branch', 2, 'It can wipe out other people’s work. Block it, and protect the branch.', 'can wipe out other people’s work.'),
], 'Sort all eight');

/* ---------- ten days ---------- */
demos.days = root => {
  const days = [['Measure', 'Write down how long three normal jobs take you today.'], ['Ask with four parts', 'Goal, context, limits, done when. Use it for one real job.'], ['Give it a check', 'Let it run something that says pass or fail.'], ['Write the file', 'Use /init, then cut it to what it can’t find out alone.'], ['Clear the desk', 'Use /clear between all jobs today. Watch if answers get better.'], ['Plan one bigger job', 'Use /plan, or let it interview you. Change at least one thing in the plan.'], ['Lock one door', 'Block your .env file and allow the tests.'], ['Two at once', 'Two worktrees, two jobs that don’t touch each other.'], ['Make one skill', 'Take a job you repeat, do it together, and save it.'], ['Automate one job', 'A small one that already works by hand. Read its first three results. Then measure again.']];
  const m = goals('days', days.map(([t, d]) => [t, d])), count = p('ptext');
  /* here the ten cards are the goals, so no second list */
  const draw = () => { const n = days.filter((_, i) => S.days[i]).length; count.textContent = n === 10 ? 'All ten done. Well done!' : `${n} of 10 days done`; };
  root.append(el('h3', {}, 'Your ten days', prog.days), p('lsub', 'Tick a day when you’ve done it on real work. This browser remembers.'), count, el('ol', { className: 'days' }, days.map(([t, d], i) => el('li', {}, el('label', {}, el('input', { type: 'checkbox', checked: !!S.days[i], onchange: e => { if (e.target.checked) { S.days[i] = 1; m.win(i); } else { delete S.days[i]; delete S.done['days:' + i]; tally(); } save(); draw(); } }), el('span', {}, el('b', {}, `Day ${i + 1}: ${t}`), d))))));
  draw();
};

/* ---------- quiz ---------- */
demos.mock = root => {
  const m = goals('mock', [['Answer ten questions out loud', 'Say your answer, press “Show the answer”, then be honest.']]);
  const all = [...document.querySelectorAll('details.qa')].map(d => ({ q: d.querySelector('.qt').textContent, a: d.querySelector('div').textContent }));
  let cur, seen = [], n = 0;
  const q = el('div', { className: 'big' }), a = el('div', { className: 'msg', hidden: true }), num = p('ptext'), weak = el('ul');
  const reveal = btn('Show the answer', () => { a.hidden = false; reveal.hidden = true; rate.hidden = false; say(a.textContent); }, 'go');
  const next = () => {
    let left = all.filter(x => !seen.includes(x.q));
    if (!left.length) { seen = []; left = all; }
    const w = left.filter(x => S.weak[x.q]), from = w.length && Math.random() < .4 ? w : left;
    cur = from[Math.floor(Math.random() * from.length)]; seen.push(cur.q);
    q.textContent = cur.q; a.textContent = cur.a; a.hidden = true; reveal.hidden = false; rate.hidden = true; num.textContent = `${n} answered`;
  };
  const list = () => { const w = all.filter(x => S.weak[x.q]); weak.replaceChildren(...w.map(x => el('li', {}, x.q))); wbox.hidden = !w.length; };
  const score = ok => { if (ok) delete S.weak[cur.q]; else S.weak[cur.q] = 1; save(); if (++n >= 10) m.win(0); list(); next(); say(cur.q); };
  const rate = row(btn('I knew it', () => score(true), 'go'), btn('Ask me again later', () => score(false)));
  const wbox = el('details', { className: 'how' }, el('summary', {}, 'Questions to repeat'), weak);
  next(); list();
  mount(root, 'mock', 'Quiz: no looking', 'Random questions from this page. The ones you missed come back more often.', m, num, q, a, row(reveal), rate, wbox);
};

document.querySelectorAll('[data-demo]').forEach(root => demos[root.dataset.demo](root));
tally();

/* ---------- the page ---------- */
const reset = document.getElementById('reset');
let armed;
reset.onclick = () => {
  if (!armed) { reset.textContent = 'Press again to clear'; armed = setTimeout(() => { armed = 0; reset.textContent = 'Clear my progress'; }, 4000); return; }
  S = { tool: S.tool }; save(); location.reload();
};
const hot = document.getElementById('hot');
hot.onclick = () => { const on = document.documentElement.classList.toggle('hotonly'); hot.setAttribute('aria-pressed', on); };

/* show examples for one tool or both */
const names = { both: 'Both', claude: 'Claude Code', codex: 'Codex' }, bar = document.getElementById('tools');
const choose = t => { S.tool = t; document.documentElement.classList.toggle('only-claude', t === 'claude'); document.documentElement.classList.toggle('only-codex', t === 'codex'); [...bar.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(names)[i] === t)); };
for (const [k, v] of Object.entries(names)) bar.append(btn(v, () => { choose(k); save(); }));
choose(names[S.tool] ? S.tool : 'both');

/* find a command */
const find = document.getElementById('find'), rows = [...document.querySelectorAll('.cmd tbody tr')];
find.oninput = () => { const w = find.value.trim().toLowerCase().split(/\s+/); let n = 0; rows.forEach(r => { r.hidden = !w.every(x => r.textContent.toLowerCase().includes(x)); n += !r.hidden; }); document.getElementById('none').hidden = n > 0; };

/* videos: an optional voice reads the words on screen */
document.querySelectorAll('.vid').forEach(box => {
  const v = box.querySelector('video'), cues = [...box.querySelectorAll('ol li')];
  if (!('speechSynthesis' in window) || !cues.length) return;
  const at = JSON.parse(box.dataset.cues); let on = false, last = -1;
  const stop = () => speechSynthesis.cancel();
  const b = btn('Read the words aloud', () => { on = !on; b.setAttribute('aria-pressed', on); if (on) { last = -1; if (v.paused) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); } } else stop(); });
  b.setAttribute('aria-pressed', false);
  v.addEventListener('timeupdate', () => { if (!on || v.paused) return; let i = -1; at.forEach((t, k) => { if (v.currentTime >= t) i = k; }); if (i === last) return; last = i; stop(); const u = new SpeechSynthesisUtterance(cues[i].textContent); u.lang = 'en'; u.rate = 1.05; speechSynthesis.speak(u); });
  v.addEventListener('pause', () => { if (!v.ended) { stop(); last = -1; } });
  v.addEventListener('seeking', () => { stop(); last = -1; });
  v.addEventListener('play', () => document.querySelectorAll('video').forEach(o => { if (o !== v) o.pause(); }));
  box.querySelector('video').after(row(b));
});

const nav = document.querySelector('.toc'), links = [...nav.querySelectorAll('a')], spots = links.map(a => document.querySelector(a.hash));
let cur = -2;
const mark = () => {
  let k = -1;
  spots.forEach((s, i) => { if (s.getBoundingClientRect().top < 140) k = i; });
  if (k === cur) return;
  cur = k;
  links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (k >= 0) { nav.scrollLeft = links[k].offsetLeft - nav.clientWidth / 2 + links[k].offsetWidth / 2; if (nav.scrollHeight > nav.clientHeight) nav.scrollTop = links[k].offsetTop - nav.clientHeight / 2; }
};
addEventListener('scroll', mark, { passive: true }); mark();
document.querySelectorAll('.code').forEach(box => {
  const pre = box.querySelector('pre'), b = btn('Copy', () => copy(pre.textContent, b), 'copy');
  b.setAttribute('aria-label', 'Copy: ' + box.querySelector('.lbl').textContent); box.append(b);
});
addEventListener('beforeprint', () => document.querySelectorAll('details.qa, details.recipe').forEach(d => { d.open = true; }));
window.AIFG = { speed, plan, command, turnCost, total };
})();
