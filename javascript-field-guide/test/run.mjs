/* node test/run.mjs --write: runs every example in Node (TypeScript through the compiler first) and saves what it prints in content/out.json. Then run build.mjs.
   node test/run.mjs: checks that the pages are up to date, runs all examples and tasks and compares.
   TSC=<path to another tsc> node test/run.mjs: also checks the TypeScript examples with that compiler, for example version 7. */
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { runInThisContext } from 'node:vm';
const WRITE = process.argv.includes('--write'); if (!WRITE) process.argv.push('--check');
const here = new URL('../', import.meta.url); Object.assign(globalThis, { require: createRequire(import.meta.url), __filename: 'ts.js', __dirname: '.' }); for (const f of ['ts.js', 'types.js', 'programs.js']) runInThisContext(readFileSync(new URL(f, here), 'utf8'));
const { boxes, tasks, out, key } = await import('../build.mjs'), { show } = globalThis.JSRUN, { JSTS } = globalThis; let n = 0, bad = 0;
const eq = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`✕ ${name}\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`); } };
/* the same wrapper as on the page, in a Node process of its own */
const node = body => new Promise(done => { let text = ''; const p = spawn(process.execPath, ['-e', body]); p.stdout.on('data', d => { text += d; }); p.stderr.on('data', d => { text += d; }); const t = setTimeout(() => p.kill(), 10000); p.on('close', () => { clearTimeout(t); done(text.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return { bad: 'could not run: ' + l }; } })); }); });
const HEAD = `const __show = ${show}; const __p = o => process.stdout.write(JSON.stringify(o) + '\\n'); console.log = (...v) => __p({ line: v.map(x => __show(x)).join(' ') }); const __bad = e => __p({ bad: e instanceof Error ? e.name + ': ' + e.message : 'Uncaught ' + __show(e) }); process.on('uncaughtException', __bad); process.on('unhandledRejection', __bad);`;
const run = code => node(`${HEAD}(async () => {\n${code}\n})().catch(__bad);`);
const judge = (code, tests) => node(`${HEAD}const { isDeepStrictEqual: __same } = require('node:util'); const wait = (ms, v) => new Promise(r => setTimeout(r, ms, v)); const check = (n, got, want) => __p({ ok: __same(got, want), n, got: __show(got, false) }); (async () => {\n${code}\n;\n${tests}\n})().catch(__bad).finally(() => process.exit());`);
const jobs = [], fresh = {}, other = [];
for (const b of boxes) jobs.push(async () => { let src = b.src, rows = []; if (b.lang === 'ts') { const t = JSTS.check(b.src); rows = t.rows.map(r => ({ bad: r.bad })); src = t.js; other.push([b, t.rows.map(r => r.code)]); }
  const got = [...rows, ...await run(src)]; fresh[key(b.lang, b.src)] = got; if (!WRITE) eq(`${b.file}, ${b.label}`, out[key(b.lang, b.src)], got); if (got.some(r => /could not run|SyntaxError/.test(r.bad))) eq(`${b.file}, ${b.label} runs`, got, []);
  if (b.want !== undefined) eq(`${b.file}, ${b.label}: the right answer`, got.map(r => (r.line ?? r.bad).trim()).join(' | ').trim(), b.want.trim()); });
for (const t of tasks) if (t.lang !== 'dom') jobs.push(async () => { const go = async src => { if (t.lang !== 'ts') return judge(src, t.test); const r = JSTS.check(src, t.test), errors = [...r.rows.map(x => x.bad), ...r.tests]; return errors.length ? errors.map(bad => ({ bad })) : judge(r.js, r.jsTests); };
  const good = await go(t.sol); eq(`${t.id}: the solution passes`, good.filter(r => !r.ok), []); eq(`${t.id}: has tests`, good.length > 0, true); eq(`${t.id}: the start does not pass`, (await go(t.start || 'let x;')).every(r => r.ok), false); });
for (const [id, list] of Object.entries(globalThis.JSFG.PROGRAMS)) for (const x of list) jobs.push(async () => { eq(`demo ${id}, ${x.name}`, (await run(x.code)).map(r => r.line ?? r.bad), x.steps.flatMap(s => s.out ?? [])); eq(`demo ${id}, ${x.name}: lines`, x.steps.every(s => s.l >= 0 && s.l <= x.code.split('\n').length && s.note), true); });
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));
if (process.env.TSC) { const d = mkdtempSync(join(tmpdir(), 'tsc-')); writeFileSync(join(d, 'env.d.ts'), JSTS.ENV); other.forEach(([b], i) => writeFileSync(join(d, `b${i}.ts`), b.src + '\n;export {};\n')); const r = spawnSync(process.env.TSC, ['--noEmit', '--strict', '--target', 'es2025', '--module', 'esnext', '--lib', 'es2025', '--types', '', ...other.map((_, i) => `b${i}.ts`), 'env.d.ts'], { cwd: d, encoding: 'utf8' }).stdout; other.forEach(([b, codes], i) => eq(`other compiler, ${b.file}, ${b.label}`, [...r.matchAll(new RegExp(`^b${i}\\.ts\\(\\d+,\\d+\\): error TS(\\d+)`, 'gm'))].map(m => +m[1]), codes)); console.log(`${other.length} TypeScript examples with the other compiler`); }
if (WRITE) { writeFileSync(new URL('content/out.json', here), JSON.stringify(Object.fromEntries(Object.entries(fresh).sort()), null, 1) + '\n'); console.log('content/out.json written: now run node build.mjs'); }
console.log(`${boxes.length} examples, ${tasks.length} tasks: ${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
