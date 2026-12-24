/* Turns content/ into index.html. Run: node build.mjs   (add --check to only test that index.html is up to date) */
import { readFileSync, writeFileSync } from 'node:fs';

const V = '1'; // raise this when style.css, demos.js or a video changes
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:[^)]+|#[\w-]+)\)/g, '<a href="$2">$1</a>');
/* `code` is left alone, everything else gets bold and links */
const inline = s => words(s.replace(/`([^`]+)`/g, (_, c) => `\u0001${Buffer.from(c).toString('hex')}\u0002`))
  .replace(/\u0001([0-9a-f]+)\u0002/g, (_, h) => `<code>${esc(Buffer.from(h, 'hex').toString())}</code>`);

/* comments and strings in code get a colour */
function color(code, lang) {
  if (lang === 'prompt' || lang === 'text') return esc(code);
  const comment = lang === 'json' ? '(?!)' : '(?<=^|\\s)#[^\\n]*';
  let out = '', at = 0;
  for (const m of code.matchAll(new RegExp(`(${comment})|("(?:[^"\\\\]|\\\\.)*")`, 'gm'))) {
    out += esc(code.slice(at, m.index)) + `<span class="${m[1] ? 'c' : 's'}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}
function codeBox(label, lang, code, tool = '') {
  const dot = tool ? '<span class="which" aria-hidden="true"></span>' : '';
  return `<div class="code${['prompt', 'text'].includes(lang) ? ' ' + lang : ''}"${tool ? ` data-tool="${tool}"` : ''}><div class="lbl">${dot}${esc(label)}</div><pre tabindex="0">${color(code, lang)}</pre></div>`;
}

const videos = JSON.parse(read('content/videos.json'));
function video(id) {
  const v = videos[id];
  if (!v) throw new Error('no video ' + id);
  return `<section class="vid" data-video="${id}" data-cues="[${v.cues.map(c => c[0])}]"><h3>${esc(v.title)}</h3>
