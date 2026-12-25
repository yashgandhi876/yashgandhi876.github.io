/* Colours code, prints values, and runs code in a Web Worker. Used by the page, build.mjs and the tests. */
(root => {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const WORDS = 'abstract|as|declare|enum|implements|infer|interface|is|keyof|namespace|private|protected|public|readonly|satisfies|type|async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|get|if|import|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|var|while|yield';
  const TOKENS = new RegExp(`(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|('(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*"|\`(?:[^\`\\\\]|\\\\.)*\`)|(?<![.\\w$])(${WORDS})(?![\\w$]|\\s*:)`, 'g');
  /* code as HTML: comments, strings and keywords get a colour */
  const tint = code => { let out = '', at = 0; for (const m of code.matchAll(TOKENS)) { out += esc(code.slice(at, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${esc(m[0])}</span>`; at = m.index + m[0].length; } return out + esc(code.slice(at)); };

  /* a value as text, close to what a browser console shows. It is copied into the worker as source, so it must not use anything from outside. */
  function show(value, top = true, seen = []) {
    if (typeof value === 'string') return top ? value : `'${value}'`;
    if (typeof value === 'bigint') return `${value}n`;
    if (Object.is(value, -0)) return '-0';
    if (typeof value === 'function') return /^class\b/.test(Function.prototype.toString.call(value)) ? `[class ${value.name || '(anonymous)'}]` : `[Function: ${value.name || '(anonymous)'}]`;
    if (typeof value !== 'object' || value === null) return String(value);
    if (seen.includes(value)) return '[Circular]';
    const inner = x => show(x, false, [...seen, value]);
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (value instanceof Date) return isNaN(value) ? 'Invalid Date' : value.toISOString();
    if (value instanceof Promise) return 'Promise { … }';
    if (value instanceof RegExp) return String(value);
    if (Array.isArray(value)) { const parts = []; for (let i = 0; i < Math.min(value.length, 100); i++) parts.push(i in value ? inner(value[i]) : 'empty'); if (value.length > 100) parts.push(`… ${value.length - 100} more`); return `[${parts.join(', ')}]`; }
    if (value instanceof Map) return `Map(${value.size}) {${[...value].map(([k, v]) => `${inner(k)} => ${inner(v)}`).join(', ')}}`;
    if (value instanceof Set) return `Set(${value.size}) {${[...value].map(inner).join(', ')}}`;
    const proto = Object.getPrototypeOf(value), name = proto && proto !== Object.prototype ? `${proto.constructor?.name || 'Object'} ` : '';
    const parts = Object.keys(value).map(k => `${/^[\w$]+$/.test(k) ? k : `'${k}'`}: ${inner(value[k])}`);
    return name + (parts.length ? `{ ${parts.join(', ')} }` : '{}');
  }

  const PRINT = `${show}
const print = (...values) => postMessage({ line: values.map(v => show(v)).join(' ') });
for (const name of ['log', 'info', 'debug', 'warn', 'error', 'table', 'dir']) console[name] = print;
const fail = e => postMessage({ bad: e instanceof Error ? e.name + ': ' + e.message : 'Uncaught ' + show(e) });
self.addEventListener('error', e => { e.preventDefault(); fail(e.error ?? new Error(e.message)); });
self.addEventListener('unhandledrejection', e => { e.preventDefault(); fail(e.reason); });`;

  /* start a worker from source text; on(message) for each message, then end(reason) once */
  function start(source, on, end, limit) {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' })), worker = new Worker(url);
    let over = false;
    const stop = reason => { if (over) return; over = true; clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); end(reason); };
    const timer = setTimeout(() => stop('time'), limit);
    worker.onmessage = e => { if (!over) on(e.data, stop); };
    worker.onerror = e => { e.preventDefault(); if (!over) { on({ bad: e.message.replace(/^Uncaught /, '') || 'The code could not start.' }, stop); stop('error'); } };
    return stop;
  }

  /* run a code box. It ends when no timer is left, or after five seconds. */
  const run = (code, on, end) => { let lines = 0;
    const stop = start(`{ ${PRINT}
const later = self.setTimeout, clear = self.clearTimeout, live = new Set(), every = self.setInterval, clearEvery = self.clearInterval;
self.setTimeout = (fn, ms, ...args) => { const id = later(() => { live.delete(id); fn(...args); }, ms); live.add(id); return id; };
self.clearTimeout = id => { live.delete(id); clear(id); };
self.setInterval = (fn, ms, ...args) => { const id = every(fn, ms, ...args); live.add('i' + id); return id; };
self.clearInterval = id => { live.delete('i' + id); clearEvery(id); };
self.__idle = () => { let quiet = 0; const look = () => { quiet = live.size ? 0 : quiet + 1; if (quiet > 3 && !self.__open) postMessage({ idle: true }); else later(look, 15); }; later(look, 0); };
self.__fail = fail; self.__open = true; }
(async () => {
${code}
})().catch(e => self.__fail(e)).finally(() => { self.__open = false; });
self.__idle();`, (m, stop) => { if (m.idle) return stop('done'); if (++lines > 300) { on({ bad: 'Stopped: more than 300 lines.' }); return stop('many'); } on(m); }, end, 5000);
    return stop; };

  /* run an answer against its tests: resolves to a list of [ok, text] */
  const judge = (code, tests) => new Promise(done => { const got = [];
    start(`{ ${PRINT}
const same = (a, b) => { if (Object.is(a, b)) return true; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false; const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every(k => Object.hasOwn(b, k) && same(a[k], b[k])); };
self.__t = { check: (name, got, want) => { const ok = same(got, want); postMessage({ test: [ok, ok ? name : name + ': expected ' + show(want, false) + ', got ' + show(got, false)] }); }, wait: (ms, v) => new Promise(r => setTimeout(r, ms, v)), fail }; }
(async ({ check, wait }) => {
${code}
;
${tests}
})(self.__t).catch(e => self.__t.fail(e)).finally(() => postMessage({ end: true }));`, (m, stop) => { if (m.test) got.push(m.test); if (m.bad) got.push([false, m.bad]); if (m.end) stop('done'); }, why => { if (why === 'time') got.push([false, 'Stopped after 5 seconds. Is there a loop or a promise that never ends?']); done(got.length ? got : [[false, 'No test finished.']]); }, 5000); });

  /* what a run printed, and the result of a check, as HTML */
  const html = rows => { let o = '', open = false; for (const r of rows) { if (r.line !== undefined) { o += (open ? '\n' : '<pre class="o">') + esc(r.line); open = true; continue; } if (open) { o += '</pre>'; open = false; } o += `<p class="msg bad">${esc(r.bad)}</p>`; } return o + (open ? '</pre>' : ''); };
  const cases = got => `<ul class="cases">${got.map(([ok, t]) => `<li class="${ok ? 'y' : 'n'}">${esc(t)}</li>`).join('')}</ul>`;
  const rows = code => new Promise(done => { const got = []; run(code, r => got.push(r), why => { if (why === 'time') got.push({ bad: 'Stopped after 5 seconds.' }); done(got); }); });
  root.JSRUN = { esc, tint, show, run, rows, judge, html, cases };
})(globalThis);
