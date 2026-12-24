/* Compiles and runs every Java example, puzzle and practice file, and compares what they print with the page.
   Run: node test/run.mjs            (uses java from PATH)
        JAVA_HOME=/path/to/jdk-21 node test/run.mjs   (examples that need a newer Java are skipped)
        ONLY=streams node test/run.mjs                (only names that contain this text) */
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir, availableParallelism } from 'node:os';
import { join } from 'node:path';
import { chapters, puzzles } from '../build.mjs';
const { javaFile } = createRequire(import.meta.url)('../runnable.js');
const bin = n => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', n) : n;
const sh = (cmd, args, cwd) => new Promise(ok => execFile(bin(cmd), args, { cwd, timeout: 60000 }, (e, out, err) => ok({ code: e ? e.code ?? 1 : 0, out, err: err.split('\n').filter(l => !/^Picked up/.test(l)).join('\n') })));
const version = +(await sh('javac', ['-version'])).out.match(/\d+/)[0];
const work = mkdtempSync(join(tmpdir(), 'java-guide-'));
const jobs = [];

for (const { file, blocks } of chapters) blocks.forEach((b, i) => {
  if (b.k !== 'code' || !b.lang.startsWith('java')) return;
  const next = blocks[i + 1], name = `${file}: ${b.label}`;
  if (b.lang !== 'java!error' && next?.lang !== 'out') throw new Error(name + ' has no output block');
  jobs.push({ name, src: javaFile(b.decl, b.main), want: next?.lang === 'out' ? next.main : null, fails: b.lang === 'java!error', min: b.lang === 'java25' ? 25 : 0 });
});
for (const p of puzzles) {
  /* a puzzle mixes types and statements: types are the units that start with "class" and end with a closing brace in column 0 */
  const L = p.code.split('\n'), decl = [], main = [];
  let inType = false;
  for (const l of L) { if (/^class /.test(l)) { decl.push(l); inType = !/\}\s*$/.test(l); } else if (inType) { decl.push(l); if (l === '}') inType = false; } else main.push(l); }
  jobs.push({ name: 'puzzle: ' + p.title, src: javaFile(decl.join('\n'), main.join('\n')), want: p.right, fails: p.right === 'It does not compile', min: 0 });
}

if (process.env.ONLY) jobs.splice(0, jobs.length, ...jobs.filter(j => j.name.includes(process.env.ONLY)));

let bad = 0, skipped = 0, n = 0;
async function one(j) {
  if (j.min > version) { skipped++; return; }
  const dir = join(work, String(n++)); mkdirSync(dir);
  writeFileSync(join(dir, 'Main.java'), j.src);
  const c = await sh('javac', ['-encoding', 'UTF-8', 'Main.java'], dir);
  let why;
  if (j.fails) why = c.code ? '' : 'compiled, but the page says it does not';
  else if (c.code) why = 'does not compile\n' + c.err;
  else {
    const r = await sh('java', ['-Dstdout.encoding=UTF-8', '-Dfile.encoding=UTF-8', 'Main'], dir);
    const clean = s => s.replace(/\n$/, '');
    if (r.code) why = 'crashed\n' + r.err;
    else if (clean(r.out).trimEnd() !== j.want.trimEnd()) why = `printed\n${r.out}\nbut the page says\n${j.want}`;
  }
  if (why) { bad++; console.log(`FAIL  ${j.name}: ${why}\n`); }
}
await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (jobs.length) await one(jobs.shift()); }));

/* the practice file must compile and fail its checks; the solutions must pass them all */
for (const [f, ok] of [['Practice', false], ['Solutions', true]]) {
  const r = await sh('java', [new URL(`../practice/${f}.java`, import.meta.url).pathname]);
  const pass = (r.out.match(/^PASS/gm) ?? []).length, fail = (r.out.match(/^TODO|^FAIL/gm) ?? []).length;
  if (r.err || (ok ? fail || !pass : !fail)) { bad++; console.log(`FAIL  ${f}.java: ${r.out}${r.err}`); }
}
rmSync(work, { recursive: true });
console.log(`Java ${version}: ${n} programs run, ${skipped} skipped, ${bad} failed`);
process.exit(bad ? 1 : 0);
