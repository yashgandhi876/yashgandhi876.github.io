/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). */
import { build, esc, inline } from '../guide-kit/kit.mjs';
import { guide } from './guide.mjs';

const code = {
  /* two lines: the weak answer, then the better one */
  compare: (b, c) => {
    const L = b.text.split('\n'); if (L.length !== 2) throw new Error(`${c.id}: compare needs two lines`);
    return `<div class="cmp"><div class="weak"><b>Weak</b><p>${inline(L[0])}</p></div><div class="better"><b>Better</b><p>${inline(L[1])}</p></div></div>`;
  },
  /* a conversation: They, You, and Why (a note on the line above) */
  talk: (b, c) => `<ol class="talk">${b.text.split('\n').map(l => { const m = l.match(/^(They|You|Why): (.+)$/); if (!m) throw new Error(`${c.id}: talk line ${l}`); return `<li class="${m[1].toLowerCase()}"><b>${m[1] === 'They' ? 'Interviewer' : m[1] === 'You' ? 'You' : 'Why this works'}</b><p>${inline(m[2])}</p></li>`; }).join('')}</ol>`,
  /* one line per skill; ticks are kept with the reader's progress */
  can: (b, c, n) => `<ul class="can">${b.text.split('\n').map((t, i) => { n.tasks++; return `<li><label><input type="checkbox" data-can="${esc(c.id)}-${i + 1}"><span>${inline(t)}</span></label></li>`; }).join('')}</ul>`,
};
await build({ dir: new URL('./', import.meta.url), guide, code, check: process.argv.includes('--check') });
