/* Runs every example in real Node and in the practice worker, and compares the two. Then every task: the solution must pass, the first code must not.
   NODE=<path to node 26> PK=<folder with node_modules/express> node test/run.mjs [--write] [--only=part of a name]
   --write also saves the output of real Node (content/out.json) and rebuilds the pages. Needs Playwright. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blocks, tasks, out, key } from '../build.mjs';
import { real } from './real.mjs';

const { engine } = createRequire(import.meta.url)('./engine.cjs'), dir = fileURLToPath(new URL('..', import.meta.url)), write = process.argv.includes('--write'), only = process.argv.find(a => a.startsWith('--only='))?.slice(7), hit = n => !only || n.includes(only);
const bad = [], shots = only ? { ...out } : {}, S = x => JSON.stringify(x)?.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'a-random-id'); let n = 0;
const pool = async (list, k, f) => { let i = 0; await Promise.all([...Array(k)].map(async () => { while (i < list.length) await f(list[i++]); })); };

const B = blocks.filter(b => hit(`${b.file}: ${b.label}`)), mine = B.filter(b => b.kind === 'node');
await pool(B, 4, async b => { b.real = await real(b.text); });
(await engine(mine.map(b => ({ text: b.text })))).forEach((r, i) => { mine[i].mine = r.rows; });
for (const b of B) { n++; const name = `${b.file}: ${b.label}`; shots[key(b.text)] = b.real; if (!b.real.length) bad.push(`${name}: real Node prints nothing`); if (b.kind === 'node' && S(b.real) !== S(b.mine)) bad.push(`${name}\n   real ${S(b.real)}\n   page ${S(b.mine)}`); if (!write && S(out[key(b.text)]) !== S(b.real)) bad.push(`${name}: the saved output is old, run with --write`); }
const K = tasks.filter(t => hit(`${t.file} ${t.id}`)), R = await engine(K.flatMap(t => [{ text: t.sol, test: t.test }, { text: t.start, test: t.test }]));
K.forEach((t, i) => { n += 2; const [s, f] = [R[2 * i], R[2 * i + 1]]; if (!s.ok) bad.push(`${t.file} ${t.id} solution: ${s.text} ${S(s.rows)}`); if (f.ok) bad.push(`${t.file} ${t.id}: the code to begin with already passes`); else if (process.env.SHOW) console.log(t.id, '→', f.text); });
/* solutions behave the same in real Node too */
const sol = K.map(t => ({ t })); await pool(sol, 4, async x => { x.real = await real(x.t.sol); }); (await engine(sol.map(x => ({ text: x.t.sol })))).forEach((r, i) => { n++; if (S(r.rows) !== S(sol[i].real)) bad.push(`${sol[i].t.id} solution\n   real ${S(sol[i].real)}\n   page ${S(r.rows)}`); });
if (write) { writeFileSync(new URL('../content/out.json', import.meta.url), JSON.stringify(shots, null, 1) + '\n'); execFileSync('node', [path.join(dir, 'build.mjs')], { stdio: 'inherit' }); }

/* pages: links, ids, and no leftovers */
const htmls = readdirSync(dir).filter(f => f.endsWith('.html')), ids = Object.fromEntries(htmls.map(f => [f, new Set([...readFileSync(path.join(dir, f), 'utf8').matchAll(/ id="([^"]+)"/g)].map(m => m[1]))]));
for (const f of htmls) { const s = readFileSync(path.join(dir, f), 'utf8'); for (const [, h] of s.matchAll(/ href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/|\/)/.test(h)) continue; n++; const [p, id] = h.replace(/\?.*/, '').replace('./', '').split('#'), t = p || f; if (t.endsWith('.html') && !ids[t]) bad.push(`${f}: no page ${h}`); else if (id && !ids[t].has(id)) bad.push(`${f}: no place ${h}`); } if (/\{\{\w+\}\}/.test(s.replace(/<script type="application\/json">[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>|<code>[^<]*<\/code>/g, ''))) bad.push(`${f}: open {{ }}`); }
console.log(bad.length ? bad.join('\n') + `\n${bad.length} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad.length ? 1 : 0);
