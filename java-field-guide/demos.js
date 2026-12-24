/* Live demos for the Java Field Guide. Plain JavaScript that imitates what the JVM does; no build step. */
(() => {
const KEY = 'javafg-demos';
let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- small helpers ---------- */
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.flat().filter(x => x != null && x !== false));
  return n;
};
const btn = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const row = (...k) => el('div', { className: 'lrow' }, ...k);
const head = (title, sub) => [el('h4', { textContent: title }), el('p', { className: 'lsub', textContent: sub })];
const pick = (label, options, onchange) => {
  const s = el('select', { onchange: () => onchange?.(), ariaLabel: label }, options.map(([v, t]) => el('option', { value: v, textContent: t })));
  return s;
};
const field = (label, input) => el('label', { className: 'opt' }, label, input);
const check = (label, onchange) => { const c = el('input', { type: 'checkbox', onchange }); const l = el('label', { className: 'opt' }, c, label); l.box = c; return l; };
const msg = () => el('div', { className: 'msg', role: 'status' });
const pane = (title, ...k) => el('div', { className: 'pane' }, el('b', { textContent: title }), ...k);
const code = lines => { const box = el('div', { className: 'lines', tabIndex: 0 }, lines.map(t => el('code', { textContent: t || ' ' }))); box.at = i => [...box.children].forEach((c, k) => c.classList.toggle('cur', k === i)); return box; };
/* Java's String.hashCode */
const hashOf = s => { let h = 0; for (let i = 0; i < s.length; i++) h = Math.imul(31, h) + s.charCodeAt(i) | 0; return h; };
const demos = {};

/* A story told in steps: a code line, what memory looks like, and one sentence. */
function story(root, title, sub, lines, frames, draw) {
  let i = 0;
  const src = code(lines), view = el('div'), note = el('p', { className: 'note-line', role: 'status' }), at = el('span', { className: 'ptext' });
  const back = btn('Back', () => go(i - 1)), next = btn('Next step', () => go(i === frames.length - 1 ? 0 : i + 1), 'go');
  const go = k => {
    i = k;
    const f = frames[i];
    src.at(f.line); view.replaceChildren(draw(f)); note.textContent = f.say;
    at.textContent = `${i + 1} / ${frames.length}`; back.disabled = !i; next.textContent = i === frames.length - 1 ? 'Start again' : 'Next step';
  };
  root.append(...head(title, sub), src, view, note, row(back, next, at));
  go(0);
}
const cell = (name, value, cls = '') => el('div', { className: 'cell ' + cls }, el('span', { textContent: name }), el('i', { textContent: value }));

/* ---------- 1. stack and heap ---------- */
demos.memory = root => story(root, 'See it: stack and heap', 'Press Next and follow the arrows. A value like @1 means “the object at address 1”.', [
  'int tea = 2;', 'Cup a = new Cup(5);', 'Cup b = a;', 'b.sugar = 9;', 'change(tea, a);', '  // inside: n = 100;', '  // inside: c.sugar = 0;', '  // inside: c = new Cup(7);', '// back in main', 'a = null;  b = null;'], [
  { line: 0, main: [['tea', '2', 'new']], heap: [], say: 'tea is a primitive. The number itself is in the box.' },
  { line: 1, main: [['tea', '2'], ['a', '→ @1', 'new']], heap: [['@1 Cup', 'sugar = 5', 'new']], say: 'The Cup is built on the heap. The box a holds only its address.' },
  { line: 2, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1', 'new']], heap: [['@1 Cup', 'sugar = 5']], say: 'The address is copied, not the Cup. Now two notes lead to one Cup.' },
  { line: 3, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], heap: [['@1 Cup', 'sugar = 9', 'new']], say: 'We change the Cup through b. a sees it too, because it is the same Cup.' },
  { line: 4, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], call: [['n', '2', 'new'], ['c', '→ @1', 'new']], heap: [['@1 Cup', 'sugar = 9']], say: 'A call gets its own frame. Both boxes are copied into it: the number, and the address.' },
  { line: 5, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], call: [['n', '100', 'new'], ['c', '→ @1']], heap: [['@1 Cup', 'sugar = 9']], say: 'n is the method’s own copy. tea in main is still 2.' },
  { line: 6, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], call: [['n', '100'], ['c', '→ @1']], heap: [['@1 Cup', 'sugar = 0', 'new']], say: 'c leads to the same Cup, so main will see this change.' },
  { line: 7, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], call: [['n', '100'], ['c', '→ @2', 'new']], heap: [['@1 Cup', 'sugar = 0'], ['@2 Cup', 'sugar = 7', 'new']], say: 'Only the method’s note changes. a in main still says @1. This is why Java is pass by value.' },
  { line: 8, main: [['tea', '2'], ['a', '→ @1'], ['b', '→ @1']], heap: [['@1 Cup', 'sugar = 0'], ['@2 Cup', 'sugar = 7', 'dead']], say: 'The method’s frame is gone. Nobody can reach @2, so the garbage collector may take it.' },
  { line: 9, main: [['tea', '2'], ['a', 'null', 'new'], ['b', 'null', 'new']], heap: [['@1 Cup', 'sugar = 0', 'dead'], ['@2 Cup', 'sugar = 7', 'dead']], say: 'Now nobody can reach @1 either. It took both notes: one would have kept it alive.' },
], f => el('div', { className: 'cols' },
  pane('Stack: method calls', el('div', { className: 'frame' }, el('small', { textContent: 'main' }), f.main.map(c => cell(...c))), f.call && el('div', { className: 'frame' }, el('small', { textContent: 'change' }), f.call.map(c => cell(...c)))),
  pane('Heap: objects', f.heap.length ? f.heap.map(c => cell(...c)) : 'empty')));

