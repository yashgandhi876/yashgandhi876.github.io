/* Checks the guide's code: node test/run.mjs. Runs every code box, puzzle, step-by-step program and coding task. Nothing to install; needs Node 22 or later. */
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import '../runner.js';
import '../data.js';
const { show } = globalThis.JSRUN, { PROGRAMS, PUZZLES, TASKS } = globalThis.JSFG;
let pass = 0, fail = 0; const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.log(`FAIL ${name}\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`); } };

/* the same wrapper as the page, in its own Node process */
const node = body => new Promise(done => { let text = ''; const p = spawn(process.execPath, ['-e', body]); p.stdout.on('data', d => { text += d; }); p.stderr.on('data', d => { text += d; }); const t = setTimeout(() => p.kill(), 10000); p.on('close', () => { clearTimeout(t); done(text); }); });
const HEAD = `const __out = process.stdout; const __show = ${show}; console.log = (...v) => __out.write(JSON.stringify(v.map(x => __show(x)).join(' ')) + '\\n'); const __bad = e => console.log(e instanceof Error ? e.name + ': ' + e.message : 'Uncaught ' + __show(e)); process.on('uncaughtException', __bad); process.on('unhandledRejection', __bad);`;
const run = async code => { const text = await node(`${HEAD}(async () => {\n${code}\n})().catch(__bad);`); try { return text.split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { return ['could not run: ' + text]; } };

/* what the comments in a code box promise. "// a | b" means two lines; two spaces and a bracket start an explanation. */
const promised = code => { const all = code.match(/^\/\/ Prints: (.*)$/m); if (all) return all[1].split(' | ');
  return code.split('\n').flatMap(l => { const m = l.match(/console\.log\(.*?\s\/\/ (.*)$/); if (!m) return []; const text = m[1].startsWith('(') ? '' : m[1].split('  (')[0]; return text.split(' | '); }).map(s => s.trim()); };
const guide = readFileSync(new URL('../content/guide.md', import.meta.url), 'utf8');
const jobs = [];
for (const [, title, code] of guide.matchAll(/^```js (.+)\n([\s\S]*?)\n```$/gm)) jobs.push(async () => eq('code box: ' + title, (await run(code)).map(s => s.trim()), promised(code)));
for (const [i, p] of PUZZLES.entries()) jobs.push(async () => { eq(`puzzle ${i + 1}`, (await run(p.code)).join(' | ').trim(), p.options[0].trim()); eq(`puzzle ${i + 1} has different options`, new Set(p.options).size, p.options.length); });
for (const [id, list] of Object.entries(PROGRAMS)) for (const p of list) jobs.push(async () => { eq(`${id}: ${p.name}`, await run(p.code), p.steps.flatMap(s => s.out ?? [])); eq(`${id}: ${p.name} lines`, p.steps.every(s => s.l >= 0 && s.l <= p.code.split('\n').length && s.note), true); });
const SAME = `const { isDeepStrictEqual: same } = require('node:util');`;
const judge = async (code, tests) => (await node(`${HEAD}${SAME} const wait = (ms, v) => new Promise(r => setTimeout(r, ms, v)); const check = (n, got, want) => console.log((same(got, want) ? 'ok ' : 'NO ') + n + (same(got, want) ? '' : ' got ' + __show(got, false))); (async () => {\n${code}\n;\n${tests}\n})().catch(e => console.log('NO ' + e)).finally(() => process.exit());`)).split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return 'NO ' + l; } });
for (const t of TASKS) jobs.push(async () => { const good = await judge(t.sol, t.tests), empty = await judge(t.start, t.tests); eq(`task ${t.title}: the solution passes`, good.filter(x => !x.startsWith('ok ')), []); eq(`task ${t.title}: has tests`, good.length > 0, true); eq(`task ${t.title}: the empty start fails`, empty.some(x => !x.startsWith('ok ')), true); });

for (const m of (guide + readFileSync(new URL('../index.html', import.meta.url), 'utf8')).matchAll(/href="#(\w+)"/g)) eq('link #' + m[1], readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes(`id="${m[1]}"`), true);
const workers = Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }); await Promise.all(workers);
console.log(pass, 'passed,', fail, 'failed'); process.exit(fail ? 1 : 0);
