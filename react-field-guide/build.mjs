/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare).
   What an app shows before you press Run comes from content/out.json: node test/run.mjs --write makes it. */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build, esc, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './tint.js';

const dir = new URL('./', import.meta.url), T = globalThis.RCT, at = new URL('content/out.json', dir);
const { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [], out = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) : {};
export const key = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
let missing = 0;
const before = b => { const o = out[key(b.text)]; if (!o) { missing++; return ''; } return o.err ? `<p class="msg bad">${esc(o.err)}</p>` : `<div class="shot" inert>${o.html}</div>${o.logs?.length || o.warns?.length ? `<div class="slog">${(o.logs || []).map(l => `<p>${esc(l)}</p>`).join('')}${(o.warns || []).map(l => `<p class="warn">React warns: ${esc(l)}</p>`).join('')}</div>` : ''}`; };
const app = kind => (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id, kind }); return boxHtml(b.label, T.tint(b.text), before(b), ' data-run'); };
const code = {
  jsx: app(''), /* a running app */
  'jsx!': app('fails'), /* must fail */
  'jsx?': app('warns'), /* runs, and React warns */
  show: b => boxHtml(b.label, T.tint(b.text)), /* only shown */
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (!t.test || !t.start) throw new Error(`${t.id} needs test: and start:`); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); return taskHtml(t, T.tint); },
};
const res = await build({ dir, guide, code, check: process.argv.includes('--check') });
if (missing) console.log(`${missing} apps have no picture yet: run node test/run.mjs --write`);
export const { chapters, total, pages } = res;
