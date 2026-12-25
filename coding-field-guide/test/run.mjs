/* Checks the guide. node test/run.mjs: builds the pages, both languages, and a few small things.
   JAVA_HOME=… node test/run.mjs: also runs every example and every solution in a real Java and compares. */
process.argv.push('--check'); const { examples, problems, total } = await import('../build.mjs'), { JUDGE } = globalThis; let n = 0, bad = 0;
const ok = (c, t) => { n++; if (!c) { bad++; console.log('✕', t); } };

/* the page Java against small programs with known results */
const J = src => { const r = JUDGE.print('java', `void main() { ${src} }`); return (r.out + (r.err ? '!' + r.err : '')).trim(); };
for (const [src, want] of [
  ['int x = Integer.MAX_VALUE; x++; System.out.println(x);', '-2147483648'], ['System.out.println(1L << 40);', '1099511627776'], ['System.out.println(-7 / 2 + " " + -7 % 3 + " " + (-8 >>> 28));', '-3 -1 15'], ['int[] a = new int[2]; a[2] = 1;', '!ArrayIndexOutOfBoundsException: Index 2 out of bounds for length 2'],
  ['char c = \'a\'; c += 2; System.out.println(c + 1);', '100'], ['long s = 0; for (int i = 0; i < 3; i++) s += 2000000000; System.out.println(s);', '6000000000'], ['new ArrayDeque<Integer>().pop();', '!NoSuchElementException'], ['System.out.println("a".charAt(1));', '!StringIndexOutOfBoundsException: Index 1 out of bounds for length 1'], ['int x = 5 / 0;', '!ArithmeticException: / by zero'],
]) ok(J(src) === want, `${src} gives ${J(src)}`);
ok(/too long/.test(J('while (true) { }')), 'endless loop'); ok(/too often/.test(JUDGE.print('java', 'int f(int n) { return f(n + 1); } void main() { f(0); }').err), 'endless recursion'); ok(/long to int/.test(J('int x = 5L;')), 'long to int');
/* a wrong answer must say so */
for (const lang of ['java', 'js']) for (const p of problems) { const r = JUDGE.judge(lang, 'zzz', p); ok(!r.ok && r.error, `${p.id} zzz`); }

if (process.env.JAVA_HOME) (await import('../../guide-kit/java/real.mjs')).real({ problems, examples, ok });
console.log(`${n} checks, ${bad} failed`); if (bad) process.exitCode = 1;