/* ---------- 2. string pool ---------- */
demos.pool = root => {
  const ways = [['"java"', 1], ['"ja" + "va"', 1], ['new String("java")', 0], ['part + "va"', 0], ['new String("java").intern()', 1]];
  const why = { 0: 'A literal comes from the pool.', 1: 'The compiler joins two literals into one literal, so it comes from the pool.', 2: 'new always makes a separate object.', 3: 'part is a variable, so the text is joined while running and gives a new object.', 4: 'intern() gives back the copy from the pool.' };
  const opts = ways.map((w, i) => [i, w[0]]), a = pick('First string', opts, draw), b = pick('Second string', opts, draw), view = el('div', { className: 'lrow' }), out = msg();
  b.value = 2;
  function draw() {
    const i = +a.value, j = +b.value, same = ways[i][1] && ways[j][1];
    const box = (names, pool) => el('div', { className: 'obj' + (pool ? ' shared' : '') }, '"java"', el('small', { textContent: names + (pool ? ' · in the pool' : ' · its own object') }));
    view.replaceChildren(...(same ? [box('a and b', 1)] : [box('a', ways[i][1]), box('b', ways[j][1])]));
    out.textContent = `a == b is ${!!same}.  a.equals(b) is true.  ` + (i === j ? why[i] : `a: ${why[i]} b: ${why[j]}`);
  }
  root.append(...head('Try it: same text, same object?', 'Choose how each string is made. In the fourth choice, part is a normal variable that holds "ja".'), row(field('a =', a)), row(field('b =', b)), view, out);
  draw();
};

/* ---------- 3. which method runs ---------- */
demos.dispatch = root => {
  const src = code(['class Animal {', '    String name = "animal";', '    void speak()        { print("..."); }', '    static void kind()  { print("Animal"); }', '}', 'class Dog extends Animal {', '    String name = "dog";', '    @Override void speak() { print("Woof"); }', '    static void kind()  { print("Dog"); }', '}', 'void meet(Animal a) { print("meet an animal"); }', 'void meet(Dog d)    { print("meet a dog"); }']);
  const type = pick('Type of the variable', [['Animal', 'Animal'], ['Dog', 'Dog']], ask);
  const calls = {
    'x.speak();': [['...', 'Woof'], () => ['Woof', 'speak is overridden, so the object decides. The object is a Dog.', 7]],
    'x.name': [['animal', 'dog'], t => t === 'Dog' ? ['dog', 'A field is chosen by the variable’s type, Dog.', 6] : ['animal', 'Fields are not overridden. The variable’s type is Animal, so you get Animal’s field.', 1]],
    'x.kind();': [['Animal', 'Dog'], t => t === 'Dog' ? ['Dog', 'A static method belongs to the class. The variable’s type is Dog.', 8] : ['Animal', 'A static method is hidden, not overridden. The variable’s type decides.', 3]],
    'meet(x);': [['meet an animal', 'meet a dog'], t => t === 'Dog' ? ['meet a dog', 'The compiler chooses the overload from the variable’s type, Dog.', 11] : ['meet an animal', 'The compiler chooses the overload. It only knows that x is an Animal.', 10]],
  };
  const call = pick('What you do with it', Object.keys(calls).map(c => [c, c]), ask), choices = el('div', { className: 'opts' }), out = msg();
  function ask() {
    src.at(-1);
    out.textContent = 'What do you get? Choose an answer.';
    const [options, answer] = calls[call.value], [right, why, line] = answer(type.value);
    choices.replaceChildren(...options.map(o => btn(o, e => {
      [...choices.children].forEach(b => { b.disabled = true; if (b.textContent === right) b.classList.add('right'); });
      if (o !== right) e.currentTarget.classList.add('wrong');
      src.at(line); out.textContent = (o === right ? 'Yes. ' : 'Not this time. ') + why;
    })));
  }
  root.append(...head('Try it: who answers?', 'The object is always a Dog. Change the type of the variable and the call, then guess.'), src, row(field('', type), el('code', { textContent: 'x = new Dog();' })), row(field('then', call)), choices, out);
  ask();
};

