/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { build, esc, inline, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './db.js';

const dir = new URL('./', import.meta.url), Q = globalThis.MDB;
vm.runInThisContext(readFileSync(new URL('mingo.js', dir), 'utf8'));
export const M = globalThis.mingo;
const { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];

const run = text => Q.run(Q.open(M), text);
const code = {
  /* runs here and in the reader's browser; the result is part of the page */
  js: (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); let r; try { r = run(b.text); } catch (e) { throw new Error(`${c.id}: ${b.label}: ${e.message}`); } return boxHtml(b.label, Q.tint(b.text), Q.html(r), ' data-run'); },
  /* must fail */
  'js!': (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); let r; try { r = run(b.text); } catch (e) { return boxHtml(b.label, Q.tint(b.text), `<p class="msg bad">${esc(e.message)}</p>`, ' data-run'); } throw new Error(`${c.id}: ${b.label} should fail, gave ${JSON.stringify(r)}`); },
  /* shown, not run */
  show: b => boxHtml(b.label, Q.tint(b.text)),
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); const g = Q.grade(M, t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); return taskHtml(t, Q.tint); },
};
const data = Q.DATA()[0];
const bar = `<p class="tablebar"><button type="button" data-tables>See all collections</button></p><dialog id="tables" aria-labelledby="th"><div class="dh"><h2 id="th">The practice collections</h2><form method="dialog"><button>Close</button></form></div>${Object.entries(data).map(([k, docs]) => `<h3>${k}</h3>${Q.html([{ docs }])}`).join('')}</dialog>`;
const res = await build({ dir, guide, code, bar, check: process.argv.includes('--check') });
export const { chapters, total, pages } = res;
