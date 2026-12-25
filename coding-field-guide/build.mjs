/* Turns content/ into the pages. Run: node build.mjs (add --check to only compare). Every example and every solution runs here in both languages; test/run.mjs runs the Java again in a real Java. */
import { build, inline } from '../guide-kit/kit.mjs';
import { blocks } from '../guide-kit/java/blocks.mjs';

const dir = new URL('./', import.meta.url), check = process.argv.includes('--check');
for (const f of ['java', 'javalib', 'judge', 'lab']) await import(`../guide-kit/java/${f}.js`);
const { JUDGE, LAB } = globalThis, { guide } = await import('./guide.mjs');
export const { examples, problems, code, problem } = blocks(JUDGE, LAB);
const show = b => `<div class="box"><div class="lbl"><span>${inline(b.label)}</span></div><pre tabindex="0">${LAB.tint(b.text)}</pre></div>`;
const bar = '<div class="langbar"><span>Show the code in</span></div>';
const res = await build({ dir, guide, code: { code, problem, show }, bar, check });
export const { chapters, total, pages } = res;