/* ---------- 4. finally ---------- */
demos.finally = root => {
  const tell = f => el('div', { className: 'cols' }, pane('Printed so far', f.out.length ? f.out.map(t => el('div', { className: 'cell', textContent: t })) : 'nothing'), pane('Value waiting to be returned', el('div', { className: 'cell' + (f.ret ? ' new' : ''), textContent: f.ret ?? 'none' })));
  story(root, 'See it: a return that has to wait', 'read("7x") is called. The text is not a number.', ['int read(String s) {', '    int result = 0;', '    try {', '        result = Integer.parseInt(s);', '        print("parsed");', '        return result;', '    } catch (NumberFormatException e) {', '        print("bad number");', '        return -1;', '    } finally {', '        print("clean up");', '    }', '}'], [
    { line: 1, out: [], say: 'We start with result = 0.' },
    { line: 3, out: [], say: 'parseInt("7x") cannot work. It throws a NumberFormatException.' },
    { line: 6, out: [], say: 'The rest of try is skipped: “parsed” is never printed. Java looks for a catch that fits, and finds one.' },
    { line: 7, out: ['bad number'], say: 'The catch block runs.' },
    { line: 8, out: ['bad number'], ret: '-1', say: 'return -1 works out its value and puts it aside. The method does not leave yet.' },
    { line: 10, out: ['bad number', 'clean up'], ret: '-1', say: 'finally always gets its turn first.' },
    { line: 12, out: ['bad number', 'clean up'], ret: '-1', say: 'Now the method really returns -1. A return inside finally would have replaced it.' },
  ], tell);
};

/* ---------- 5. choose a collection ---------- */
demos.chooser = root => {
  const need = pick('What do you store?', [['list', 'Items in a line, repeats are fine'], ['set', 'Items without repeats'], ['map', 'A value for each key'], ['ends', 'Items I take from the front or back'], ['prio', 'Items where the most important goes first']], draw);
  const order = pick('Which order?', [['none', 'Any order'], ['insert', 'The order I added them'], ['sorted', 'Always sorted']], draw);
  const share = check('Many threads change it', draw), name = el('p', { className: 'big' }), why = msg();
  const T = {
    list: { any: ['ArrayList', 'Fast by index and small in memory. The right answer most of the time. To keep it sorted, call sort after adding.'], threads: ['CopyOnWriteArrayList', 'Good when you read often and change rarely. If you change it often, use Collections.synchronizedList.'] },
    set: { none: ['HashSet', 'Fast lookups, no order. Your items need good equals and hashCode.'], insert: ['LinkedHashSet', 'A HashSet that also remembers the order of adding.'], sorted: ['TreeSet', 'Always sorted. It also answers “what comes after this one?”.'], threads: ['ConcurrentHashMap.newKeySet()', 'A thread-safe set. It has no order.'], sortedThreads: ['ConcurrentSkipListSet', 'Sorted, and safe for many threads.'] },
    map: { none: ['HashMap', 'Fast, no order. The default map.'], insert: ['LinkedHashMap', 'Remembers the order of adding. Can also become an LRU cache.'], sorted: ['TreeMap', 'Keys are always sorted. Has floorKey and ceilingKey.'], threads: ['ConcurrentHashMap', 'Safe and fast. Use merge or computeIfAbsent for steps that belong together. It has no order.'], sortedThreads: ['ConcurrentSkipListMap', 'Sorted by key, and safe for many threads.'] },
    ends: { any: ['ArrayDeque', 'The best stack and the best queue. Better than the old Stack class.'], threads: ['LinkedBlockingQueue', 'Takers wait when it is empty. Give it a size, so that makers wait when it is full.'] },
    prio: { any: ['PriorityQueue', 'poll() always gives the smallest. Give it a Comparator to change what “smallest” means.'], threads: ['PriorityBlockingQueue', 'The same idea, safe for many threads.'] },
  };
  function draw() {
    const t = T[need.value], th = share.box.checked;
    order.disabled = !!t.any;
    const [n, w] = th ? (order.value === 'sorted' && t.sortedThreads || t.threads) : t.any ?? t[order.value];
    name.textContent = n; why.textContent = w;
  }
  root.append(...head('Try it: which one do I need?', 'Answer the questions. The advice changes as you choose.'), row(need, order), row(share), name, why);
  draw();
};

