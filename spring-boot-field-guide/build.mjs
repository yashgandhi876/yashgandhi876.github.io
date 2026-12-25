/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). The output on the pages comes from java.js, javalib.js, spring.js, web.js and jpa.js; test/run.mjs compares it with a real Spring Boot. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { build, readTask, taskHtml, boxHtml } from '../guide-kit/kit.mjs';

const dir = new URL('./', import.meta.url), check = process.argv.includes('--check'), names = readdirSync(new URL('content/with/', dir)).sort();
const shared = `/* Made by build.mjs from content/with: the shared classes and rows of the examples. */\nglobalThis.WITH = ${JSON.stringify(Object.fromEntries(names.map(n => [n.replace('.txt', ''), readFileSync(new URL(`content/with/${n}`, dir), 'utf8')])), null, 1)};\n`;
if (!check) writeFileSync(new URL('with.js', dir), shared); else if (readFileSync(new URL('with.js', dir), 'utf8') !== shared) throw new Error('with.js is not up to date');
for (const f of ['with', 'java', 'javalib', 'spring', 'web', 'jpa', 'lab']) await import(`./${f}.js`);
const L = globalThis.LAB, { guide } = await import('./guide.mjs');
export const blocks = [], tasks = [];
const lab = real => (b, c, n) => { n.run++; const { out } = L.run(b.text), e = out.find(o => o.kind === 'error'); if (e) throw new Error(`${c.id}, ${b.label}: ${e.body}`); blocks.push({ ...b, file: c.id, real, out }); return boxHtml(b.label, L.tint(b.text), L.html(out), ' data-run'); };
/* after check: stands code that is added to the answer before it runs */
const task = (b, c, n) => { n.tasks++; const m = /^check:\n([\s\S]*)$/m.exec(b.text), t = readTask(m ? { ...b, text: b.text.slice(0, m.index) } : b, c.id); if (m) t.check = m[1].trimEnd(); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); const g = L.grade(t.sol, t), s = t.start && L.grade(t.start, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); if (s?.ok) throw new Error(`${t.id}: the start is already right`); tasks.push({ ...t, file: c.id, out: g.got }); return taskHtml(t, L.tint); };
const code = { run: lab(true) /* the same output as the real Spring Boot */, page: lab(false) /* only in the page */, show: b => boxHtml(b.label, L.tint(b.text)), task };
const bar = `<p class="tablebar"><button type="button" data-tables>See the shared classes</button></p><dialog id="tables" aria-labelledby="th"><div class="dh"><h2 id="th">Shared classes</h2><form method="dialog"><button>Close</button></form></div><p>Boxes that begin with <code>=== with books</code> or <code>=== with bank</code> also contain these classes and rows. To save space, the examples leave out imports, and often <code>private</code>.</p>${names.map(n => `<h3>with ${n.replace('.txt', '')}</h3><pre tabindex="0">${L.tint(readFileSync(new URL(`content/with/${n}`, dir), 'utf8').trimEnd())}</pre>`).join('')}</dialog>`;
const res = await build({ dir, guide, code, bar, check });
export const { chapters, total, pages } = res;
