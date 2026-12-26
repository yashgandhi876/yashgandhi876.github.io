/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). Every ```java example and every solution runs here in the small Java of the page; test/run.mjs runs them again in a real Java. */
import { build, esc, inline } from '../guide-kit/kit.mjs';
import { blocks } from '../guide-kit/java/blocks.mjs';
import { system, sequence } from './draw.mjs';

const dir = new URL('./', import.meta.url), check = process.argv.includes('--check');
for (const f of ['java', 'javalib', 'judge', 'lab']) await import(`../guide-kit/java/${f}.js`);
await import('./practice.js');
const { JUDGE, LAB, PRACTICE } = globalThis, { guide } = await import('./guide.mjs'), parts = blocks(JUDGE, LAB, false);
export const examples = parts.examples, problems = parts.problems, wrong = [], checks = [];

/* ```java label: runs in the page. Then === and what it prints */
const java = (b, c, n) => { const i = b.text.indexOf('\n===\n'); if (i < 0) throw new Error(`${c.id}, ${b.label}: needs === and what it prints`); const src = b.text.slice(0, i), want = b.text.slice(i + 5), r = JUDGE.print('java', src); n.run++; if (r.err || r.out.trimEnd() !== want.trimEnd()) throw new Error(`${c.id}, ${b.label}: ${r.err || 'prints\n' + r.out}`); examples.push({ file: c.id, label: b.label, java: src, out: r.out });
  return `<div class="box" data-run><div class="lbl"><span>${inline(b.label)}</span></div><pre class="java" tabindex="0">${LAB.tint(src)}</pre><div class="out">${LAB.printed(r)}</div></div>`; };
const show = b => `<div class="box"><div class="lbl"><span>${inline(b.label)}</span></div><pre tabindex="0">${esc(b.text).replace(/((?:^|\s)#.*)$/gm, '<span class="c">$1</span>')}</pre></div>`;
const flow = b => `<ol class="flow">${b.text.split('\n').map(x => { const [, a, t] = /^([^:]+): ?(.*)$/.exec(x); return `<li><b>${esc(a)}</b><span>${inline(t)}</span></li>`; }).join('')}</ol>`;
/* ```card title: lines "Name: text", for a design on one card */
const card = b => `<div class="dcard"><h3>${inline(b.label)}</h3><dl>${b.text.split('\n').map(x => { const [, a, t] = /^([^:]+): (.+)$/.exec(x); return `<dt>${esc(a)}</dt><dd>${inline(t)}</dd>`; }).join('')}</dl></div>`;

const used = new Set(), exercise = (kind, b, c, n, T) => { const id = `x-${T.id}`; if (used.has(id)) throw new Error('id used twice: ' + id); used.add(id); n.tasks++; T.id = id; T.kind = kind; checks.push({ ...T, file: c.id });
  return `<div class="exer" id="${id}"><p class="tq"><b>Try it</b> ${inline(T.q)}</p><script type="application/json">${JSON.stringify(T).replace(/</g, '\\u003c')}</script><noscript><p>This exercise needs JavaScript.</p></noscript></div>`; };
const label = (b, c) => { const m = /^(\w+) \| (.+)$/.exec(b.label); if (!m) throw new Error(`${c.id}: needs "id | question": ${b.label}`); return { id: m[1], q: m[2] }; };
/* ```sort id | question: lines "thing => right box | why" */
const sort = (b, c, n) => { const T = label(b, c), rows = b.text.split('\n').map(l => { const m = /^(.+?) => (.+?) \| (.+)$/.exec(l); if (!m) throw new Error(`${c.id}: ${l}`); return { t: inline(m[1]), a: m[2], why: inline(m[3]) }; }); T.rows = rows; T.boxes = [...new Set(rows.map(r => r.a))].sort(); if (T.boxes.length < 2) throw new Error(T.id + ': one box only'); return exercise('sort', b, c, n, T); };
/* ```guess id | question: answer: a number, unit:, within: factor (2 means half to double), hint:, after: */
const guess = (b, c, n) => { const T = label(b, c); for (const l of b.text.split('\n')) { const m = /^(answer|unit|within|hint|after): (.+)$/.exec(l); if (!m) throw new Error(`${c.id}: ${l}`); T[m[1]] = /answer|within/.test(m[1]) ? +m[2] : m[2]; } for (const k of ['answer', 'unit', 'within', 'hint', 'after']) if (!T[k]) throw new Error(`${T.id}: no ${k}`); return exercise('guess', b, c, n, T); };
/* ```order id | question: the lines in the right order, "step | why it is here" */
const order = (b, c, n) => { const T = label(b, c); T.rows = b.text.split('\n').map(l => { const [t, why] = l.split(' | '); if (!why) throw new Error(`${c.id}: ${l}`); return { t: inline(t), why: inline(why) }; }); return exercise('order', b, c, n, T); };

const res = await build({ dir, guide, code: { java, show, flow, card, sort, guess, order, sys: (b, c) => system(b, c.id), seq: (b, c) => sequence(b, c.id), problem: parts.problem }, check });
if (!PRACTICE) throw new Error('practice.js did not load');
export const { chapters, total, pages } = res;
