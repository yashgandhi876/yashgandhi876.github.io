/* Turns content/ into index.html. Run: node build.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import './runner.js';
import './data.js';
const V = '1', dir = new URL('./', import.meta.url), read = p => readFileSync(new URL(p, dir), 'utf8');
const { esc, tint } = globalThis.JSRUN, { PUZZLES, TASKS } = globalThis.JSFG;
const inline = s => s.split(/(`[^`]+`)/).map(p => p[0] === '`' && p.length > 1 ? `<code>${esc(p.slice(1, -1))}</code>` : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>')).join('');
/* ```js is code the reader can run; ```page is browser code that is only shown */
const codeBox = (label, lang, code) => `<div class="code"${lang === 'js' ? ' data-run' : ''}><div class="lbl"><span>${esc(label)}</span></div><pre tabindex="0">${tint(code)}</pre></div>`;
const NOTES = { '> ': ['tip', 'Remember'], '! ': ['tip warn', 'Watch out'], '~ ': ['tip say', 'Say it in an interview'] };
const toc = [], demos = []; let nq = 0, nhot = 0, chapters = 0, nrun = 0;

function page(text) {
  const L = text.split('\n'), out = []; let i = 0, open = '';
  const cells = l => l.split('|').slice(1, -1).map(x => inline(x.trim()));
  const list = (test, tag) => { const r = []; while (test.test(L[i] ?? '')) r.push(`<li>${inline(L[i++].replace(test, ''))}</li>`); out.push(`<${tag}>${r.join('')}</${tag}>`); };
  while (i < L.length) { const l = L[i]; let m;
    if ((m = l.match(/^@part (.+)$/))) { toc.push([null, m[1]]); i++; }
    else if ((m = l.match(/^@chapter (\w+) \| (.+?) \| (.+)$/))) { chapters++; out.push(open, `<section class="chapter" id="${m[1]}"><p class="eyebrow">${chapters}. ${esc(m[3])}</p><h2>${esc(m[2])}</h2>`); open = '</section>'; toc.push([m[1], m[2]]); i++; }
    else if ((m = l.match(/^@demo (\w+)$/))) { demos.push(m[1]); out.push(`<section class="lab" id="lab-${m[1]}" data-demo="${m[1]}"></section>`); i++; }
    else if ((m = l.match(/^@group (.+)$/))) { out.push(`<h3 class="qgroup">${esc(m[1])}</h3>`); i++; }
    else if ((m = l.match(/^```(js|page) (.+)$/))) { const b = []; while (L[++i] !== '```') { if (i >= L.length) throw new Error('open code block: ' + l); b.push(L[i]); } i++; if (m[1] === 'js') nrun++; out.push(codeBox(m[2], m[1], b.join('\n'))); }
    else if ((m = l.match(/^\?(\*?) (.+)$/))) { nq++; nhot += m[1] ? 1 : 0; if (!L[i + 1]?.trim()) throw new Error('no answer: ' + l); out.push(`<details class="qa${m[1] ? ' hot' : ''}"><summary><span class="qt">${inline(m[2])}</span>${m[1] ? '<span class="star" title="Asked often"><span aria-hidden="true">★</span><span class="sr">Asked often</span></span>' : ''}</summary><div>${inline(L[i + 1])}</div></details>`); i += 2; }
    else if (l.startsWith('|')) { const r = []; while (L[i]?.startsWith('|')) r.push(L[i++]); const [h, , ...rows] = r, names = cells(h);
      if (rows.some(x => cells(x).length !== names.length)) throw new Error('uneven table: ' + h);
      out.push(`<div class="tbl"><table><thead><tr>${names.map(c => c ? `<th scope="col">${c}</th>` : '<td></td>').join('')}</tr></thead><tbody>${rows.map(x => `<tr>${cells(x).map((c, k) => k ? `<td data-h="${names[k].replace(/<[^>]+>/g, '')}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`); }
    else if (l.startsWith('- ')) list(/^- /, 'ul');
    else if (/^\d+\. /.test(l)) list(/^\d+\. /, 'ol');
    else if (NOTES[l.slice(0, 2)]) { const [cls, name] = NOTES[l.slice(0, 2)]; out.push(`<div class="${cls}"><strong>${name}</strong>${inline(l.slice(2))}</div>`); i++; }
    else if (l.startsWith('@') || l.startsWith('```')) throw new Error('unknown ' + l);
    else { if (l.trim()) out.push(`<p>${inline(l)}</p>`); i++; } }
  return out.join('\n') + open;
}

const body = page(read('content/guide.md')), qa = page(read('content/qa.md'));
toc.push(['questions', 'Interview questions'], ['interview', 'Mock interview'], ['cheat', 'One-page summary']);
if (new Set(demos).size !== demos.length) throw new Error('demo used twice');
const fill = { V, body, qa, nq, nhot, chapters, nrun, ndemos: demos.length + 1, npuzzles: PUZZLES.length, ntasks: TASKS.length, toc: toc.map(([id, t]) => id ? `<a href="#${id}">${esc(t)}</a>` : `<span class="tpart">${esc(t)}</span>`).join('') };
const html = read('content/page.template').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error('no value for ' + k); return fill[k]; });
if (process.argv[2] === '--check') { if (html !== read('index.html')) { console.error('index.html is old: run node build.mjs'); process.exit(1); } } else writeFileSync(new URL('index.html', dir), html);
console.log(chapters, 'chapters,', nq, 'questions,', nhot, 'starred,', fill.ndemos, 'demos,', nrun, 'code boxes to run,', PUZZLES.length, 'puzzles,', TASKS.length, 'tasks');
