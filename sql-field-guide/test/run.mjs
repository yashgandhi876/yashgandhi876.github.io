/* Checks the guide without a browser. Run: node test/run.mjs
   Always: pages are up to date, tasks accept their solution and refuse wrong ones, internal links work.
   With MYSQL="mysql -uroot -S /path.sock" and PG="psql -h … -U postgres": every query also gives the same rows there. */
import { execFileSync } from 'node:child_process'; import { readFileSync, readdirSync } from 'node:fs';
process.argv.push('--check'); const { blocks, tasks, L, pages } = await import('../build.mjs'); const Q = globalThis.SQLG;
let n = 0, bad = 0; const ok = (name, good, why = '') => { n++; if (!good) { bad++; console.log('✗', name, String(why).slice(0, 700)); } };

/* answers that look right but aren't */
const wrong = { 't-idle': 'SELECT name FROM departments WHERE id NOT IN (SELECT dept_id FROM employees)', 't-second': 'SELECT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1', 't-topdept': 'SELECT dept_id, name, MAX(salary) FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id', 't-spend': "SELECT c.name, SUM(o.total) FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' GROUP BY c.id", 't-cheap': 'SELECT name, price FROM products ORDER BY price DESC LIMIT 2', 't-cancel': 'DELETE FROM order_items', 't-never': "SELECT DISTINCT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status <> 'paid'", 't-p2nd': 'SELECT name FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1' };
for (const t of tasks) { ok(t.id + ' solution', Q.grade(L, t.sol, t).ok); const g = Q.grade(L, wrong[t.id] || (t.state ? 'SELECT 1' : 'SELECT 1, 2, 3, 4, 5'), t); ok(t.id + ' refuses a wrong answer', !g.ok); }
ok('unused wrong answers', Object.keys(wrong).every(k => tasks.some(t => t.id === k)));

/* links and ids */
const dir = new URL('../', import.meta.url), html = Object.fromEntries(pages.map(p => [p + '.html', readFileSync(new URL(p + '.html', dir), 'utf8')]));
for (const [f, s] of Object.entries(html)) { const ids = [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); ok(f + ' ids are unique', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i)); for (const [, h] of s.matchAll(/href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/|style)/.test(h)) continue; const [p, a] = h.replace(/^\.\//, '').split('#'), to = p || f; if (!to.endsWith('.html')) continue; ok(`${f} → ${h}`, html[to] && (!a || html[to].includes(` id="${a}"`))); } }

/* other databases */
const norm = v => v === 'NULL' || v === '\\N' ? 'NULL' : /^-?\d+(\.\d+)?$/.test(v) ? String(Math.round(+v * 100) / 100) : v;
const DB = {
  MYSQL: { args: q => ['--batch', '--skip-column-names', '-e', q], pre: 'DROP DATABASE IF EXISTS guide; CREATE DATABASE guide; USE guide; ', use: 'USE guide; ' },
  PG: { args: q => ['-q', '-t', '-A', '-F', '\t', '-P', 'null=NULL', '-v', 'ON_ERROR_STOP=1', '-c', q], pre: "DROP SCHEMA IF EXISTS guide CASCADE; CREATE SCHEMA guide; CREATE FUNCTION year(d date) RETURNS int LANGUAGE sql AS 'SELECT extract(year from d)::int'; CREATE FUNCTION month(d date) RETURNS int LANGUAGE sql AS 'SELECT extract(month from d)::int'; CREATE FUNCTION datediff(a date, b date) RETURNS int LANGUAGE sql AS 'SELECT a - b'; ", use: '' },
};
const SKIP = { MYSQL: { 't-dupes': 'needs one more level of brackets, as the page says' }, PG: {} };
for (const [name, db] of Object.entries(DB)) { if (!process.env[name]) { console.log(`${name} not set: skipped`); continue; }
  const [cmd, ...base] = process.env[name].split(' '), call = q => execFileSync(cmd, [...base, ...db.args(q)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PGOPTIONS: '-c search_path=guide' } }); let at = -1; const load = set => { call(db.pre + Q.TABLES + Q.ROWS[set]); at = set; };
  const both = (id, sql, state, set) => { if (SKIP[name][id]) return; const d = Q.open(L, set); let want; try { const r = Q.run(d, sql); want = state ? Q.run(d, state) : r.filter(x => x.columns); } finally { d.close(); } want = want.flatMap(r => r.values.map(v => v.map(x => norm(x === null ? 'NULL' : String(x))).join('|')));
    if (at !== set) load(set); try { const got = call(db.use + sql + (state ? ';' + state : '')).split('\n').filter(l => l !== '').map(l => l.split('\t').map(norm).join('|')); ok(`${name} ${id} rows ${set}`, got.slice().sort().join('\n') === want.slice().sort().join('\n'), `\n${got.join('\n')}\n— page:\n${want.join('\n')}`); } catch (e) { ok(`${name} ${id}`, false, e.stderr || e.message); } if (!/^\s*(select|with)/i.test(sql)) at = -1; };
  for (const b of blocks) { if (b.lang === 'sqlite') continue; if (b.lang === 'sql!') { load(0); let failed = false; try { call(db.use + b.text); } catch { failed = true; } ok(`${name} ${b.label} fails`, failed); at = -1; continue; } both(`${b.file}: ${b.label}`, b.text, '', 0); }
  for (const t of tasks) for (const set of [0, 1]) both(t.id, t.sol, t.state, set); }
console.log(bad ? `${bad} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad ? 1 : 0);
