/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare).
   What the examples print comes from content/out.json: node test/run.mjs --write runs them in Node and in the real TypeScript compiler. */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build, esc, inline } from '../guide-kit/kit.mjs';
import './runner.js';

const dir = new URL('./', import.meta.url), at = new URL('content/out.json', dir), { tint, html } = globalThis.JSRUN;
const { guide } = await import('./guide.mjs');
export const boxes = [], tasks = [], out = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) : {}, key = (lang, s) => createHash('sha256').update(lang + s).digest('hex').slice(0, 12);
let missing = 0; const printed = (lang, src) => { const r = out[key(lang, src)]; if (!r) { missing++; return []; } return r; };
const frame = (label, src, res, attr = '') => `<div class="box"${attr}><div class="lbl"><span>${inline(label)}</span></div><pre tabindex="0">${tint(src)}</pre><div class="out">${res}</div></div>`;
const live = lang => (b, c, n) => { n.run++; boxes.push({ lang, file: c.id, label: b.label, src: b.text }); return frame(b.label, b.text, html(printed(lang, b.text)), ` data-run data-lang="${lang}"`); };
/* ```dom label: a line html: with the page, then the code */
const cut = (b, c) => { const m = /^html: (.+)\n([\s\S]+)$/.exec(b.text); if (!m) throw new Error(`${c.id}, ${b.label}: needs html:`); return [m[1], m[2]]; };
const dom = (b, c, n) => { const [page, src] = cut(b, c); n.run++; return frame(b.label, src, '', ` data-run data-lang="dom" data-html="${esc(page)}"`); };
/* ```guess title: code, === and options (* right, - wrong; a bar with spaces is a new line) and > why */
const guess = (b, c, n) => { const i = b.text.indexOf('\n===\n'), src = b.text.slice(0, i), L = b.text.slice(i + 5).split('\n'), why = L.at(-1).slice(2), opts = L.slice(0, -1), right = opts.find(l => l[0] === '*').slice(2); n.quiz++; boxes.push({ lang: 'js', file: c.id, label: b.label, src, want: right });
  const at = [...b.label].reduce((h, x) => h * 31 + x.charCodeAt(0) >>> 0, 7) % opts.length, list = opts.filter(l => l[0] !== '*'); list.splice(at, 0, '* ' + right);
  return `<div class="quiz guess" data-quiz="g-${b.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}"><p class="qz">${inline(b.label)}</p>${frame('What does it print?', src, html(printed('js', src)), ' data-run data-lang="js"')}<div class="opts">${list.map(l => `<button type="button" data-ok="${l[0] === '*' ? 1 : 0}" data-why="${esc(inline(why))}"><code>${esc(l.slice(2).split(' | ').join('\n'))}</code></button>`).join('')}</div><p class="why" role="status" hidden></p></div>`; };
/* ```task id | title | easy (js, ts or dom after another bar): text, then hint: after: html: test: lines, start: and sol: */
const task = (b, c, n) => { const [id, title, level, lang = 'js'] = b.label.split(' | '), [rest, sol] = b.text.split(/^sol:\n/m), [head, start] = rest.split(/^start:\n/m); if (!sol || !/^(easy|medium|hard)$/.test(level) || tasks.some(t => t.id === `t-${id}`)) throw new Error(`${c.id}: task ${b.label}`);
  const t = { id: `t-${id}`, q: title, lang, sol: sol.trimEnd(), test: '' }, text = []; if (start) t.start = start.trimEnd();
  for (const l of head.trimEnd().split('\n')) { const m = /^(hint|after|html|test): (.+)$/.exec(l); if (!m) text.push(l); else if (m[1] === 'test') t.test += (t.test && '\n') + m[2]; else t[m[1]] = m[2]; }
  if (!t.test || !t.hint || (lang === 'dom' && !t.html)) throw new Error(`${c.id}: ${id} needs test, hint (and html)`); n.tasks++; tasks.push({ ...t, file: c.id });
  return `<div class="task" id="${t.id}"><p class="tq"><b>${esc(title)} <span class="lv ${level}">${level[0].toUpperCase() + level.slice(1)}</span></b></p>${text.filter(Boolean).map(l => `<p>${inline(l)}</p>`).join('')}<noscript><pre>${tint(t.sol)}</pre></noscript><script type="application/json">${JSON.stringify(t).replace(/</g, '\\u003c')}</script></div>`; };
const show = b => `<div class="box"><div class="lbl"><span>${inline(b.label)}</span></div><pre tabindex="0">${tint(b.text)}</pre></div>`;
const res = await build({ dir, guide, code: { js: live('js'), ts: live('ts'), dom, guess, task, page: show }, check: process.argv.includes('--check') });
if (missing) console.log(`${missing} examples have no output yet: run node test/run.mjs --write`);
export const { chapters, total, pages } = res;
