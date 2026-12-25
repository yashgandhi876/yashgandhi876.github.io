/* Checks the guide. node test/run.mjs: builds the pages, both languages, and a few small things.
   JAVA_HOME=… node test/run.mjs: also runs every example and every solution in a real Java and compares. */
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

if (process.env.JAVA_HOME) {
  const dir = mkdtempSync(join(tmpdir(), 'coding-')), S = JUDGE.sig, lit = (v, t) => {
    if (v === null) return 'null'; if (t.n === 'Loop') return `loop(new int[]{${v.list}}, ${v.back})`; if (t.n === 'ListNode' && !t.d) return `list(new Integer[]{${v}})`; if (t.n === 'TreeNode' && !t.d) return `tree(new Integer[]{${v.map(String)}})`;
    if (t.d) return `new ${JUDGE.jt(t)}{${v.map(x => lit(x, { ...t, d: t.d - 1 }).replace(/^new [\w[\]]+(?=\{)/, ''))}}`; if (t.n === 'List') return `new ArrayList<>(Arrays.asList(${v.map(x => lit(x, t.a[0]))}))`; if (t.n === 'char') return `'${v}'`; if (t.n === 'double') return `${v}d`; return JSON.stringify(v); };
  const HEAD = 'import java.util.*; import java.util.function.*; import java.util.stream.*;\n', main = [], put = (name, text) => writeFileSync(join(dir, name + '.java'), HEAD + text);
  put('ListNode', 'class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }');
  put('TreeNode', 'class TreeNode { int val; TreeNode left, right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }');
  problems.forEach((p, i) => { put('P' + i, `class P${i} {\n${p.sol}\n}`);
    main.push(`static void p${i}() {\n${p.tests.map(([a]) => { if (p.fn) { const s = S(p.fn), x = a.map((v, k) => lit(v, s.params[k].t)); return s.ret ? `  line(new P${i}().${s.name}(${x}));` : `  { var a0 = ${x[0]}; new P${i}().${s.name}(${['a0', ...x.slice(1)]}); line(a0); }`; } const ops = Object.fromEntries(p.ops.map(o => { const s = /^\w+\(/.test(o) ? { ...S('void ' + o), ctor: 1 } : S(o); return [s.name, s]; })); return `  { P${i}.${p.cls} o = null; List<Object> got = new ArrayList<>(); ${a.map(([m, ...v]) => { const s = ops[m], x = v.map((q, k) => lit(q, s.params[k].t)); return s.ctor ? `o = new P${i}().new ${m}(${x});` : s.ret ? `got.add(o.${m}(${x}));` : `o.${m}(${x});`; }).join(' ')} line(got); }`; }).join('\n')}\n}`); });
  examples.forEach((e, i) => { put('E' + i, `class E${i} {\n${e.java}\n}`); main.push(`static void e${i}() { var old = System.out; var b = new java.io.ByteArrayOutputStream(); System.setOut(new java.io.PrintStream(b)); new E${i}().main(); System.out.flush(); System.setOut(old); line(b.toString()); }`); });
  put('Run', `public class Run {
static ListNode list(Integer[] a) { ListNode d = new ListNode(), e = d; for (int x : a) { e.next = new ListNode(x); e = e.next; } return d.next; }
static ListNode loop(int[] a, int back) { ListNode d = new ListNode(), e = d, to = null; for (int i = 0; i < a.length; i++) { e.next = new ListNode(a[i]); e = e.next; if (i == back) to = e; } e.next = to; return d.next; }
static TreeNode tree(Integer[] a) { if (a.length == 0) return null; TreeNode root = new TreeNode(a[0]); Queue<TreeNode> q = new LinkedList<>(List.of(root)); for (int i = 1; i < a.length; ) { TreeNode n = q.poll(); if (a[i] != null) q.add(n.left = new TreeNode(a[i])); i++; if (i < a.length && a[i] != null) q.add(n.right = new TreeNode(a[i])); i++; } return root; }
static String js(Object o) { if (o == null) return "null"; if (o instanceof String || o instanceof Character) { String s = o.toString().replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"").replace("\\n", "\\\\n"); return "\\"" + s + "\\""; } if (o instanceof ListNode n) { List<Object> l = new ArrayList<>(); for (; n != null; n = n.next) l.add(n.val); return js(l); } if (o instanceof TreeNode t) { List<Object> l = new ArrayList<>(); Queue<TreeNode> q = new LinkedList<>(); q.add(t); while (!q.isEmpty()) { TreeNode x = q.poll(); if (x == null) { l.add(null); continue; } l.add(x.val); q.add(x.left); q.add(x.right); } while (l.get(l.size() - 1) == null) l.remove(l.size() - 1); return js(l); } if (o.getClass().isArray()) { List<Object> l = new ArrayList<>(); for (int i = 0; i < java.lang.reflect.Array.getLength(o); i++) l.add(java.lang.reflect.Array.get(o, i)); return js(l); } if (o instanceof Collection<?> c) return c.stream().map(Run::js).collect(Collectors.joining(",", "[", "]")); return o.toString(); }
static void line(Object o) { System.out.println(js(o)); }
${main.join('\n')}
public static void main(String[] z) { ${problems.map((_, i) => `p${i}();`).join(' ')} ${examples.map((_, i) => `e${i}();`).join(' ')} } }`);
  const bin = x => join(process.env.JAVA_HOME, 'bin', x), env = { ...process.env }; delete env._JAVA_OPTIONS; delete env.JAVA_TOOL_OPTIONS; mkdirSync(join(dir, 'out')); execFileSync(bin('javac'), ['-nowarn', '-d', join(dir, 'out'), '-cp', dir, join(dir, 'Run.java')], { env, cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
  const L = execFileSync(bin('java'), ['-cp', join(dir, 'out'), 'Run'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim().split('\n').map(x => JSON.parse(x)); let k = 0;
  for (const p of problems) for (const [a, want] of p.tests) { let got = L[k++]; if (got === null && (/^ListNode|^TreeNode/.test(p.fn))) got = []; ok(JUDGE.same(JUDGE.norm(got, p.any), JUDGE.norm(want, p.any)), `real Java, ${p.id} ${JSON.stringify(a)}: ${JSON.stringify(got)}`); }
  for (const e of examples) { const got = L[k++]; ok(got === e.out, `real Java, ${e.file} ${e.label}:\n${got}\nbut the page prints\n${e.out}`); } ok(k === L.length, 'all lines read');
  console.log(`real Java: ${problems.length} solutions, ${examples.length} examples`);
}
console.log(`${n} checks, ${bad} failed`); if (bad) process.exitCode = 1;
