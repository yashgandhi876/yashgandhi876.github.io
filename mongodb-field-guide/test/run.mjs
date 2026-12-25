/* Checks the guide without a browser. Run: node test/run.mjs
   Always: pages are up to date, tasks accept their solution and refuse wrong ones, internal links work.
   With MONGO="mongodb://…" and the "mongodb" package (NODE_PATH): every statement also gives the same result on that server. It uses and drops the databases "guide_test0" to "guide_test3". */
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
process.argv.push('--check'); const { blocks, tasks, M, pages } = await import('../build.mjs'); const Q = globalThis.MDB;
let n = 0, bad = 0; const ok = (name, good, why = '') => { n++; if (!good) { bad++; console.log('✗', name, String(why).slice(0, 900)); } };

/* answers that look right but aren't */
const wrong = {
  't-r4': 'db.customers.find({ city: { $exists: true } })', 't-n2': "db.orders.find({ 'items.price': { $gte: 300 }, 'items.qty': { $gte: 2 } })", 't-n4': 'db.customers.find({ tags: { $exists: true } }, { _id: 0, name: 1 })', 't-c2': "db.customers.updateMany({ city: 'Pune' }, { $push: { tags: 'x' } })", 't-c5': "db.orders.deleteOne({ status: 'pending' })",
  't-g4': "db.orders.aggregate([ { $match: { status: 'paid' } }, { $unwind: '$items' }, { $group: { _id: '$items.name', money: { $sum: '$total' } } } ])", 't-q1': 'db.employees.aggregate([ { $sort: { salary: -1 } }, { $skip: 1 }, { $limit: 1 }, { $project: { _id: 0, name: 1 } } ])',
  't-q2': "db.employees.aggregate([ { $sort: { salary: -1 } }, { $group: { _id: '$dept', name: { $first: '$name' }, salary: { $first: '$salary' } } }, { $project: { _id: 0, dept: '$_id', name: 1, salary: 1 } } ])",
  't-q4': "db.customers.aggregate([ { $lookup: { from: 'orders', localField: '_id', foreignField: 'customerId', as: 'o' } }, { $match: { o: { $size: 0 } } }, { $project: { _id: 0, name: 1 } } ])",
  't-q5': "db.orders.aggregate([ { $match: { status: { $ne: 'cancelled' } } }, { $unwind: '$items' }, { $group: { _id: '$items.name', packs: { $sum: '$items.qty' } } }, { $sort: { packs: -1 } }, { $limit: 1 } ])",
};
const wrongSeen = [];
for (const t of tasks) { ok(t.id + ' solution', Q.grade(M, t.sol, t).ok); const g = Q.grade(M, wrong[t.id] || 'db.products.find({ _id: 1 }, { name: 1 })', t); ok(t.id + ' refuses a wrong answer', !g.ok); if (wrong[t.id]) wrongSeen.push(`${t.id}: ${g.text}`); }
ok('unused wrong answers', Object.keys(wrong).every(k => tasks.some(t => t.id === k)));

/* mistakes that people type get a message they can use */
for (const [src, want] of [["db.orders.find({ status: paid })", /needs quotes/], ["db.orders.find({ status: 'paid' }", /missing at the end/], ["db.orders.find({ status 'paid' })", /colon/], ["orders.find()", /starts with db/], ["db.orders.find({ total: { $gt: 1 } } { name: 1 })", /comma/], ["db.orders.fnd()", /doesn’t know fnd/], ["db.orders.aggregate({ $match: {} })", /square brackets/], ["db.orders.deleteMany()", /needs a filter/], ["db.orders.find({ name: 'x })", /quote/], ['alert(1)', /starts with db/], ["db.orders.find({ a: alert(1) })", /not a value/], ["db.orders.find({ __proto__: 1 })", null]]) { let m = null; try { Q.run(Q.open(M), src); } catch (e) { m = e.message; } ok('message for ' + src, want ? want.test(m) : true, m); }
ok('no prototype change', ({}).polluted === undefined);