/* ---------- 6. HashMap ---------- */
demos.hashmap = root => {
  let table, size, hit;
  const WORDS = ['tea', 'milk', 'sugar', 'bun', 'cake', 'rice', 'salt', 'oil', 'jam', 'egg', 'fish', 'corn', 'lime', 'mint', 'plum', 'soup'];
  const key = el('input', { type: 'text', value: 'tea', ariaLabel: 'Key', maxLength: 20 }), out = msg(), grid = el('div', { className: 'buckets' }), info = el('p', { className: 'ptext' });
  const spread = k => { const h = hashOf(k); return h ^ (h >>> 16); };
  const idx = k => (spread(k) & (table.length - 1)) >>> 0;
  const reset = () => { table = Array.from({ length: 16 }, () => []); size = 0; hit = -1; out.textContent = 'Empty map: 16 buckets. Put a key in.'; draw(); };
  const draw = () => {
    grid.replaceChildren(...table.map((b, i) => el('div', { className: 'bucket' + (i === hit ? ' hit' : '') }, el('small', { textContent: i }), b.map(k => el('span', { textContent: k })))));
    info.textContent = `${size} entries in ${table.length} buckets. It grows when there are more than ${table.length * .75}.`;
  };
  function put(k) {
    const i = idx(k), b = table[i];
    let text = `"${k}".hashCode() is ${hashOf(k)}. Mixed: ${spread(k)}. & ${table.length - 1} gives bucket ${i}. `;
    hit = i;
    if (b.includes(k)) text += 'The same key is already there (equals is true), so only its value is replaced.';
    else {
      text += b.length ? `Collision! The bucket already has ${b.map(x => `"${x}"`).join(', ')}. equals is false, so the new entry joins the chain.` : 'The bucket is empty, so it goes straight in.';
      b.push(k); size++;
      if (size > table.length * .75) {
        const old = table.flat();
        table = Array.from({ length: table.length * 2 }, () => []);
        old.forEach(x => table[idx(x)].push(x));
        hit = idx(k);
        text += ` Now there are ${size} entries: too full. The table doubles to ${table.length} buckets, and every entry finds its place again.`;
      }
    }
    return text;
  }
  const add = k => { if (!k) { out.textContent = 'Type a key first.'; return; } if (size >= 48) { out.textContent = 'That is enough for one screen. Press Empty.'; return; } out.textContent = put(k); draw(); };
  const find = k => {
    const i = idx(k), at = table[i].indexOf(k);
    hit = i; draw();
    out.textContent = `Go straight to bucket ${i}. ` + (at >= 0 ? `Found after ${at + 1} ${at ? 'comparisons' : 'comparison'}. The other ${table.length - 1} buckets were never opened.` : table[i].length ? `${table[i].length} compared with equals, none is the same: null.` : 'Empty, so the answer is null at once.');
  };
  key.onkeydown = e => { if (e.key === 'Enter') add(key.value.trim()); };
  root.append(...head('Try it: a real HashMap at work', 'This uses Java’s own formula for text keys. Put some keys in, make a collision, then fill it until it grows.'),
    row(key, btn('put', () => add(key.value.trim()), 'go'), btn('get', () => find(key.value.trim()))),
    row(btn('Make a collision: Aa, BB', () => { const a = put('Aa'), b = put('BB'); out.textContent = b.includes('Collision') ? b : a + ' ' + b; draw(); }), btn('Add 6 words', () => { const w = WORDS.filter(x => !table.flat().includes(x)).slice(0, 6); if (!w.length) { out.textContent = 'All my words are in. Type your own.'; return; } const texts = w.map(put); out.textContent = `Added ${w.join(', ')}. ` + (texts.find(t => t.includes('doubles'))?.replace(/^.*?Now there/, 'On the way, there') ?? ''); draw(); }), btn('Empty', reset)),
    out, info, grid);
  reset();
};

