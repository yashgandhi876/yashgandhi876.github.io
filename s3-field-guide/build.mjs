/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). The output on the pages comes from s3.js; test/run.mjs compares it with the real AWS CLI. */
import { build, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';
import './jmespath.js';
import './s3.js';
import './practice.js';

const dir = new URL('./', import.meta.url), S = globalThis.S3, { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];
const shell = real => (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id, real }); return boxHtml(b.label, S.tint(b.text), S.html(S.run(b.text).out), ' data-run'); };
const rules = (b, c, n) => { n.run++; const r = S.rules(b.text); blocks.push({ ...b, file: c.id, rules: r }); return boxHtml(b.label, S.tint(b.text), S.table(r), ' data-run'); };
const task = mode => (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id);
  if (mode) { t.mode = mode; t.asks = t.test; delete t.test; if (t.state === 'identity') { t.kind = 'identity'; delete t.state; } if (t.given) { t.base = t.given; delete t.given; } }
  const g = mode === 'policy' ? S.gradePolicy(t.sol, t) : mode === 'life' ? S.gradeLife(t.sol, t) : S.grade(t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); tasks.push({ ...t, file: c.id }); return taskHtml(t, S.tint); };
const code = { s3: shell(true) /* runs in the page, the same as the real CLI */, page: shell(false) /* only in the page: waiting, strangers, names that are taken */, policy: rules, life: rules, show: b => boxHtml(b.label, S.tint(b.text)), task: task(), policytask: task('policy'), lifetask: task('life') };
const res = await build({ dir, guide, code, check: process.argv.includes('--check') });
export const { chapters, total, pages } = res;
