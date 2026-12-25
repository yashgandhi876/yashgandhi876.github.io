/* Runs a solution in Java or JavaScript against test cases. Used by build.mjs, and in the page by worker.js. No page parts in here. */
(() => {
  /* ---- types: "int[] twoSum(int[] nums, int target)" ---- */
  const typeOf = s => { s = s.trim(); let d = 0; while (s.endsWith('[]')) { s = s.slice(0, -2); d++; } const m = /^(\w+)(?:<(.+)>)?$/.exec(s); if (!m) throw new Error('type ' + s); return { n: m[1], a: m[2] ? cut(m[2]).map(typeOf) : [], d }; };
  const cut = s => { const r = []; let d = 0, x = ''; for (const c of s) { if (c === ',' && !d) { r.push(x); x = ''; continue; } if ('<(['.includes(c)) d++; if ('>)]'.includes(c)) d--; x += c; } if (x.trim()) r.push(x); return r; };
  const sig = s => { const m = /^(.+?) (\w+)\((.*)\)$/.exec(s.trim()); if (!m) throw new Error('signature ' + s); return { ret: m[1] === 'void' ? null : typeOf(m[1]), name: m[2], params: cut(m[3]).map(p => { const i = p.trim().lastIndexOf(' '); return { t: typeOf(p.trim().slice(0, i)), n: p.trim().slice(i + 1) }; }) }; };
  const jt = t => (t.n === 'Loop' ? 'ListNode' : t.n) + (t.a.length ? `<${t.a.map(jt).join(', ')}>` : '') + '[]'.repeat(t.d);
  /* a list as [1,2,3], a tree level by level as [1,2,null,3], a list with a circle as { list, back } */
  const NODES = { ListNode: 1, Loop: 1, TreeNode: 1 };
  const LISTS = (v, mk, set) => { const a = (v && v.list) || v || [], N = a.map(mk); N.forEach((n, i) => { if (N[i + 1]) set(n, 'next', N[i + 1]); }); if (v && v.list && v.back >= 0) set(N.at(-1), 'next', N[v.back]); return N[0] ?? null; };
  const TREES = (a, mk, set) => { if (!a || !a.length || a[0] === null) return null; const root = mk(a[0]), q = [root]; let i = 1; while (q.length && i < a.length) { const n = q.shift(); for (const side of ['left', 'right']) { if (i < a.length && a[i] !== null) { const c = mk(a[i]); set(n, side, c); q.push(c); } i++; } } return root; };
  const flatList = (n, get) => { const r = []; while (n != null) { r.push(get(n, 'val')); n = get(n, 'next'); if (r.length > 500) throw new Error('The list never ends. Is there a circle in it?'); } return r; };
  const flatTree = (n, get) => { const r = [], q = [n]; while (q.length) { const x = q.shift(); if (x == null) { r.push(null); continue; } r.push(get(x, 'val')); q.push(get(x, 'left'), get(x, 'right')); if (r.length > 2000) throw new Error('The tree never ends. Is there a circle in it?'); } while (r.length && r.at(-1) === null) r.pop(); return r; };

  /* ---- Java ---- */
  const J = globalThis.JAVA, NODE = 'class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }', TREE = 'class TreeNode { int val; TreeNode left, right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }';
  const java = (src, max) => {
    const M = J.machine({}); if (max) M.max = max; const add = (code, n) => { if (!new RegExp(`\\bclass ${n}\\b`).test(src)) J.parse(code).types.forEach(c => { M.addClass(c, null, null).lib = true; }); };
    add(NODE, 'ListNode'); add(TREE, 'TreeNode'); if (/^\s*(public\s+)?(final\s+)?class\s+Solution\b/m.test(src)) J.parse(src).types.forEach(c => M.addClass(c, null, null)); else { const pre = /^(\s*import [^;]+;)*/.exec(src)[0]; M.addClass(J.parse(`${pre} class Solution { ${src.slice(pre.length)}\n}`).types[0], null, null); }
    const E = n => J.parse(`class X { ${n} x; }`).types[0].fields[0].t, all = M.classes.get('Solution');
    const into = (v, t) => { if (v === null || v === undefined) return null; if (NODES[t.n] && !t.d) { const mk = x => M.make(t.n === 'TreeNode' ? 'TreeNode' : 'ListNode', [x]), set = (n, k, x) => { n.f[k] = x; }; return t.n === 'TreeNode' ? TREES(v, mk, set) : LISTS(v, mk, set); } if (t.d) { const u = { ...t, d: t.d - 1 }; return new M.JArr((typeof v === 'string' ? [...v] : v).map(x => into(x, u)), E(jt(u))); } if (t.n === 'List') return new M.JList(v.map(x => into(x, t.a[0]))); return t.n === 'char' || t.n === 'Character' ? new J.Chr(v) : /^double$/i.test(t.n) ? new J.Dbl(v) : /^long$/i.test(t.n) ? BigInt(v) : v; };
    const back = (v, t) => { const get = (n, k) => out(n.f[k]); if (t?.n === 'ListNode' && !t.d) return flatList(v, (n, k) => k === 'val' ? out(n.f.val) : n.f[k]); if (t?.n === 'TreeNode' && !t.d) return flatTree(v, (n, k) => k === 'val' ? get(n, k) : n.f[k]); if (v && t?.a[0] && NODES[t.a[0].n]) return v.iter().map(x => back(x, t.a[0])); return out(v); };
    const out = v => { if (v === null || v === undefined) return null; if (v instanceof J.Dbl) return v.v; if (v instanceof J.Chr) return v.c; if (typeof v === 'bigint') return Number.isSafeInteger(Number(v)) ? Number(v) : String(v); if (v instanceof M.JArr) return v.a.map(out); if (v.iter) return v.iter().map(out); if (v instanceof J.Obj || typeof v === 'object') return M.str(v); return v; };
    const names = o => { let self; const inst = () => self ||= M.make(o); return { call: (n, args, S) => M.invoke(inst(), n, args.map((a, i) => into(a, S.params[i].t))), raw: (n, args) => M.invoke(inst(), n, args), has: n => M.findAll(M.classes.get(o), n).length }; };
    const fail = e => { if (e instanceof J.Throw) { const o = e.obj; let t = M.str(o); return `${t.replace(/^java\.(lang|util)\./, '')}${o.cls.name === 'StackOverflowError' ? ': the method calls itself too often. Does it ever stop?' : ''}`; } if (e instanceof J.JavaError) return e.message; if (e instanceof RangeError) return 'StackOverflowError: the method calls itself too often. Does it ever stop?'; throw e; };
    return { M, all, into, back, names, fail, prints: () => { const s = M.out.join(''); M.out.length = 0; return s; }, fresh: () => { M.steps = 0; M.depth = 0; } };
  };

  /* ---- JavaScript ---- */
  class ListNode { constructor(val = 0, next = null) { this.val = val; this.next = next; } }
  class TreeNode { constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; } }
  /* JavaScript has no heap, so the guide gives one. order(a, b) < 0: a comes out first */
  class Heap {
    constructor(order = (a, b) => a - b) { this.a = []; this.order = order; }
    get size() { return this.a.length; }
    peek() { return this.a[0]; }
    push(x) { const a = this.a; let i = a.push(x) - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.order(a[i], a[p]) >= 0) break; [a[i], a[p]] = [a[p], a[i]]; i = p; } }
    pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; for (let i = 0; ;) { let c = 2 * i + 1; if (c + 1 < a.length && this.order(a[c + 1], a[c]) < 0) c++; if (c >= a.length || this.order(a[c], a[i]) >= 0) break; [a[i], a[c]] = [a[c], a[i]]; i = c; } } return top; }
  }
  const show = v => { if (typeof v === 'string') return `'${v}'`; if (typeof v === 'function') return `[Function: ${v.name}]`; if (v instanceof Map) return v.size ? `Map(${v.size}) { ${[...v].map(([a, b]) => `${show(a)} => ${show(b)}`).join(', ')} }` : 'Map(0) {}'; if (v instanceof Set) return v.size ? `Set(${v.size}) { ${[...v].map(show).join(', ')} }` : 'Set(0) {}'; if (Array.isArray(v)) return v.length ? `[ ${v.map(show).join(', ')} ]` : '[]'; if (v && typeof v === 'object') { const e = Object.entries(v), n = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : ''; return e.length ? `${n}{ ${e.map(([k, x]) => `${k}: ${show(x)}`).join(', ')} }` : n + '{}'; } return Object.is(v, -0) ? '-0' : typeof v === 'bigint' ? v + 'n' : String(v); };
  const js = (src, name) => { const log = [], con = { log: (...a) => { if (log.length > 500) throw new Error('It prints too much.'); log.push(a.map(x => typeof x === 'string' ? x : show(x)).join(' ')); } }; con.error = con.warn = con.info = con.log; const f = new Function('console', 'ListNode', 'TreeNode', 'Heap', `'use strict';return (() => {${src}\n;return typeof ${name} === 'undefined' ? null : ${name};})();`)(con, ListNode, TreeNode, Heap); return { f, prints: () => { const s = log.join('\n') + (log.length ? '\n' : ''); log.length = 0; return s; } }; };
  const jsIn = (v, t) => { if (NODES[t.n] && !t.d) { const mk = x => t.n === 'TreeNode' ? new TreeNode(x) : new ListNode(x), set = (n, k, x) => { n[k] = x; }; return t.n === 'TreeNode' ? TREES(v, mk, set) : LISTS(v, mk, set); } if (Array.isArray(v)) { const u = t.d ? { ...t, d: t.d - 1 } : t.a[0]; return v.map(x => jsIn(x, u)); } if (t.n === 'char' && t.d && typeof v === 'string') return [...v]; return v; };
  const jsOut = (v, t) => { const get = (n, k) => n[k]; if (t?.n === 'ListNode' && !t.d) return flatList(v, get); if (t?.n === 'TreeNode' && !t.d) return flatTree(v, get); if (v instanceof Set) v = [...v]; if (Array.isArray(v)) { const u = t?.d ? { ...t, d: t.d - 1 } : t?.a[0]; return v.map(x => jsOut(x, u)); } return v === undefined ? null : Object.is(v, -0) ? 0 : typeof v === 'bigint' ? Number(v) : v; };
  const jsFail = e => e instanceof RangeError && /call stack/i.test(e.message) ? 'RangeError: the function calls itself too often. Does it ever stop?' : `${e.name}: ${e.message}`;

  /* ---- grading ---- */
  const text = v => v === undefined ? 'nothing' : typeof v === 'string' ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(text).join(', ')}]` : v && v.list ? `${text(v.list)} (${v.back < 0 ? 'no circle' : `the last one points to place ${v.back}`})` : String(v);
  const norm = (v, how) => { if (!how || !Array.isArray(v)) return v; const k = x => JSON.stringify(x), s = a => [...a].sort((x, y) => k(x) < k(y) ? -1 : 1); return s(how === 'deep' ? v.map(x => Array.isArray(x) ? s(x) : x) : v); };
  const same = (a, b) => { if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (typeof a === 'number' && typeof b === 'number' && !(Number.isInteger(a) && Number.isInteger(b))) return Math.abs(a - b) < 1e-6; return (a ?? null) === (b ?? null); };
  const clone = v => JSON.parse(JSON.stringify(v ?? null));
  /* P: { fn, tests: [[args, want]], any } or { cls, ops: signatures, tests: [[[name, ...args], …], want] } */
  const judge = (lang, src, P) => {
    const cases = [], S = P.fn ? sig(P.fn) : null; let R, stop = null;
    const row = (call, want, got, err, log) => { const ok = !err && same(norm(got, P.any), norm(want, P.any)); cases.push({ call, want: text(want), got: err ? null : text(got), err, log, ok }); return ok; };
    const what = P.fn ? S.name : P.cls, sigs = P.cls ? Object.fromEntries(P.ops.map(o => { const s = /^\w+\(/.test(o) ? { ...sig('void ' + o), ctor: 1 } : sig(o); return [s.name, s]; })) : null;
    try { if (lang === 'java') { R = java(src); if (P.fn ? !R.names('Solution').has(S.name) : !R.M.classes.has(P.cls)) return { error: `I can’t find ${P.fn ? `the method ${S.name}` : `the class ${P.cls}`}.`, cases }; } else { R = js(src, what); if (typeof R.f !== 'function') return { error: `I can’t find ${P.fn ? `the function ${S.name}` : `the class ${P.cls}`}.`, cases }; } } catch (e) { return { error: lang === 'java' ? R ? R.fail(e) : e.message : jsFail(e), cases }; }
    const bad = e => lang === 'java' ? R.fail(e) : /never ends|too much/.test(e.message) ? e.message : jsFail(e);
    for (const [input, want] of P.tests) {
      if (P.fn) {
        const args = clone(input), call = `${S.name}(${input.map(text).join(', ')})`; let got, err = null;
        try { if (lang === 'java') { R.fresh(); const me = R.names('Solution'), a = args.map((x, i) => R.into(x, S.params[i].t)); const r = me.raw(S.name, a); got = S.ret ? R.back(r, S.ret) : R.back(a[0], S.params[0].t); } else { const a = args.map((x, i) => jsIn(x, S.params[i].t)), r = R.f(...a); if (S.ret && r === undefined) got = undefined; else got = S.ret ? jsOut(r, S.ret) : jsOut(a[0], S.params[0].t); } } catch (e) { err = bad(e); }
        if (S.ret?.n === 'char' && S.ret.d === 1 && typeof want === 'string' && Array.isArray(got)) got = got.join('');
        if (!row(call, want, got, err, R.prints())) { stop ??= cases.length - 1; if (err && /too long/.test(err)) break; }
      } else {
        const L = []; let o, err = null, got = [], k = 0;
        try { for (const [n, ...a] of clone(input)) { const s = sigs[n]; if (lang === 'java') { if (!k) R.fresh(); const x = a.map((v, i) => R.into(v, s.params[i].t)); if (s.ctor) o = R.M.make(n, x); else { const r = R.M.invoke(o, n, x); if (s.ret) got.push(R.back(r, s.ret)); } } else { const x = a.map((v, i) => jsIn(v, s.params[i].t)); if (s.ctor) o = new R.f(...x); else { if (typeof o[n] !== 'function') throw new TypeError(`the class has no method ${n}`); const r = o[n](...x); if (s.ret) got.push(jsOut(r, s.ret)); } } L.push(`${s.ctor ? 'new ' : ''}${n}(${a.map(text).join(', ')})${s.ret ? ` → ${text(got.at(-1))}` : ''}`); k++; } } catch (e) { err = `${input[k][0]}(${input[k].slice(1).map(text).join(', ')}): ${bad(e)}`; }
        const ok = row(L.join('\n'), want, got, err, R.prints()); if (!ok) { stop ??= cases.length - 1; if (!err) { const i = want.findIndex((w, j) => !same(w, got[j])), asks = input.filter(x => sigs[x[0]].ret); if (i >= 0) { cases.at(-1).at = `${asks[i][0]}(${asks[i].slice(1).map(text).join(', ')})`; cases.at(-1).want = text(want[i]); cases.at(-1).got = text(got[i]); } } }
      }
    }
    return { ok: stop === null, stop, cases };
  };
  /* an example: methods plus void main() in Java, or only the lines inside main, plain code in JavaScript. Returns what it prints. */
  const print = (lang, src) => { if (lang === 'java') { const R = java(/\bmain\s*\(/.test(src) ? src : `void main() { ${src}\n}`); let err = null; try { const c = R.names('Solution').has('main') ? null : [...R.M.classes.values()].find(c => !c.lib && R.M.findAll(c, 'main').length); if (c) R.M.stat(c.name, 'main', [new R.M.JArr([])]); else R.names('Solution').raw('main', []); } catch (e) { err = R.fail(e); } return { out: R.prints(), err }; } const log = []; let r; try { r = js(`${src}\n;`, 'undefined'); return { out: r.prints(), err: null }; } catch (e) { return { out: '', err: jsFail(e) }; } };
  /* what the editor starts with */
  const start = (lang, P) => {
    const JT = t => { if (t.n === 'Loop') return 'ListNode'; if (t.d) return JT({ ...t, d: 0 }) + '[]'.repeat(t.d); return { int: 'number', long: 'number', double: 'number', Integer: 'number', String: 'string', char: 'string', Character: 'string', boolean: 'boolean', List: t.a[0] ? JT(t.a[0]) + '[]' : '' }[t.n] || t.n; };
    const body = '  // your code\n', m = s => lang === 'java' ? `${s.ctor ? '' : (s.ret ? jt(s.ret) : 'void') + ' '}${s.name}(${s.params.map(p => `${jt(p.t)} ${p.n}`).join(', ')}) {` : `${s.ctor ? 'constructor' : s.name}(${s.params.map(p => p.n).join(', ')}) {`;
    if (P.fn) { const s = sig(P.fn); return lang === 'java' ? `${m(s)}\n${body}}` : `// ${s.params.map(p => `${p.n}: ${JT(p.t)}`).join(', ')}${s.ret ? `. Returns ${JT(s.ret)}` : `. Change ${s.params[0].n} itself`}\nfunction ${m(s)}\n${body}}`; }
    const L = P.ops.map(o => /^\w+\(/.test(o) ? { ...sig('void ' + o), ctor: 1 } : sig(o)); return `class ${P.cls} {\n${L.map(s => `  ${m(s)}\n  ${body}  }`).join('\n')}\n}`;
  };
  globalThis.JUDGE = { judge, print, start, sig, jt, text, same, norm };
})();