/* ---------- 7. streams ---------- */
demos.stream = root => {
  const DATA = [5, 12, 8, 3, 20, 9];
  const sorted = check('.sorted()', run), limit = check('.limit(2)', run), end = check('.toList()', run);
  end.box.checked = true;
  const src = el('pre', { tabIndex: 0 }), log = el('ol', { className: 'belt' }), out = msg();
  function run() {
    const s = sorted.box.checked, l = limit.box.checked, t = end.box.checked, steps = [], result = [];
    let calls = 0;
    src.textContent = 'List.of(' + DATA.join(', ') + ').stream()\n    .filter(n -> n > 4)\n    .map(n -> n * 10)' + (s ? '\n    .sorted()' : '') + (l ? '\n    .limit(2)' : '') + (t ? '\n    .toList();' : ';');
    const say = (text, cls) => steps.push(el('li', { textContent: text, className: cls }));
    if (t) {
      const held = [];
      const emit = v => { result.push(v); say(`→ ${v} arrives at the end`, 'pass'); return l && result.length === 2; };
      for (const n of DATA) {
        say(`${n} gets on the belt`, 'item'); calls++;
        if (n <= 4) { say(`filter: ${n} > 4 is false, it drops off`, 'drop'); continue; }
        say(`filter: ${n} > 4 is true`, 'pass'); calls++;
        say(`map: ${n} becomes ${n * 10}`, 'pass');
        if (s) { held.push(n * 10); say('sorted: waits here for the others', 'drop'); continue; }
        if (emit(n * 10)) { say('limit reached: the belt stops', 'item'); break; }
      }
      if (s) { say('sorted: everyone is here, now in order', 'item'); for (const v of held.sort((a, b) => a - b)) if (emit(v)) { say('limit reached', 'item'); break; } }
    }
    log.replaceChildren(...steps);
    out.textContent = !t ? 'Nothing happened. Without a last step, the stream is only a plan.' : `Result: [${result.join(', ')}]. filter and map ran ${calls} times in total. ` + (s && l ? 'sorted needs every item first, so limit saved no filter or map work.' : l ? 'limit stopped early: the later items were never touched.' : s ? 'sorted is the one step that must wait for everybody.' : 'Each item went the whole way before the next one started.');
  }
  root.append(...head('Try it: watch the belt', 'Switch steps on and off. Try it without toList(), then with limit(2), then add sorted().'), row(sorted, limit, end), src, out, log);
  run();
};

