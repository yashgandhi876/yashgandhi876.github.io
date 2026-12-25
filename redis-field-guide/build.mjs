/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). The replies on the pages come from redis.js; test/run.mjs compares them with a real server. */
import { build, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './redis.js';
import './lua.js';

const dir = new URL('./', import.meta.url), R = globalThis.RDS, { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];
const code = {
  redis: (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); return boxHtml(b.label, R.tint(b.text), R.html(R.run(b.text).out), ' data-run'); }, /* runs in the page */
  show: b => boxHtml(b.label, R.tint(b.text)), /* only shown */
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); const g = R.grade(t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); return taskHtml(t, R.tint); },
};
const res = await build({ dir, guide, code, check: process.argv.includes('--check') });
export const { chapters, total, pages } = res;
