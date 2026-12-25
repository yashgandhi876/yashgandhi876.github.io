/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). Every ```java example and every solution runs here in the small Java of the page; test/run.mjs runs them again in a real Java, with the ```real ones. */
import { build, esc, inline } from '../guide-kit/kit.mjs';
import { blocks } from '../guide-kit/java/blocks.mjs';

const dir = new URL('./', import.meta.url), check = process.argv.includes('--check');
for (const f of ['java', 'javalib', 'judge', 'lab']) await import(`../guide-kit/java/${f}.js`);
const { JUDGE, LAB } = globalThis, { guide } = await import('./guide.mjs'), parts = blocks(JUDGE, LAB, false);
export const examples = parts.examples, problems = parts.problems, wrong = [];

const split = (b, c) => { const i = b.text.indexOf('\n===\n'); if (i < 0) throw new Error(`${c.id}, ${b.label}: needs === and what it prints`); return [b.text.slice(0, i), b.text.slice(i + 5) + '\n']; };
const box = (label, src, out, cls = '', tag = '') => `<div class="box${cls}"${cls ? '' : ' data-run'}><div class="lbl"><span>${inline(label)}</span>${tag && `<i class="tag">${tag}</i>`}</div><pre class="java" tabindex="0">${LAB.tint(src)}</pre>${out ? `<div class="out">${LAB.printed({ out })}</div>` : ''}</div>`;
/* ```java label: runs in the page. Then === and what it prints */
const java = (b, c, n) => { const [src, want] = split(b, c), r = JUDGE.print('java', src); n.run++; if (r.err || r.out.trimEnd() !== want.trimEnd()) throw new Error(`${c.id}, ${b.label}: ${r.err || 'prints\n' + r.out}`); examples.push({ file: c.id, label: b.label, java: src, out: r.out }); return box(b.label, src, r.out); };
/* ```real label: needs a real Java (threads, files, …). ```java25: needs Java 25. ```bad: must not compile */
const real = (b, c) => { const [src, out] = split(b, c); examples.push({ file: c.id, label: b.label, java: src, out }); return box(b.label, src, out, ' real', 'Run on a real Java 21'); };
const java25 = (b, c) => { const [src, out] = split(b, c); return box(b.label, src, out, ' real', 'Needs a newer Java'); };
const bad = (b, c) => { wrong.push({ file: c.id, label: b.label, java: b.text }); return box(b.label, b.text, '', ' bad', 'Does not compile'); };
const sh = b => `<div class="box"><div class="lbl"><span>${inline(b.label)}</span></div><pre tabindex="0">${esc(b.text).replace(/((?:^|\s)#.*)$/gm, '<span class="c">$1</span>')}</pre></div>`;
const flow = b => `<ol class="flow">${b.text.split('\n').map(x => { const [, a, t] = /^([^:]+): ?(.*)$/.exec(x); return `<li><b>${esc(a)}</b><span>${inline(t)}</span></li>`; }).join('')}</ol>`;
const tree = b => { let html = '', depth = 0; for (const t of b.text.split('\n')) { const d = /^-+/.exec(t)[0].length, [name, note] = t.slice(d + 1).split(/: (.*)/s); html += d > depth ? '<ul>'.repeat(d - depth) : '</li>' + '</ul></li>'.repeat(depth - d); html += `<li><b>${inline(name)}</b>${note ? ` <span>${inline(note)}</span>` : ''}`; depth = d; } return `<div class="ktree">${html}${'</li></ul>'.repeat(depth)}</div>`; };
/* ```guess title: code, === and quiz options (* right, - wrong) and > why. The right answer must be what the code prints. guessreal: only a real Java gets it right, so there is no Run button */
const guess = (b, c, n, only = false) => { const [src, rest] = split(b, c), L = rest.trimEnd().split('\n'), why = L.at(-1).slice(2), opts = L.slice(0, -1), right = opts.find(l => l[0] === '*').slice(2), r = only ? { out: right + '\n' } : JUDGE.print('java', src); if (r.err || r.out.trimEnd() !== right) throw new Error(`${c.id}, ${b.label}: ${r.err || r.out}`); n.quiz++; examples.push({ file: c.id, label: b.label, java: src, out: r.out }); const at = [...b.label].reduce((h, x) => h * 31 + x.charCodeAt(0) >>> 0, 7) % opts.length, list = [...opts.slice(1)]; list.splice(at, 0, opts[0]);
  return `<div class="quiz guess" data-quiz="g-${b.label.toLowerCase().replace(/[^a-z]+/g, '-')}"><p class="qz">${inline(b.label)}</p><div class="box${only ? ' real' : ''}"${only ? '' : ' data-run'}><div class="lbl"><span>What does it print?</span></div><pre class="java" tabindex="0">${LAB.tint(src)}</pre><div class="out">${LAB.printed(r)}</div></div><div class="opts">${list.map(l => `<button type="button" data-ok="${l[0] === '*' ? 1 : 0}" data-why="${esc(inline(why))}"><code>${esc(l.slice(2))}</code></button>`).join('')}</div><p class="why" role="status" hidden></p></div>`; };
const res = await build({ dir, guide, code: { java, real, java25, bad, sh, flow, tree, guess, guessreal: (b, c, n) => guess(b, c, n, true), problem: parts.problem }, check });
export const { chapters, total, pages } = res;