/* ---------- 8. race ---------- */
demos.race = root => {
  let count, T, owner;
  const lock = check('Use synchronized', () => reset()), view = el('div', { className: 'cols' }), out = msg(), shared = el('p', { className: 'big' });
  const NAMES = ['read count', 'add 1 to my copy', 'write it back'];
  const bs = ['A', 'B'].map((n, i) => btn('', () => step(i), 'go'));
  function step(i) {
    const t = T[i], me = 'AB'[i];
    if (lock.box.checked && t.at === 0 && owner === undefined) owner = i;
    if (t.at === 0) { t.mine = count; out.textContent = `${me} reads ${count} into its own copy.`; }
    else if (t.at === 1) { t.mine++; out.textContent = `${me} adds 1 to its copy. The shared count has not changed.`; }
    else {
      count = t.mine;
      out.textContent = `${me} writes ${count}.`;
      if (lock.box.checked) { owner = undefined; out.textContent += ' It gives the lock back.'; }
    }
    t.at++;
    if (T.every(t => t.at === 3)) out.textContent += count === 2 ? ' Both updates are there: 2 is right.' + (lock.box.checked ? ' With the lock, every order works.' : ' You were lucky with the order. Can you make it go wrong? Mix the steps.') : ' Two threads added 1, but the count is 1. One update is lost. That is a race condition.';
    draw();
  }
  function draw() {
    shared.textContent = `Shared count = ${count}`;
    view.replaceChildren(...T.map((t, i) => pane('Thread ' + 'AB'[i], cell('my copy', t.mine ?? '–'), NAMES.map((n, k) => cell((k < t.at ? '✓ ' : k === t.at ? '▸ ' : '') + n, '', k === t.at ? 'new' : '')))));
    bs.forEach((b, i) => { const wait = lock.box.checked && owner !== undefined && owner !== i, done = T[i].at === 3; b.disabled = wait || done; b.textContent = `${'AB'[i]}: ` + (done ? 'finished' : wait ? 'BLOCKED, waits for the lock' : NAMES[T[i].at]); });
  }
  function reset() { count = 0; owner = undefined; T = [{ at: 0 }, { at: 0 }]; out.textContent = 'Both threads run count++ once. The answer should be 2. You are the scheduler: choose who goes next.'; draw(); }
  root.append(...head('Break it: two threads, one counter', 'Hint: let A read, then let B read before A writes.'), shared, view, row(...bs), out, row(lock, btn('Start again', reset)));
  reset();
};

/* ---------- 9. deadlock ---------- */
demos.deadlock = root => {
  let T, held;
  const same = check('Both take the pan first', () => reset()), view = el('div', { className: 'cols' }), out = msg();
  const bs = [0, 1].map(i => btn('', () => step(i), 'go')), WHO = ['Rhea', 'Amit'];
  const plan = i => i === 0 || same.box.checked ? ['pan', 'spoon'] : ['spoon', 'pan'];
  const wants = i => plan(i)[T[i].has.length];
  const blocked = i => !T[i].done && wants(i) && held[wants(i)] !== undefined;
  function step(i) {
    const t = T[i];
    if (t.has.length === 2) { t.has.forEach(x => delete held[x]); t.has = []; t.done = true; out.textContent = `${WHO[i]} cooks, then puts both things back.`; }
    else { const w = wants(i); held[w] = i; t.has.push(w); out.textContent = `${WHO[i]} takes the ${w}.`; }
    if (T.every(t => t.done)) out.textContent += ' Everybody ate.' + (same.box.checked ? ' With one fixed order, a deadlock cannot happen.' : ' This time it went well. Another order would not.');
    else if (!T.some(t => t.done) && blocked(0) && blocked(1)) out.textContent += ' DEADLOCK: each one waits for what the other holds. No button works any more.';
    draw();
  }
  function draw() {
    view.replaceChildren(...T.map((t, i) => pane(WHO[i], cell('holds', t.has.join(' + ') || 'nothing', t.has.length ? 'new' : ''), cell('needs next', t.done ? 'nothing, finished' : wants(i) ?? 'ready to cook'))));
    bs.forEach((b, i) => { b.disabled = T[i].done || blocked(i); b.textContent = `${WHO[i]}: ` + (T[i].done ? 'finished' : blocked(i) ? `waits for the ${wants(i)}` : wants(i) ? `take the ${wants(i)}` : 'cook and put back'); });
  }
  function reset() { T = [{ has: [] }, { has: [] }]; held = {}; out.textContent = 'Each cook needs the pan and the spoon. Give each one a turn.'; draw(); }
  root.append(...head('Break it: make a deadlock', 'Two clicks are enough. Then switch on the fixed order and try again.'), view, row(...bs), out, row(same, btn('Start again', reset)));
  reset();
};

