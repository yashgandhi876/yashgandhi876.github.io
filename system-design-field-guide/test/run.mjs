/* node test/run.mjs: are the pages up to date, does every example print what the page says, does every task refuse a wrong answer.
   JAVA_HOME=… node test/run.mjs: also runs everything in a real Java (21 or later) and compares. */
process.argv.push('--check'); const { examples, problems, wrong, checks } = await import('../build.mjs'), { JUDGE, PRACTICE } = globalThis; let n = 0, bad = 0;
const ok = (c, t) => { n++; if (!c) { bad++; console.log('✕', t); } };
for (const p of problems) { const r = JUDGE.judge('java', 'zzz', p); ok(!r.ok && r.error, `${p.id} zzz`); }
for (const [t, v] of [['5k', 5000], ['1,200', 1200], ['2 million', 2e6], ['1.5 lakh', 150000], ['0.5', .5]]) ok(PRACTICE.read(t) === v, 'reads ' + t); ok(Number.isNaN(PRACTICE.read('many')), 'refuses a word');
for (const c of checks) if (c.kind === 'guess') { ok(PRACTICE.near(c.answer, c), c.id); ok(!PRACTICE.near(c.answer * 10, c) && !PRACTICE.near(c.answer / 10, c), `${c.id} accepts ten times too much or too little`); }
if (process.env.JAVA_HOME) (await import('../../guide-kit/java/real.mjs')).real({ problems, examples, wrong, ok });
console.log(`${n} checks, ${bad} failed`); if (bad) process.exitCode = 1;
