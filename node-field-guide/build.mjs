/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare).
   The output on the pages comes from real Node, in content/out.json: node test/run.mjs --write makes it. */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build, esc, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './tint.js';
import './practice.js';

const dir = new URL('./', import.meta.url), T = globalThis.NDT, at = new URL('content/out.json', dir);
const { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [], out = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) : {};
export const key = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
let missing = 0;
const before = b => { const rows = out[key(b.text)]; if (!rows) { missing++; return ''; } return globalThis.NDP.html({ rows }); };
const block = kind => (b, c, n) => { if (kind === 'node') n.run++; blocks.push({ ...b, file: c.id, kind }); return boxHtml(b.label, T.tint(b.text), before(b), kind === 'node' ? ' data-run' : ''); };
const code = {
  node: block('node'), /* runs in the page and in real Node, with the same result */
  real: block('real'), /* real Node only, not in the page */
  show: b => boxHtml(b.label, T.tint(b.text)), /* only shown */
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (!t.test || !t.start) throw new Error(`${t.id} needs test: and start:`); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); return taskHtml(t, T.tint); },
};
const res = await build({ dir, guide, code, check: process.argv.includes('--check') });
if (missing) console.log(`${missing} blocks have no output yet: run node test/run.mjs --write`);
export const { chapters, total, pages } = res;