/* ---------- 10. virtual threads ---------- */
demos.virtual = root => {
  const n = el('input', { type: 'range', min: 4, max: 40, value: 20, oninput: draw }), p = el('input', { type: 'range', min: 1, max: 10, value: 4, oninput: draw });
  const nt = el('span', { className: 'ptext' }), pt = el('span', { className: 'ptext' }), a = el('div'), b = el('div'), out = msg();
  /* each task: 1 second of waiting. Rows are threads. */
  const chart = (rows, per, secs) => el('div', { className: 'gantt', 'aria-hidden': 'true' }, Array.from({ length: rows }, (_, r) => el('div', {}, Array.from({ length: per(r) }, (_, k) => el('i', { style: `left:${k / secs * 100}%;width:${100 / secs}%` })))));
  function draw() {
    const N = +n.value, P = Math.min(+p.value, N), secs = Math.ceil(N / P);
    nt.textContent = `${N} tasks`; pt.textContent = `${p.value} platform threads`;
    a.replaceChildren(pane(`Pool of ${p.value} platform threads: about ${secs} s`, chart(P, r => Math.floor(N / P) + (r < N % P), secs)));
    b.replaceChildren(pane(`${N} virtual threads: about 1 s`, chart(N, () => 1, secs)));
    out.textContent = `Every task only waits 1 second for a slow website. In the pool, ${P} can wait at a time and the rest stand in the queue. Virtual threads all wait together, because waiting costs almost nothing. If the tasks were heavy calculations, virtual threads would not help.`;
  }
  root.append(...head('Try it: 20 slow calls', 'Each bar is one task that waits for one second. Both pictures use the same time scale.'), row(field('Tasks', n), nt), row(field('Pool size', p), pt), a, b, out);
  draw();
};

/* ---------- 11. garbage collection ---------- */
demos.gc = root => {
  let O, id, surv;
  const CAP = 12, view = el('div', { className: 'cols' }), out = msg();
  const area = where => O.filter(o => o.where === where);
  const dots = where => el('div', { className: 'dots' }, area(where).map(o => el('i', { className: o.live ? '' : 'dead', textContent: o.age, title: o.live ? 'in use' : 'garbage' })));
  function draw() { view.replaceChildren(pane(`Eden (${area('eden').length} of ${CAP})`, dots('eden')), pane('Survivor 1', dots('s0')), pane('Survivor 2', dots('s1')), pane('Old generation', dots('old'))); }
  function minor(why = '') {
    const young = O.filter(o => o.where !== 'old'), dead = young.filter(o => !o.live).length;
    const to = surv === 's0' ? 's1' : 's0';
    let up = 0;
    O = O.filter(o => o.where === 'old' || o.live);
    for (const o of O) if (o.where !== 'old') { o.age++; if (o.age >= 3) { o.where = 'old'; up++; } else o.where = to; }
    surv = to;
    out.textContent = `${why}Minor GC: ${dead} dead objects are gone, and the living ones moved to ${to === 's0' ? 'Survivor 1' : 'Survivor 2'} and got one round older.` + (up ? ` ${up} reached age 3 and moved to the old generation.` : '') + ' Eden is empty again.';
  }
  function make() {
    let ran = false;
    if (area('eden').length + 6 > CAP) { minor('Eden is full. '); ran = true; }
    for (let i = 0; i < 6; i++) O.push({ id: id++, where: 'eden', age: 0, live: i === 0 });
    out.textContent = (ran ? out.textContent + ' Then' : 'A request made') + ' 6 new objects' + (ran ? ' were made' : '') + ' in Eden. 5 are already garbage (grey): most objects die young.';
    draw();
  }
  function reset() { O = []; id = 0; surv = 's1'; out.textContent = 'Press “Handle a request” a few times.'; draw(); }
  root.append(...head('Try it: be the garbage collector', 'Coloured objects are still used. Grey ones are garbage. The number is how many collections they survived.'), view, out,
    row(btn('Handle a request', make, 'go'), btn('Minor GC', () => { minor(); draw(); }), btn('Stop using the old ones', () => { const k = area('old').filter(o => o.live); k.forEach(o => { o.live = false; }); out.textContent = k.length ? `${k.length} old objects are garbage now, but a minor GC will not look there.` : 'There is nothing in use in the old generation yet.'; draw(); }), btn('Old GC', () => { const d = area('old').filter(o => !o.live).length; O = O.filter(o => o.where !== 'old' || o.live); out.textContent = `Old generation cleaned: ${d} removed. ` + (d ? '' : 'Objects still in use stay. If this area only ever grows, you have a leak.'); draw(); }), btn('Start again', reset)),
    el('p', { className: 'lsub', textContent: 'Simplified: a real JVM often waits up to 15 rounds, and G1 splits the heap into many small regions that play these roles.' }));
  reset();
};

