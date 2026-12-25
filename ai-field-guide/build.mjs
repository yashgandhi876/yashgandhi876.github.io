/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). It uses the shared ../guide-kit. */
import { readFileSync } from 'node:fs';
import './pieces.js';
import './lab.js';
import { build, readTask, taskHtml, boxHtml, inline, parse, esc } from '../guide-kit/kit.mjs';
import { guide } from './guide.mjs';

const dir = new URL('./', import.meta.url), read = p => readFileSync(new URL(p, dir), 'utf8'), K = globalThis.LAB;
export const blocks = [], tasks = [];

/* comments and strings in code get a colour */
function color(text, lang) {
  if (lang === 'prompt' || lang === 'text') return esc(text);
  let out = '', at = 0;
  for (const m of text.matchAll(new RegExp(`(${lang === 'json' ? '(?!)' : '(?<=^|\\s)#[^\\n]*'})|("(?:[^"\\\\]|\\\\.)*")`, 'gm'))) { out += esc(text.slice(at, m.index)) + `<span class="${m[1] ? 'c' : 's'}">${esc(m[0])}</span>`; at = m.index + m[0].length; }
  return out + esc(text.slice(at));
}
/* text to copy. tool: claude or codex */
const copyBox = (label, lang, text, tool = '') => `<div class="code ${lang}"${tool ? ` data-tool="${tool}"` : ''}><div class="lbl">${tool ? '<span class="which" aria-hidden="true"></span>' : ''}${esc(label)}</div><pre tabindex="0">${color(text, lang)}</pre></div>`;
const toolOf = b => b?.k !== 'code' ? '' : ['claude', 'codex'].includes(b.lang) ? b.lang : b.lang === 'file' ? b.label.split(' | ')[3] ?? '' : '';
/* a box for Claude Code followed by one for Codex stand side by side */
const pair = (b, c, html) => { const L = c.blocks.filter(x => x.k !== 'q'), i = L.indexOf(b), t = toolOf(b); return (t === 'claude' && toolOf(L[i + 1]) === 'codex' ? '<div class="pair">' : '') + html + (t === 'codex' && toolOf(L[i - 1]) === 'claude' ? '</div>' : ''); };
const flow = t => t.split('\n').join(' '); // a prompt is one flowing text
const videos = JSON.parse(read('content/videos.json'));

const code = {
  lab: (b, c, n) => { n.run++; blocks.push({ ...b, file: c.id }); return boxHtml(b.label, K.tint(b.text), K.html(K.run(b.text).out), ' data-run'); }, /* runs in the page */
  show: b => boxHtml(b.label, esc(b.text)),
  task: (b, c, n) => { n.tasks++; const t = readTask(b, c.id); if (tasks.some(x => x.id === t.id)) throw new Error('task id used twice: ' + t.id); tasks.push({ ...t, file: c.id }); const g = K.grade(t.sol, t); if (!g.ok) throw new Error(`${t.id}: ${g.text}`); return taskHtml(t, K.tint); },
  prompt: b => copyBox(b.label, 'prompt', flow(b.text)),
  recipe: b => `<details class="recipe"><summary>${inline(b.label)}</summary>${copyBox('Copy this', 'prompt', flow(b.text))}</details>`,
  claude: (b, c) => pair(b, c, copyBox(b.label, 'bash', b.text, 'claude')),
  codex: (b, c) => pair(b, c, copyBox(b.label, 'bash', b.text, 'codex')),
  bash: b => copyBox(b.label, 'bash', b.text), text: b => copyBox(b.label, 'text', b.text),
  file: (b, c) => { const [name, lang, label, tool] = b.label.split(' | '); return pair(b, c, copyBox(label, lang, read('content/files/' + name).trimEnd(), tool)); },
  video: b => { const v = videos[b.label]; return `<section class="vid" data-cues="[${v.cues.map(x => x[0])}]"><h3>${esc(v.title)}</h3><video controls playsinline preload="none" poster="media/${b.label}.jpg?v=${guide.v}" src="media/${b.label}.mp4?v=${guide.v}" aria-label="${esc(v.title)}. No sound. The words are written below."></video><details class="how"><summary>Read it instead (${v.length} seconds, no sound)</summary><ol>${v.cues.map(([, t]) => `<li>${esc(t)}</li>`).join('')}</ol></details></section>`; },
  commands: b => { const [t] = parse(read('content/commands.md')); return `<div class="cmd"><label class="fld"><span>${esc(b.label)}</span><input type="text" id="find" placeholder="for example: clear" autocomplete="off"></label><div class="tbl"><table class="stack"><thead><tr>${t.head.map(h => `<th scope="col">${inline(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((x, k) => k ? `<td data-l="${esc(t.head[k])}">${inline(x)}</td>` : `<th scope="row">${inline(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div><p id="none" class="sub" role="status" hidden>No command found. Try another word.</p></div>`; },
};
const res = await build({ dir, guide, code, check: process.argv.includes('--check') });
export const { chapters, total, pages } = res;
