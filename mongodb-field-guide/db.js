/* A small practice database for the page. It reads mongosh statements, runs them on plain objects with mingo, prints and checks the results.
   Used by the pages, build.mjs and the tests. It never uses eval: parse() accepts only db.<collection>.<method>(values). */
(root => {
  class Oid { constructor(s) { if (!/^[0-9a-f]{24}$/i.test(s)) throw new Error('An ObjectId needs 24 characters from 0-9 and a-f.'); this.id = s.toLowerCase(); } toString() { return this.id; } }
  const D = s => new Date(s + 'T00:00:00.000Z');

  const DATA = () => [{
    customers: [
      { _id: 1, name: 'Rhea', city: 'Pune', joined: D('2025-11-02'), tags: ['vip', 'tea'], address: { street: 'Lake Road', pin: '411001' } },
      { _id: 2, name: 'Amit', city: 'Delhi', joined: D('2025-11-20'), tags: ['tea'] },
      { _id: 3, name: 'Zoya', city: 'Mumbai', joined: D('2025-12-05'), tags: [] },
      { _id: 4, name: 'Karan', city: 'Pune', joined: D('2026-01-15'), tags: ['coffee', 'vip'], address: { street: 'Hill Road', pin: '411038' } },
      { _id: 5, name: 'Neha', city: null, joined: D('2026-02-08') },
    ],
    products: [
      { _id: 1, name: 'Masala Tea', category: 'tea', price: 120, specs: { grams: 250, caffeine: true } },
      { _id: 2, name: 'Green Tea', category: 'tea', price: 180, specs: { grams: 100, caffeine: true } },
      { _id: 3, name: 'Filter Coffee', category: 'coffee', price: 250, specs: { grams: 500, caffeine: true } },
      { _id: 4, name: 'Cold Brew', category: 'coffee', price: 320, specs: { ml: 300, caffeine: true } },
      { _id: 5, name: 'Clay Cup', category: 'cup', price: 90, specs: { ml: 180, colours: ['brown', 'white'] } },
    ],
    orders: [
      { _id: 101, customerId: 1, status: 'paid', placed: D('2026-01-05'), total: 490, items: [{ name: 'Masala Tea', qty: 2, price: 120 }, { name: 'Filter Coffee', qty: 1, price: 250 }] },
      { _id: 102, customerId: 2, status: 'paid', placed: D('2026-01-12'), total: 180, items: [{ name: 'Green Tea', qty: 1, price: 180 }] },
      { _id: 103, customerId: 1, status: 'cancelled', placed: D('2026-01-20'), total: 320, items: [{ name: 'Cold Brew', qty: 1, price: 320 }] },
      { _id: 104, customerId: 4, status: 'paid', placed: D('2026-02-03'), total: 540, items: [{ name: 'Masala Tea', qty: 3, price: 120 }, { name: 'Green Tea', qty: 1, price: 180 }] },
      { _id: 105, customerId: 1, status: 'paid', placed: D('2026-02-14'), total: 500, items: [{ name: 'Filter Coffee', qty: 2, price: 250 }] },
      { _id: 106, customerId: 2, status: 'pending', placed: D('2026-02-21'), total: 640, items: [{ name: 'Cold Brew', qty: 2, price: 320 }] },
      { _id: 107, customerId: 5, status: 'paid', placed: D('2026-03-02'), total: 120, items: [{ name: 'Masala Tea', qty: 1, price: 120 }] },
      { _id: 108, customerId: 4, status: 'paid', placed: D('2026-03-09'), total: 680, items: [{ name: 'Green Tea', qty: 2, price: 180 }, { name: 'Cold Brew', qty: 1, price: 320 }] },
    ],
    employees: [
      { _id: 1, name: 'Anita', dept: 'IT', salary: 150, managerId: null },
      { _id: 2, name: 'Rohan', dept: 'IT', salary: 90, managerId: 1 },
      { _id: 3, name: 'Meera', dept: 'IT', salary: 160, managerId: 1 },
      { _id: 4, name: 'Farah', dept: 'HR', salary: 60, managerId: 1 },
      { _id: 5, name: 'Neel', dept: 'HR', salary: 65, managerId: 4 },
      { _id: 6, name: 'Kabir', dept: 'IT', salary: 90, managerId: 1 },
    ],
    newsletter: [
      { _id: 1, email: 'rhea@example.com' }, { _id: 2, email: 'amit@example.com' }, { _id: 3, email: 'rhea@example.com' },
      { _id: 4, email: 'zoya@example.com' }, { _id: 5, email: 'amit@example.com' }, { _id: 6, email: 'rhea@example.com' },
    ],
  }, {
    /* hidden documents: more ties, missing fields and empty arrays. They catch an answer that is only right by luck. */
    customers: [
      { _id: 1, name: 'Isha', city: 'Goa', joined: D('2025-10-01'), tags: ['coffee'] },
      { _id: 2, name: 'Dev', joined: D('2025-12-31'), tags: ['tea', 'vip'], address: { street: 'Sea Road', pin: '403001' } },
      { _id: 3, name: 'Om', city: 'Delhi', joined: D('2026-01-01'), tags: ['vip'] },
      { _id: 4, name: 'Lata', city: 'Delhi', joined: D('2026-01-15') },
      { _id: 5, name: 'Rhea', city: 'Delhi', joined: D('2026-02-08'), tags: ['tea', 'coffee'], address: { street: 'Fort Road', pin: '110001' } },
      { _id: 6, name: 'Pari', city: null, joined: D('2026-02-09'), tags: [] },
      { _id: 7, name: 'Raj', city: 'Pune', joined: D('2026-03-01'), tags: ['vip', 'new', 'tea'], address: { street: 'Lake Road', pin: '411001' } },
    ],
    products: [
      { _id: 1, name: 'Lemon Tea', category: 'tea', price: 200, specs: { grams: 100, caffeine: false } },
      { _id: 2, name: 'Black Tea', category: 'tea', price: 100, specs: { grams: 400, caffeine: true } },
      { _id: 3, name: 'Latte', category: 'coffee', price: 300, specs: { ml: 200, caffeine: true } },
      { _id: 4, name: 'Mocha', category: 'coffee', price: 300, specs: { ml: 250 } },
      { _id: 5, name: 'Steel Cup', category: 'cup', price: 150, specs: { ml: 350, colours: ['grey'] } },
      { _id: 6, name: 'Tea Tin', category: 'cup', price: 400 },
    ],
    orders: [
      { _id: 201, customerId: 1, status: 'paid', placed: D('2025-12-30'), total: 600, items: [{ name: 'Latte', qty: 2, price: 300 }] },
      { _id: 202, customerId: 1, status: 'paid', placed: D('2026-01-02'), total: 600, items: [{ name: 'Mocha', qty: 2, price: 300 }] },
      { _id: 203, customerId: 2, status: 'cancelled', placed: D('2026-01-09'), total: 300, items: [{ name: 'Latte', qty: 1, price: 300 }] },
      { _id: 204, customerId: 3, status: 'paid', placed: D('2026-01-31'), total: 300, items: [{ name: 'Black Tea', qty: 3, price: 100 }] },
      { _id: 205, customerId: 3, status: 'pending', placed: D('2026-02-01'), total: 200, items: [{ name: 'Lemon Tea', qty: 1, price: 200 }] },
      { _id: 206, customerId: 4, status: 'paid', placed: D('2026-02-15'), total: 900, items: [{ name: 'Latte', qty: 2, price: 300 }, { name: 'Mocha', qty: 1, price: 300 }] },
      { _id: 207, customerId: 4, status: 'paid', placed: D('2026-02-15'), total: 150, items: [{ name: 'Steel Cup', qty: 1, price: 150 }] },
      { _id: 208, customerId: 5, status: 'cancelled', placed: D('2026-02-20'), total: 200, items: [{ name: 'Black Tea', qty: 2, price: 100 }] },
      { _id: 209, customerId: 1, status: 'paid', placed: D('2026-03-04'), total: 900, items: [{ name: 'Lemon Tea', qty: 3, price: 200 }, { name: 'Mocha', qty: 1, price: 300 }] },
      { _id: 210, customerId: 3, status: 'paid', placed: D('2026-03-05'), total: 0, items: [] },
    ],
    employees: [
      { _id: 1, name: 'Uma', dept: 'IT', salary: 120, managerId: null }, { _id: 2, name: 'Vik', dept: 'IT', salary: 200, managerId: 1 }, { _id: 3, name: 'Asha', dept: 'IT', salary: 200, managerId: 1 },
      { _id: 4, name: 'Bina', dept: 'HR', salary: 62, managerId: 1 }, { _id: 5, name: 'Chetan', dept: 'HR', salary: 70, managerId: 4 }, { _id: 6, name: 'Diya', dept: 'Sales', salary: 40, managerId: 1 },
      { _id: 7, name: 'Eshan', dept: 'Sales', salary: 40, managerId: 6 }, { _id: 8, name: 'Gita', dept: 'Sales', salary: 90, managerId: 6 }, { _id: 9, name: 'Hari', dept: 'Sales', salary: 90, managerId: 6 },
    ],
    newsletter: [{ _id: 1, email: 'isha@example.com' }, { _id: 2, email: 'om@example.com' }, { _id: 4, email: 'lata@example.com' }, { _id: 7, email: 'om@example.com' }, { _id: 9, email: 'om@example.com' }],
  }];

  /* ---- reading statements ---- */
  const TOK = /(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(-?\d+(?:\.\d+)?)|([A-Za-z_$][\w$]*)|(\/(?:[^/\\\n]|\\.)+\/[a-z]*)|([{}[\](),:.;])/y;
  const lex = src => { const out = []; TOK.lastIndex = 0; while (TOK.lastIndex < src.length) { const at = TOK.lastIndex, m = TOK.exec(src); if (!m) throw new Error(`I can’t read this part: ${src.slice(at, at + 12).trim()}. Is a quote or comma missing?`); if (m[1] === undefined) out.push({ t: m[2] !== undefined ? 'str' : m[3] !== undefined ? 'num' : m[4] !== undefined ? 'id' : m[5] !== undefined ? 're' : m[6], v: m[0], at }); } return out; };
  const text = s => s.slice(1, -1).replace(/\\(.)/g, (_, c) => c === 'n' ? '\n' : c === 't' ? '\t' : c);
  const parse = src => {
    const T = lex(src); let i = 0; const is = t => T[i]?.t === t;
    const need = (t, why) => { if (!is(t)) throw new Error(`${why || `Expected “${t}”`}${T[i] ? ` before “${T[i].v}”` : ' at the end'}. Count your brackets.`); return T[i++].v; };
    const list = (end, item) => { const out = []; while (!is(end)) { out.push(item()); if (is(',')) i++; else if (!is(end)) throw new Error(`A comma or “${end}” is missing${T[i] ? ` before “${T[i].v}”` : ' at the end'}.`); } i++; return out; };
    const value = () => { const x = T[i++]; if (!x) throw new Error('Something is missing at the end.');
      if (x.t === 'str') return text(x.v); if (x.t === 'num') return Number(x.v); if (x.t === 're') { const k = x.v.lastIndexOf('/'); return new RegExp(x.v.slice(1, k), x.v.slice(k + 1)); }
      if (x.t === '[') return list(']', value);
      if (x.t === '{') { const o = {}; for (const [k, v] of list('}', () => { if (!is('id') && !is('str') && !is('num')) throw new Error(`Expected a field name${T[i] ? ` before “${T[i].v}”` : ''}.`); const k = is('str') ? text(T[i++].v) : T[i++].v; need(':', `After the name “${k}” a colon is missing`); return [k, value()]; })) Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true }); return o; }
      if (x.t === 'id') { if (x.v === 'true' || x.v === 'false') return x.v === 'true'; if (x.v === 'null') return null; if (x.v === 'undefined') throw new Error('Use null, not undefined.'); const f = x.v === 'new' ? need('id') : x.v;
        if (['ISODate', 'Date', 'ObjectId'].includes(f)) { need('('); const a = is(')') ? [] : [value()]; need(')'); if (f === 'ObjectId') return new Oid(a[0] ?? '6960b1f0a1b2c3d4e5f60718'); const d = a.length ? new Date(a[0]) : new Date(); if (isNaN(d)) throw new Error('This date can’t be read. Write it as 2026-01-31.'); return d; }
        if (x.v[0] === '$') throw new Error(`Put quotes around ${x.v} when it is a value: '${x.v}'.`); throw new Error(`“${x.v}” is not a value here. Text needs quotes: '${x.v}'.`); }
      throw new Error(`“${x.v}” doesn’t fit here.`); };
    const out = [];
    while (i < T.length) { if (is(';')) { i++; continue; } if (need('id', 'A statement starts with db') !== 'db') throw new Error('A statement starts with db, for example db.orders.find().'); need('.'); const coll = need('id'), calls = [];
      while (is('.')) { i++; const name = need('id'); need('('); calls.push([name, list(')', value)]); } if (!calls.length) throw new Error(`Say what to do with ${coll}, for example db.${coll}.find().`); out.push({ coll, calls }); if (i < T.length && !is(';') && !(is('id') && T[i].v === 'db')) throw new Error(`“${T[i].v}” doesn’t fit here. Is a bracket or a dot missing?`); }
    return out;
  };

  /* ---- running them ---- */
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof RegExp) && !(v instanceof Oid);
  const copy = v => Array.isArray(v) ? v.map(copy) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;
  const key = v => v === undefined ? '' : JSON.stringify(v instanceof Oid ? { $oid: v.id } : v instanceof Date ? { $date: +v } : Array.isArray(v) ? v.map(key) : isObj(v) ? Object.entries(v).map(([k, x]) => [k, key(x)]) : v);
  const GOOD = { find: 1, findOne: 1, aggregate: 1, countDocuments: 1, distinct: 1, insertOne: 1, insertMany: 1, updateOne: 1, updateMany: 1, replaceOne: 1, deleteOne: 1, deleteMany: 1, findOneAndUpdate: 1, createIndex: 1 };
  const open = (M, set = 0) => ({ M, c: DATA()[set], uniq: {}, n: 0 });
  const boot = load => boot.p ||= load();
  const run = (d, src) => parse(src).map(s => exec(d, s));
  /* fields in the order of the last $project or $group, _id first */
  const tidy = (x, order) => { const o = {}; if ('_id' in x) o._id = x._id; for (const k of order) if (k in x) o[k] = x[k]; return { ...o, ...x }; };
  /* where mingo differs from the server: $bucket puts an edge value into the wrong group, and windows come in the order of their partition */
  const field = f => typeof f === 'string' && /^\$[^$]/.test(f) ? f.slice(1) : null;
  const like = st => { if (st.$bucket) { const { groupBy, boundaries: b, output = { count: { $sum: 1 } }, ...rest } = st.$bucket; if (!Array.isArray(b) || b.length < 2) throw new Error('$bucket needs a list of boundaries.'); return [{ $group: { _id: { $switch: { branches: b.slice(1).map((hi, i) => ({ case: { $and: [{ $gte: [groupBy, b[i]] }, { $lt: [groupBy, hi] }] }, then: b[i] })), ...rest } }, ...output } }, { $sort: { _id: 1 } }]; }
    const w = st.$setWindowFields, f = w && field(w.partitionBy); return f ? [st, { $sort: { [f]: 1, ...w.sortBy } }] : [st]; };
  /* mingo ignores localField when a $lookup also has a pipeline, so that case is done here */
  const aggregate = (M, docs, stages, opt, all) => {
    const at = stages.findIndex(s => s.$lookup?.pipeline && s.$lookup.localField), last = stages.findLast(s => s.$project || s.$group), order = last ? Object.keys(last.$project || last.$group) : [];
    if (at < 0) return M.aggregate(docs, stages, opt).map(x => last ? tidy(x, order) : x);
    const { pipeline, ...plain } = stages[at].$lookup, mid = M.aggregate(docs, [...stages.slice(0, at), { $lookup: plain }], opt).map(x => ({ ...x, [plain.as]: aggregate(M, copy(x[plain.as]), pipeline, opt, all) }));
    return aggregate(M, mid, stages.slice(at + 1), opt, all).map(x => last ? tidy(x, order) : x);
  };
  const exec = (d, { coll, calls }) => {
    const M = d.M, docs = d.c[coll] || [], [[m, a], ...chain] = calls;
    if (!GOOD[m]) throw new Error(`This page doesn’t know ${m}(). It knows ${Object.keys(GOOD).join(', ')}.`);
    if (chain.length && m !== 'find') throw new Error(`${m}() gives its result directly here, so nothing can follow it.`);
    const noId = p => p || {}, opt = { collectionResolver: n => copy(d.c[n] || []) };
    const newId = () => new Oid('6960b1f0a1b2c3d4e5' + (++d.n).toString(16).padStart(6, '0'));
    const check = (list = d.c[coll]) => { for (const f of ['_id', ...(d.uniq[coll] || [])]) { const seen = new Set(); for (const x of list) { const v = f.split('.').reduce((o, k) => o?.[k], x), k = key(v ?? null); if (seen.has(k)) throw new Error(`E11000 duplicate key error: ${f} ${line(v ?? null)} exists already`); seen.add(k); } } };
    const test = q => { const Q = new M.Query(q || {}, opt); return x => Q.test(x); };
    if (m === 'find' || m === 'findOne') { let cur = M.find(copy(docs), a[0] || {}, noId(a[1]), opt), count = false; for (const [n, x] of chain) { if (['sort', 'skip', 'limit'].includes(n)) cur = cur[n](x[0]); else if (n === 'count') count = true; else if (n !== 'toArray') throw new Error(`This page doesn’t know .${n}() after find(). It knows sort, skip, limit and count.`); } const r = cur.all().map(x => tidy(x, a[1] ? Object.keys(a[1]) : [])); return count ? { value: r.length } : m === 'findOne' ? { value: r[0] ?? null } : { docs: r }; }
    if (m === 'aggregate') { if (!Array.isArray(a[0])) throw new Error('aggregate() takes a list of stages in square brackets.'); for (const st of a[0]) { const k = isObj(st) ? Object.keys(st) : []; if (k.length !== 1 || k[0][0] !== '$') throw new Error(`Each stage is an object with one name that starts with $. This one has ${k.length ? k.join(', ') : 'none'}.`); } return { docs: aggregate(M, copy(docs), a[0].flatMap(like), opt, d.c) }; }
    if (m === 'countDocuments') return { value: docs.filter(test(a[0])).length };
    if (m === 'distinct') { const seen = new Map(); for (const x of docs.filter(test(a[1]))) { let v = [x]; for (const k of a[0].split('.')) v = v.flat().map(o => o?.[k]).filter(o => o !== undefined); for (const y of v.flat()) seen.set(key(y), y); } const r = [...seen.values()]; return { value: r.sort((x, y) => x === null ? -1 : y === null ? 1 : x < y ? -1 : x > y ? 1 : 0) }; }
    d.c[coll] ||= docs;
    if (m === 'insertOne' || m === 'insertMany') { const list = m === 'insertOne' ? [a[0]] : a[0]; if (!Array.isArray(list) || !list.every(isObj)) throw new Error(m === 'insertOne' ? 'insertOne() takes one document in { }.' : 'insertMany() takes a list of documents in [ ].'); const add = list.map(x => ({ _id: newId(), ...copy(x) })), next = [...docs, ...add]; check(next); d.c[coll] = next; return { value: m === 'insertOne' ? { acknowledged: true, insertedId: add[0]._id } : { acknowledged: true, insertedIds: Object.fromEntries(add.map((x, i) => [i, x._id])) } }; }
    if (m === 'createIndex') { const f = Object.keys(a[0] || {}); if (!f.length) throw new Error('Say which field: createIndex({ email: 1 }).'); if (a[1]?.unique) { if (f.length > 1) throw new Error('On this page a unique index takes one field.'); d.uniq[coll] = [...(d.uniq[coll] || []), f[0]]; try { check(); } catch (e) { d.uniq[coll].pop(); throw e; } } return { value: Object.entries(a[0]).map(x => x.join('_')).join('_') }; }
    if (!isObj(a[0])) throw new Error(`${m}() needs a filter first. Use {} only if you really mean every document.`);
    if (m === 'deleteOne' || m === 'deleteMany') { const f = test(a[0]); let n = 0; d.c[coll] = docs.filter(x => !(f(x) && (m === 'deleteMany' || !n) && ++n)); return { value: { acknowledged: true, deletedCount: n } }; }
    const up = a[1], o = a[2] || {}, plain = isObj(up) && !Object.keys(up).some(k => k[0] === '$');
    if (m === 'replaceOne') { if (!plain) throw new Error('replaceOne() takes a whole new document, without $set.'); } else if (plain || !(isObj(up) || Array.isArray(up))) throw new Error('Update document requires atomic operators, such as $set.');
    const f = test(a[0]), hit = docs.map((x, i) => f(x) ? i : -1).filter(i => i >= 0).slice(0, m === 'updateMany' ? undefined : 1), next = docs.map(copy); let changed = 0, newDoc = null;
    const apply = x => { const before = key(x); if (m === 'replaceOne') { const r = { _id: x._id, ...copy(up) }; return [r, key(r) !== before]; }
      const u = isObj(up) ? Object.fromEntries(Object.entries(up).filter(([k]) => k !== '$setOnInsert')) : up; const list = [x]; if (!isObj(u) || Object.keys(u).length) M.updateOne(list, {}, positional(u, a[0], x), { arrayFilters: o.arrayFilters || [], ...(o.arrayFilters ? {} : {}) }, opt); return [list[0], key(list[0]) !== before]; };
    const old = hit.length ? copy(next[hit[0]]) : null;
    for (const i of hit) { const [r, c] = apply(next[i]); next[i] = r; if (c) changed++; newDoc = r; }
    let upId; if (!hit.length && o.upsert) { const base = {}; for (const [k, v] of Object.entries(a[0])) if (k[0] !== '$' && !(isObj(v) && Object.keys(v)[0]?.[0] === '$')) { if (k.includes('.')) M.updateOne([base], {}, { $set: { [k]: v } }); else base[k] = copy(v); } const seed = { _id: base._id ?? newId(), ...base }; if (up.$setOnInsert) M.updateOne([seed], {}, { $set: up.$setOnInsert }); const [r] = apply(seed); upId = r._id; next.push(r); newDoc = r; }
    check(next); d.c[coll] = next;
    if (m === 'findOneAndUpdate') return { value: o.returnDocument === 'after' || o.returnNewDocument ? newDoc : old };
    return { value: { acknowledged: true, insertedId: upId ?? null, matchedCount: hit.length, modifiedCount: changed, upsertedCount: upId === undefined ? 0 : 1 } };
  };
  /* items.$.qty: the place that the filter found */
  const positional = (u, q, x) => { if (!isObj(u) || !Object.values(u).some(v => isObj(v) && Object.keys(v).some(k => /\.\$(\.|$)/.test(k)))) return u; return Object.fromEntries(Object.entries(u).map(([op, v]) => [op, isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, y]) => { const at = k.indexOf('.$'); if (!/\.\$(\.|$)/.test(k)) return [k, y]; const arr = k.slice(0, at), list = arr.split('.').reduce((s, p) => s?.[p], x) || [], conds = Object.entries(q).filter(([f]) => f === arr || f.startsWith(arr + '.')); const i = list.findIndex(e => conds.every(([f, c]) => new root.mingo.Query(f === arr ? { v: isObj(c) && c.$elemMatch ? { $elemMatch: c.$elemMatch } : c } : { ['v.' + f.slice(arr.length + 1)]: c }).test({ v: [e] }))); if (i < 0) throw new Error('The positional operator did not find the match needed from the query.'); return [`${arr}.${i}${k.slice(at + 2)}`, y]; })) : v])); };

  /* ---- printing, the way mongosh does ---- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const q = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  const name = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k);
  const num = n => Number.isInteger(n) ? String(n) : String(+n.toFixed(4));
  const line = v => v === null || v === undefined ? 'null' : typeof v === 'string' ? q(v) : typeof v === 'number' ? num(v) : v instanceof Date ? `ISODate('${v.toISOString().replace('T00:00:00.000Z', '')}')` : v instanceof Oid ? `ObjectId('${v.id}')` : v instanceof RegExp ? String(v) : Array.isArray(v) ? v.length ? `[ ${v.map(line).join(', ')} ]` : '[]' : typeof v === 'object' ? Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${name(k)}: ${line(x)}`).join(', ')} }` : '{}' : String(v);
  const show = (v, pad = '', W = 72) => { const one = line(v); if (one.length + pad.length <= W || !(Array.isArray(v) || isObj(v))) return one; const p = pad + '  '; return Array.isArray(v) ? `[\n${v.map(x => p + show(x, p, W)).join(',\n')}\n${pad}]` : `{\n${Object.entries(v).map(([k, x]) => `${p}${name(k)}: ${show(x, p, W)}`).join(',\n')}\n${pad}}`; };
  const TINT = /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\/(?:[^/\\\n ]|\\.)+\/[a-z]*)|(\$[a-zA-Z]+(?=\s*:))|\b(true|false|null|new|db)\b|(?<![\w$])(-?\d+(?:\.\d+)?)\b/g;
  const tint = s => { let o = '', at = 0; for (const m of s.matchAll(TINT)) { o += esc(s.slice(at, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : m[3] || m[4] ? 'k' : 'd'}">${esc(m[0])}</span>`; at = m.index + m[0].length; } return o + esc(s.slice(at)); };
  const html = r => r.map(x => x.docs ? `${x.docs.length ? `<pre class="docs" tabindex="0">${tint(x.docs.slice(0, 50).map(v => show(v)).join('\n'))}</pre>` : ''}<p class="cnt">${x.docs.length} document${x.docs.length === 1 ? '' : 's'}${x.docs.length > 50 ? ', first 50 shown' : ''}</p>` : x.value?.acknowledged ? `<pre class="docs w" tabindex="0">${tint(line(x.value))}</pre>` : `<pre class="docs" tabindex="0">${tint(show(x.value))}</pre>`).join('');

  /* ---- checking an answer ---- */
  const round = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v === undefined ? null : Array.isArray(v) ? v.map(round) : isObj(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x < y ? -1 : 1).map(([k, x]) => [k, round(x)])) : v;
  const norm = r => r.docs ? r.docs.map(x => key(round(x))) : [key(round(r.value))];
  const same = (a, b, order) => { if (!a || !b || !!a.docs !== !!b.docs) return false; const x = norm(a), y = norm(b); if (!order) { x.sort(); y.sort(); } return x.join('\n') === y.join('\n'); };
  /* the sorted field keeps its order; equal values may swap */
  const inOrder = (a, b, by) => !by || (a.docs || []).map(x => key(round(by.split('.').reduce((o, k) => o?.[k], x)))).join('\n') === (b.docs || []).map(x => key(round(by.split('.').reduce((o, k) => o?.[k], x)))).join('\n');
  const grade = (M, src, t) => {
    const go = (s, set) => { const d = open(M, set), r = run(d, s); return t.state ? run(d, t.state).at(-1) : r.at(-1); };
    const got = go(src, 0), want = go(t.sol, 0); if (!got) return { ok: false, text: 'Write a statement that starts with db.' };
    const fields = r => [...new Set((r.docs || [r.value]).flatMap(x => isObj(x) ? Object.keys(x) : []))].sort().join(', ');
    if (!same(got, want) || !inOrder(got, want, t.order)) return { ok: false, got, text: t.state ? 'The documents don’t end up right. Check which ones your statement touches, and how.' : !!got.docs !== !!want.docs ? `This needs ${want.docs ? 'a list of documents, from find() or aggregate()' : 'a single value'}.` : got.docs && got.docs.length !== want.docs.length ? `This should give ${want.docs.length} document${want.docs.length === 1 ? '' : 's'}. Yours gives ${got.docs.length}.` : fields(got) !== fields(want) ? `The fields should be: ${fields(want)}. Yours are: ${fields(got) || 'none'}.` : 'The fields are right, but a value or the order is different.' };
    let hidden = false; try { const g = go(src, 1), w = go(t.sol, 1); hidden = same(g, w) && inOrder(g, w, t.order); } catch { /* counts as wrong */ }
    return hidden ? { ok: true, got } : { ok: false, got, text: 'Right for these documents, but wrong on a second, hidden set. Think about ties, missing fields and empty arrays.' };
  };
  root.MDB = { DATA, Oid, boot, open, run, parse, exec, grade, same, tint, html, show, line, esc, key, isObj };
})(globalThis);