/* ---------- 12. output puzzles ---------- */
demos.puzzles = root => {
  const P = window.PUZZLES || [];
  let i = 0;
  const chips = el('div', { className: 'chips' }), title = el('p', { className: 'mq' }), src = el('pre', { tabIndex: 0 }), opts = el('div', { className: 'opts' }), out = msg(), score = el('span', { className: 'ptext' });
  const next = btn('Next puzzle', () => go((i + 1) % P.length), 'go');
  S.puz ||= {};
  /* a fixed shuffle, so the right answer is not always first and does not move */
  const order = p => [p.right, ...p.wrong].map((t, k) => [hashOf(p.title + k), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const marks = () => {
    chips.replaceChildren(...P.map((p, k) => { const b = btn(k + 1, () => go(k), (k === i ? 'on ' : '') + (S.puz[k] ? 'ok' : '')); b.setAttribute('aria-label', `Puzzle ${k + 1}${S.puz[k] ? ', solved' : ''}`); if (k === i) b.setAttribute('aria-current', 'true'); return b; }));
    score.textContent = `${Object.values(S.puz).filter(Boolean).length} of ${P.length} solved`;
  };
  function go(k) {
    i = k;
    const p = P[i];
    title.textContent = p.title; src.textContent = p.code; out.hidden = true;
    opts.replaceChildren(...order(p).map(t => btn(t, e => {
      [...opts.children].forEach(b => { b.disabled = true; if (b.textContent === p.right) b.classList.add('right'); });
      const ok = t === p.right;
      if (!ok) e.currentTarget.classList.add('wrong');
      S.puz[i] = ok || S.puz[i]; save(); marks();
      out.hidden = false; out.textContent = (ok ? 'Right. ' : 'No. ') + p.why.replace(/[`*]/g, '');
    })));
    marks();
  }
  root.append(row(score), chips, title, src, opts, out, row(next));
  go(0);
  addEventListener('javafg:reset', () => { S.puz = {}; save(); go(0); });
};

/* ---------- 13. mock interview ---------- */
demos.mock = root => {
  const all = [...document.querySelectorAll('details.qa')].map(d => ({ q: d.querySelector('.qt'), a: d.querySelector('div'), hot: d.classList.contains('hot'), ch: d.closest('details.week') }));
  const chapters = [...new Set(all.map(x => x.ch))];
  const which = pick('Topic', [['hot', 'All ★ questions'], ['all', 'All questions'], ...chapters.map(c => [c.id, c.querySelector('.wtitle [role=heading]').textContent])]);
  const len = pick('How many', [[5, '5 questions'], [10, '10 questions'], [20, '20 questions']]);
  const box = el('div');
  let list, at, good, weak;
  function start() {
    list = all.filter(x => which.value === 'all' || (which.value === 'hot' ? x.hot : x.ch.id === which.value));
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    list = list.slice(0, +len.value); at = 0; good = 0; weak = []; ask();
  }
  function ask() {
    if (at === list.length) return finish();
    const x = list[at], q = el('p', { className: 'mq' }), a = el('div', { className: 'msg', hidden: true }), acts = row();
    q.innerHTML = x.q.innerHTML; a.innerHTML = x.a.innerHTML;
    const done = ok => { ok ? good++ : weak.push(x); at++; ask(); };
    acts.append(btn('Show the answer', () => { a.hidden = false; acts.replaceChildren(btn('I knew it', () => done(true), 'go'), btn('Not yet', () => done(false))); acts.firstChild.focus(); }, 'go'));
    box.replaceChildren(el('p', { className: 'ptext', textContent: `Question ${at + 1} of ${list.length} · ${x.ch.querySelector('.wtitle [role=heading]').textContent}` }), q, a, acts);
  }
  function finish() {
    box.replaceChildren(el('p', { className: 'mq', textContent: `You knew ${good} of ${list.length}.` }), el('p', { textContent: weak.length ? 'Read these again:' : 'Nothing to repeat. Try another topic.' }),
      el('ul', {}, weak.map(x => { const t = el('a', { href: '#' + x.ch.id }); t.innerHTML = x.q.innerHTML; return el('li', {}, t, ' '); })));
  }
  box.append(el('p', { className: 'lsub', textContent: 'Aim for about one minute for each answer: first one clear sentence, then an example.' }));
  root.append(row(which, len, btn('Start', start, 'go')), box);
};

document.querySelectorAll('[data-demo]').forEach(r => demos[r.dataset.demo](r));
})();