/* links and ids */
const dir = new URL('../', import.meta.url), html = Object.fromEntries(pages.map(p => [p + '.html', readFileSync(new URL(p + '.html', dir), 'utf8')]));
for (const [f, s] of Object.entries(html)) { const ids = [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); ok(f + ' ids are unique', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i)); for (const [, h] of s.matchAll(/href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/|style)/.test(h)) continue; const [p, a] = h.replace(/^\.\//, '').split('#'), to = p || f; if (!to.endsWith('.html')) continue; ok(`${f} → ${h}`, html[to] && (!a || html[to].includes(` id="${a}"`))); } }

/* a real server */
if (!process.env.MONGO) console.log('MONGO not set: skipped'); else {
  const { MongoClient, ObjectId } = createRequire(import.meta.url)('mongodb'), client = await new MongoClient(process.env.MONGO).connect();
  const fix = v => v instanceof Q.Oid ? new ObjectId(v.id) : Array.isArray(v) ? v.map(fix) : Q.isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v;
  const plain = v => v instanceof ObjectId || v instanceof Q.Oid ? 'an ObjectId' : v?._bsontype ? Number(v.toString()) : Array.isArray(v) ? v.map(plain) : Q.isObj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1).map(([k, x]) => [k, plain(x)])) : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
  /* four databases, so the checks run side by side */
  const work = async (db, jobs) => {
  const load = async set => { await db.dropDatabase(); await Promise.all(Object.entries(Q.DATA()[set]).map(([k, d]) => db.collection(k).insertMany(fix(d)))); };
  const exec = async src => { const out = []; for (const { coll, calls } of Q.parse(src)) { const c = db.collection(coll), [[m, a0], ...chain] = calls, a = a0.map(fix);
    if (m === 'find') { let cur = c.find(a[0] || {}, { projection: a[1] }), count = false; for (const [x, y] of chain) if (x === 'count') count = true; else cur = cur[x](fix(y[0])); const r = await cur.toArray(); out.push(count ? { value: r.length } : { docs: r }); }
    else if (m === 'findOne') out.push({ value: await c.findOne(a[0] || {}, { projection: a[1] }) }); else if (m === 'aggregate') out.push({ docs: await c.aggregate(a[0]).toArray() }); else out.push({ value: await c[m](...a) }); } return out; };
  const text = r => (r.docs || [r.value]).map(x => Q.key(plain(x)));
  const compare = async (name, src, set, free) => { let want = [], got; try { want = Q.run(Q.open(M, set), src); } catch (e) { ok(name + ' runs here', false, e.message); return; } await load(set); try { got = await exec(src); } catch (e) { ok(name, false, 'server: ' + e.message); return; }
    for (const g of got) delete g.value?.insertedCount;   /* the driver adds it, the shell doesn't show it */
    want.forEach((w, i) => { const a = text(got[i]), b = text(w); if (free || !/\$sort|\.sort|sortBy/.test(src)) { a.sort(); b.sort(); } if (/upsertedCount/.test(b[0])) { const s = x => x.replace(/\["(insertedId|upsertedId)","[^\]]*\],?/g, '').replace(/,\]/, ']'); a[0] = s(a[0]); b[0] = s(b[0]); } ok(`${name} #${i + 1}`, a.join('\n') === b.join('\n'), `\nserver ${a.join('\n')}\npage   ${b.join('\n')}`); }); };
  for (const j of jobs) if (j.t) await compare(`${j.t.id} rows ${j.set}`, j.t.sol + (j.t.state ? '\n' + j.t.state : ''), j.set, true /* equal values may swap */); else { const b = j; if (b.lang === 'js!') { await load(0); let failed = ''; try { await exec(b.text); } catch (e) { failed = e.message; } ok(`${b.file}: ${b.label} fails on the server`, failed); } else await compare(`${b.file}: ${b.label}`, b.text, 0); }
  await db.dropDatabase(); };
  const jobs = [...blocks, ...tasks.flatMap(t => [0, 1].map(set => ({ t, set })))]; await Promise.all([0, 1, 2, 3].map(k => work(client.db('guide_test' + k), jobs.filter((_, i) => i % 4 === k)))); await client.close();
}
if (process.argv.includes('-v')) console.log(wrongSeen.join('\n'));
console.log(bad ? `${bad} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad ? 1 : 0);
