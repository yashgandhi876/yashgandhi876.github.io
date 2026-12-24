/* Turns content/*.md into index.html and puzzles.js. Run: node build.mjs */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const V = '1';                                          // raise this when a .js or .css file changes
const dir = new URL('./', import.meta.url);
const read = p => readFileSync(new URL(p, dir), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => s.split(/(`[^`]+`)/).map(p => p[0] === '`' && p.length > 1
  ? `<code>${esc(p.slice(1, -1))}</code>`
  : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')).join('');

/* Comments, text and keywords get a colour. */
const WORDS = 'abstract|boolean|break|byte|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|null|permits|private|protected|public|record|return|sealed|short|static|super|switch|synchronized|this|throw|throws|true|false|try|var|void|volatile|when|while|yield';
function color(code, lang) {
  if (lang === 'out') return esc(code);
  const re = lang === 'bash' ? /((?<=^|\s)#[^\n]*)/g
    : new RegExp(`(//[^\\n]*|/\\*[\\s\\S]*?\\*/)|("""[\\s\\S]*?"""|"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)+')|((?<!\\.)\\b(?:${WORDS})\\b|@\\w+)`, 'g');
  let out = '', at = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(at, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}

/* ---------- reading the content ---------- */
export function blocks(text) {
  const out = [], L = text.split('\n');
  let i = 0;
  const take = (test, cut) => { const r = []; while (test(L[i] ?? '')) r.push(cut(L[i++])); return r; };
  while (i < L.length) {
    const l = L[i];
    let m;
    if ((m = l.match(/^```([\w!]+) ?(.*)$/))) {
      const body = [];
      while (L[++i] !== '```') { if (i >= L.length) throw new Error('open code block: ' + l); body.push(L[i]); }
      i++;
      const cut = body.indexOf('---');
      out.push({ k: 'code', lang: m[1], label: m[2], decl: cut < 0 ? '' : body.slice(0, cut).join('\n'), main: body.slice(cut + 1).join('\n') });
    } else if (l.startsWith('|')) {
      const r = take(x => x.startsWith('|'), x => x.split('|').slice(1, -1).map(c => c.trim()));
      out.push({ k: 'table', head: r[0], rows: r.slice(2) });
    } else if (/^-+ /.test(l)) out.push({ k: 'ul', items: take(x => /^-+ /.test(x), x => x) });
    else if (/^\d+\. /.test(l)) out.push({ k: 'ol', items: take(x => /^\d+\. /.test(x), x => x.replace(/^\d+\. /, '')) });
    else if (l.startsWith('> ')) { out.push({ k: 'tip', text: l.slice(2) }); i++; }
    else if (l.startsWith('@')) { const [, n, rest] = l.match(/^@(\w+) ?(.*)$/); out.push({ k: '@' + n, text: rest }); i++; }
    else if ((m = l.match(/^\?(\*?) (.*)$/))) { i++; out.push({ k: 'q', hot: !!m[1], q: m[2], a: take(x => x && !/^[?@]/.test(x), x => x).join(' ') }); }
    else { if (l.trim()) out.push({ k: 'p', text: l }); i++; }
  }
  return out;
}
export const chapters = readdirSync(new URL('content/', dir)).filter(f => /^\d.*\.md$/.test(f)).sort()
  .map(file => ({ file, blocks: blocks(read('content/' + file)) }));
export const puzzles = read('content/puzzles.md').split(/^== /m).slice(1).map(p => {
  const [title, ...L] = p.trimEnd().split('\n');
  const opts = L.filter(l => /^[*-] /.test(l));
  return { title, code: L.slice(0, L.findIndex(l => /^[*-] /.test(l))).join('\n'), right: opts.find(l => l[0] === '*').slice(2), wrong: opts.filter(l => l[0] === '-').map(l => l.slice(2)), why: L.at(-1).slice(2) };
});

/* ---------- writing the page ---------- */
const PARTS = { run: ['The language', 'What every line of Java really does.'], collections: ['The library', 'The tools you use every day.'], threads: ['Many things at once', 'The part that separates good from great in interviews.'], memory: ['Inside the JVM', 'What happens underneath your code.'], library: ['Real projects', 'Everyday work and clean design.'], coding: ['The interview', 'Practise the round itself.'] };
const NAV = { run: 'How it runs', values: 'Values', strings: 'Strings', oop: 'OOP', equality: 'Equality', data: 'Records', exceptions: 'Exceptions', generics: 'Generics', collections: 'Collections', hashmap: 'HashMap', lambdas: 'Lambdas', streams: 'Streams', threads: 'Threads', concurrency: 'Executors', memory: 'Memory', jvm: 'JVM', library: 'Library', design: 'Design', coding: 'Coding' };
let nq = 0, nhot = 0, ncan = 0, nprog = 0;
const demos = [], ids = [];

function tree(items) {
  let html = '', depth = 0;
  for (const t of items) {
    const d = t.match(/^-+/)[0].length;
    if (d > depth) html += '<ul>'.repeat(d - depth); else html += '</li>' + '</ul></li>'.repeat(depth - d);
    const [name, note] = t.slice(d + 1).split(/: (.*)/s);
    html += `<li><b>${inline(name)}</b>${note ? ` <span>${inline(note)}</span>` : ''}`;
    depth = d;
  }
  return `<div class="tree">${html}${'</li></ul>'.repeat(depth)}</div>`;
}
const flow = t => `<div class="flow">${t.split(' > ').map(x => { const [a, b] = x.split(/:(.*)/s); return `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`; }).join('<i aria-hidden="true">→</i>')}</div>`;

const html = chapters.map(({ file, blocks: B }, n) => {
  let id, title, sub, o = '', open = '';
  const close = () => { o += open; open = ''; };
  B.forEach((b, i) => {
    switch (b.k) {
      case '@chapter': [id, title, sub] = b.text.split('|').map(x => x.trim()); ids.push(id); break;
      case '@topic': close(); o += `<section class="lesson"><h3>${inline(b.text)}</h3>`; open = '</section>'; break;
      case '@flow': o += flow(b.text); break;
      case '@tree': o += tree(B[i + 1].items); B[i + 1].skip = true; break;
      case '@demo': demos.push(b.text); o += `<section class="lab" id="demo-${b.text}" data-demo="${b.text}"></section>`; break;
      case '@practice': o += '<p>Download one file with ten empty methods and the checks already written. Fill them in and run <code>java Practice.java</code> until every line says PASS.</p><p class="dl"><a class="chip" href="practice/Practice.java" download>Practice.java</a> <a class="chip" href="practice/Solutions.java" download>Solutions.java</a></p>'; break;
      case '@can': close(); o += '<h3>You are done here when you can</h3><ul class="days">'; B[i + 1].items.forEach((t, j) => { ncan++; o += `<li><label><input type="checkbox" id="${id}-c${j + 1}"><span>${inline(t.slice(2))}</span></label></li>`; }); o += '</ul>'; B[i + 1].skip = true; break;
      case '@qa': o += '<h3>Interview questions</h3><p class="sub">Say your answer out loud first, then open it. ★ marks the ones to learn first.</p>'; break;
      case 'q': nq++; nhot += b.hot; o += `<details class="qa${b.hot ? ' hot' : ''}"><summary><span class="qt">${inline(b.q)}</span>${b.hot ? '<span class="star" title="Learn first"><span aria-hidden="true">★</span><span class="sr">Learn first</span></span>' : ''}</summary><div>${inline(b.a)}</div></details>`; break;
      case 'code': {
        if (b.lang === 'out') { o += `<div class="code out"><div class="lbl">It prints</div><pre tabindex="0">${esc(b.main)}</pre></div>`; break; }
        const java = b.lang.startsWith('java'), bad = b.lang === 'java!error';
        if (java) nprog++;
        const full = java ? ' data-java' : '';
        o += `<div class="code${bad ? ' bad' : ''}"${full}><div class="lbl">${esc(b.label || b.lang)}</div><pre tabindex="0">${b.decl ? `<span class="decl">${color(b.decl, 'java')}</span>\n\n` : ''}<span class="main">${color(b.main, b.lang)}</span></pre></div>`; break;
      }
      case 'table': o += `<div class="tbl" tabindex="0"><table><thead><tr>${b.head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((c, i) => `<td${i && b.head[i] ? ` data-l="${esc(b.head[i].replace(/[`*]/g, "")).replace(/"/g, "&quot;")}"` : ""}>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; break;
      case 'ul': if (!b.skip) o += `<ul>${b.items.map(t => `<li>${inline(t.slice(2))}</li>`).join('')}</ul>`; break;
      case 'ol': o += `<ol>${b.items.map(t => `<li>${inline(t)}</li>`).join('')}</ol>`; break;
      case 'tip': o += `<div class="tip"><strong>Remember</strong>${inline(b.text)}</div>`; break;
      case 'p': o += `<p>${inline(b.text)}</p>`; break;
      default: throw new Error(`${file}: unknown ${b.k}`);
    }
  });
  close();
  const part = PARTS[id] ? `<h2 class="section-h">${PARTS[id][0]}</h2><p class="sub">${PARTS[id][1]}</p>` : '';
  return `${part}<details class="week" id="${id}"><summary><span class="wk">${n + 1}</span><span class="wtitle"><span role="heading" aria-level="2">${esc(title)}</span><small>${inline(sub)}</small></span><span class="wcount" data-count>0/0<span class="chev" aria-hidden="true">›</span></span></summary><div class="wbody">${o}</div></details>`;
});
if (new Set(demos).size !== demos.length) throw new Error('demo used twice');
for (const i of ids) if (!NAV[i]) throw new Error('no short name for ' + i);

const nav = ids.map(i => `<a href="#${i}">${NAV[i]}</a>`).join('') + '<a href="#puzzles">Puzzles</a><a href="#interview">Mock interview</a>';
const fill = { V, nav, body: html.join('\n'), nq, nhot, ncan, nprog, nchap: chapters.length, ndemo: demos.length, npuz: puzzles.length };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('index.html', dir), read('content/page.template').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error('no value for ' + k); return fill[k]; }));
  writeFileSync(new URL('puzzles.js', dir), '/* Made by build.mjs from content/puzzles.md */\nwindow.PUZZLES = ' + JSON.stringify(puzzles, null, 1) + ';\n');
  console.log(`${chapters.length} chapters, ${nq} questions (${nhot} starred), ${nprog} Java examples, ${demos.length} demos, ${puzzles.length} puzzles`);
}