<video controls playsinline preload="none" poster="media/${id}.jpg?v=${V}" src="media/${id}.mp4?v=${V}" aria-label="${esc(v.title)}. No sound. The words are written below."></video>
<details class="how"><summary>Read it instead (${v.length} seconds, no sound)</summary><ol>${v.cues.map(([, text]) => `<li>${esc(text)}</li>`).join('')}</ol></details></section>`;
}

const toc = [], demos = [];
let nq = 0, nhot = 0, chapters = 0, prompts = 0;

function page(text) {
  const L = text.split('\n'), out = [];
  let i = 0, open = '';
  const cells = l => l.split('|').slice(1, -1).map(x => inline(x.trim()));
  const fence = () => { // reads one ``` block, i stops after it
    const m = L[i].match(/^```(\w+) (.+)$/), body = [];
    while (L[++i] !== '```') { if (i >= L.length) throw new Error('open code block: ' + m[2]); body.push(L[i]); }
    i++;
    if (m[1] === 'prompt') { prompts++; body.splice(0, body.length, body.join(' ')); } // a prompt is one flowing text
    const tool = ['claude', 'codex'].includes(m[1]) ? m[1] : '';
    return { tool, html: codeBox(m[2], tool ? 'bash' : m[1], body.join('\n'), tool) };
  };
  const file = () => {
    const m = L[i++].match(/^@file (\S+) \| (\w+) \| (.+?)(?: \| (claude|codex))?$/);
    if (!m) throw new Error('bad @file: ' + L[i - 1]);
    return { tool: m[4], html: codeBox(m[3], m[2], read('content/files/' + m[1]).trimEnd(), m[4]) };
  };
  while (i < L.length) {
    const l = L[i];
    let m;
    if ((m = l.match(/^@chapter (\w+) \| (.+?) \| (.+)$/))) {
      chapters++;
      out.push(open, `<section class="chapter" id="${m[1]}"><p class="eyebrow">${chapters}. ${esc(m[3])}</p><h2>${esc(m[2])}</h2>`);
      open = '</section>'; toc.push([m[1], m[2]]); i++;
    } else if ((m = l.match(/^@demo (\w+)$/))) {
      demos.push(m[1]); i++;
      out.push(`<section class="lab" id="lab-${m[1]}" data-demo="${m[1]}"></section>`);
    } else if ((m = l.match(/^@video (\w+)$/))) { out.push(video(m[1])); i++; }
    else if ((m = l.match(/^@fig (\w+)$/))) { out.push(read(`content/figs/${m[1]}.html`).trim()); i++; }
    else if ((m = l.match(/^@group (.+)$/))) { out.push(`<h3>${esc(m[1])}</h3>`); i++; }
    else if ((m = l.match(/^@recipe (.+)$/))) {
      i++; out.push(`<details class="recipe"><summary>${esc(m[1])}</summary>${fence().html}</details>`);
    } else if (l.startsWith('```') || l.startsWith('@file ')) {
      const boxes = [];
      while (L[i]?.startsWith('```') || L[i]?.startsWith('@file ')) boxes.push(L[i][0] === '@' ? file() : fence());
      const tools = new Set(boxes.map(b => b.tool).filter(Boolean)), join = a => a.map(b => b.html).join('');
      out.push(join(boxes.filter(b => !b.tool)), tools.size > 1 ? `<div class="pair">${join(boxes.filter(b => b.tool))}</div>` : join(boxes.filter(b => b.tool)));
    } else if ((m = l.match(/^\?(\*?) (.+)$/))) {
      nq++; if (m[1]) nhot++;
      if (!L[i + 1]?.trim()) throw new Error('no answer: ' + l);
      const star = m[1] ? '<span class="star" title="Most useful"><span aria-hidden="true">★</span><span class="sr">Most useful</span></span>' : '';
      out.push(`<details class="qa${m[1] ? ' hot' : ''}"><summary><span class="qt">${inline(m[2])}</span>${star}</summary><div>${inline(L[i + 1])}</div></details>`);
      i += 2;
    } else if (l === '@two') { // two lists side by side
      const r = [];
      while (L[++i]?.startsWith('|')) r.push(cells(L[i]));
      out.push(`<div class="sides two">${[0, 1].map(k => `<div class="side ${k ? 'no' : 'yes'}"><b>${r[0][k]}</b><ul>${r.slice(2).map(x => `<li>${x[k]}</li>`).join('')}</ul></div>`).join('')}</div>`);
    } else if (l.startsWith('|')) {
      const r = [];
      while (L[i]?.startsWith('|')) r.push(L[i++]);
      const [h, , ...rows] = r, names = cells(h);
      for (const x of rows) if (cells(x).length !== names.length) throw new Error('uneven table row: ' + x);
      out.push(`<div class="tbl"><table><thead><tr>${names.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x =>
        `<tr>${cells(x).map((c, k) => k ? `<td data-h="${names[k].replace(/<[^>]+>/g, '')}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (l.startsWith('- ')) {
      const r = [];
      while (L[i]?.startsWith('- ')) r.push(L[i++].slice(2));
      out.push(`<ul>${r.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`);
    } else if (l.startsWith('> ')) { out.push(`<div class="tip"><strong>Remember</strong>${inline(l.slice(2))}</div>`); i++; }
    else if (/^[@`]/.test(l)) {
      if (l[0] === '@') throw new Error('unknown ' + l);
      out.push(`<p>${inline(l)}</p>`); i++;
    } else { if (l.trim()) out.push(`<p>${inline(l)}</p>`); i++; }
  }
  return out.join('\n') + open;
}

const body = page(read('content/guide.md')), qa = page(read('content/qa.md')), commands = page(read('content/commands.md'));
toc.push(['commands', 'All commands'], ['questions', 'Check yourself'], ['cheat', 'One-page summary']);
const fill = {
  V, body, qa, commands, nq, nhot, chapters, prompts,
  ndemos: demos.length + 1, nvideos: Object.keys(videos).length,
  toc: toc.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join(''),
};
const html = read('content/page.template').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error('no value for ' + k); return fill[k]; });
if (process.argv.includes('--check')) {
  if (html !== read('index.html')) { console.error('index.html is old. Run: node build.mjs'); process.exit(1); }
} else {
  writeFileSync(new URL('index.html', import.meta.url), html);
  console.log(`index.html: ${chapters} chapters, ${demos.length + 1} demos, ${nq} questions, ${prompts} prompts, ${Math.round(html.length / 1024)} KB`);
}
