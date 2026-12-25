/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { build, esc, readTask as kitTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './db.js';

const dir = new URL('./', import.meta.url), Q = globalThis.SQLG;
globalThis.window ||= globalThis;
const init = createRequire(import.meta.url)('./sql-asm.js');
export const L = await init();
const { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];

const readTask = (b, file) => { const t = kitTask(b, file); if (t.order) t.order = t.order.split(',').map(Number); return t; };
const run = (sql, set = 0) => { const d = Q.open(L, set); try { return Q.run(d, sql); } finally { d.close(); } };
const box = (b, attr, out) => boxHtml(b.label, Q.tint(b.text), out, attr);
const code = {
  /* runs here and in the reader's browser; the result is part of the page */
  sql: (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); let r; try { r = run(b.text); } catch (e) { throw new Error(`${c.id}: ${b.label}: ${e.message}`); } return box(b, ' data-run', Q.html(r)); },
  /* must fail */
  'sql!': (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); let r; try { r = run(b.text); } catch (e) { return box(b, ' data-run', `<p class="msg bad">${esc(e.message)}</p>`); } throw new Error(`${c.id}: ${b.label} should fail, gave ${JSON.stringify(r)}`); },
  /* only this page's database: SQLite words that other databases don't have */
  sqlite: (b, c, n) => code.sql(b, c, n),
  /* shown, not run: other databases */
  show: b => box(b, '', ''),
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); for (const s of [0, 1]) { const g = Q.grade(L, t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); }
    return taskHtml(t, Q.tint); },
};
const show = run((Q.TABLES.match(/CREATE TABLE \w+/g)).map(t => `SELECT * FROM ${t.slice(13)};`).join('\n'));
const bar = `<p class="tablebar"><button type="button" data-tables>See all tables</button></p><dialog id="tables" aria-labelledby="th"><div class="dh"><h2 id="th">The practice tables</h2><form method="dialog"><button>Close</button></form></div><div class="tabs">${Q.TABLES.match(/CREATE TABLE \w+/g).map((t, i) => `<div><h3>${t.slice(13)}</h3>${Q.html([show[i]])}</div>`).join('')}</div></dialog>`;
const res = await build({ dir, guide, code, bar, check: process.argv.includes('--check') });
export const { chapters, total, pages } = res;
