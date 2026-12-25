/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). The output on the pages comes from box.js, docker.js and kube.js; test/run.mjs compares it with real Docker and real Kubernetes. */
import { readFileSync, writeFileSync } from 'node:fs';
import { build, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';

const dir = new URL('./', import.meta.url), FILES = ['server.js', 'package.json', 'package-lock.json'], check = process.argv.includes('--check');
const shop = `/* Made by build.mjs from content/files: the app in the practice computer. */\nglobalThis.SHOPFILES = ${JSON.stringify(Object.fromEntries(FILES.map(f => [f, readFileSync(new URL(`content/files/${f}`, dir), 'utf8')])), null, 1)};\n`;
if (!check) writeFileSync(new URL('shop.js', dir), shop); else if (readFileSync(new URL('shop.js', dir), 'utf8') !== shop) throw new Error('shop.js is not up to date');
for (const f of ['shop', 'yaml', 'box', 'docker', 'kube', 'lab']) await import(`./${f}.js`);
const L = globalThis.LAB, { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];
const lab = real => (b, c, n) => { n.run++; const { out } = L.run(b.text); blocks.push({ ...b, file: c.id, real, out }); return boxHtml(b.label, L.tint(b.text), L.html(out), ' data-run'); };
const task = (b, c, n) => { n.tasks++; const t = readTask(b, c.id); /* a then: line may stand after start: */ if (t.start) { const m = /\nthen: (.+)$/.exec(t.start); if (m) { t.then = m[1]; t.start = t.start.slice(0, m.index); } } if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); const g = L.grade(t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); tasks.push({ ...t, file: c.id }); return taskHtml(t, L.tint); };
const code = { run: lab(true) /* the same output as real Docker or Kubernetes */, page: lab(false) /* only in the page: long waits, things from outside the cluster */, show: b => boxHtml(b.label, L.tint(b.text)), task };
const res = await build({ dir, guide, code, check });
export const { chapters, total, pages } = res;
