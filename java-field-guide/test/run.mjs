/* node test/run.mjs: are the pages up to date, does every example print what the page says, does every task refuse a wrong answer.
   JAVA_HOME=… node test/run.mjs: also runs everything in a real Java (21 or later) and compares. */
process.argv.push('--check'); const { examples, problems, wrong } = await import('../build.mjs'), { JUDGE } = globalThis; let n = 0, bad = 0;
const ok = (c, t) => { n++; if (!c) { bad++; console.log('✕', t); } };
for (const p of problems) { const r = JUDGE.judge('java', 'zzz', p); ok(!r.ok && r.error, `${p.id} zzz`); }
if (process.env.JAVA_HOME) (await import('../../guide-kit/java/real.mjs')).real({ problems, examples, wrong, ok });
console.log(`${n} checks, ${bad} failed`); if (bad) process.exitCode = 1;
