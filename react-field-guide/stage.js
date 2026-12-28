/* The page in which the reader's React code runs. Sucrase turns JSX into JavaScript here, in the browser. */
(() => {
  const { transform, mods, cleanup } = RC, { createElement } = mods.react, send = m => parent.postMessage(m, '*'), rootEl = document.getElementById('root');
  const all = Object.create(null); for (const [m, e] of Object.entries(mods)) for (const k of Object.keys(e)) if (!/^(_|UNSAFE|default$|version$)/.test(k)) all[k] ??= e[k];
  const clean = e => String(e?.message ?? e).replace(/ \(?https?:\S+/g, '').replace(/^(Error|Uncaught Error): /, '').split('\n').slice(0, 5).join('\n').trim().slice(0, 600);
  const show = v => typeof v === 'string' ? v : v instanceof Error ? clean(v) : typeof v === 'function' ? `function ${v.name}` : (() => { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } })();
  const logs = [], errors = [], warns = [];
  console.log = (...a) => { const t = a.map(show).join(' '); logs.push(t); send({ log: t }); };
  const fail = (e, stop) => { const t = clean(e); if (!errors.includes(t)) { errors.push(t); send({ err: t, stop }); } };
  /* React's own warnings: fill in the %s, leave out the component list and the links */
  const warn = (...a) => { if (a[0] instanceof Error) return fail(a[0]); let t = String(a.shift()).replace(/%[sdo]/g, () => show(a.shift() ?? '')); t = t.replace(/:? \(?https?:\S+/g, '').replace(/ For more information, read the Rules of Hooks/, '').replace(/\s*(See|Learn more|Read more)[^\n]*https?:\S+[^\n]*/g, '').split(/\n\s+at |\n\n {2}[.<]/)[0].replace(/\s*\n+\s*/g, '\n').trim(); if (!t || /not wrapped in act|act\(/.test(t) || warns.includes(t)) return; warns.push(t); send({ warn: 'React warns: ' + t.slice(0, 500) }); };
  console.error = warn; console.warn = warn; console.info = () => {};

  /* Safari ignores focus() in this frame until the reader has touched it, so userEvent would type into nothing. Then the focus is acted out: the events, and document.activeElement. */
  { const real = Object.getOwnPropertyDescriptor(Document.prototype, 'activeElement').get, P = HTMLElement.prototype, focus = P.focus, blur = P.blur, can = 'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled),a[href],[tabindex]'; let now = null;
    const tell = (n, to, ...types) => types.forEach(t => n.dispatchEvent(new FocusEvent(t, { bubbles: /in|out/.test(t), composed: true, relatedTarget: to })));
    const leave = to => { const old = now; now = null; if (old?.isConnected) tell(old, to, 'blur', 'focusout'); };
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => now?.isConnected ? now : real.call(document) });
    P.focus = function (o) { focus.call(this, o); if (real.call(document) === this) { now = null; return; } if (now === this || !this.isConnected || !this.matches(can)) return; leave(this); now = this; tell(this, null, 'focus', 'focusin'); };
    P.blur = function () { if (now === this) leave(null); else blur.call(this); };
    addEventListener('focusin', e => { if (e.isTrusted) now = null; }, true); }

  /* ---- a small server for fetch, and a stand-in for localStorage ---- */
  const db = { products: [{ id: 1, name: 'Masala Tea', price: 120 }, { id: 2, name: 'Filter Coffee', price: 250 }, { id: 3, name: 'Green Tea', price: 180 }, { id: 4, name: 'Clay Cup', price: 90 }], users: [{ id: 1, name: 'Asha', city: 'Pune' }, { id: 2, name: 'Bilal', city: 'Delhi' }, { id: 3, name: 'Chitra', city: 'Goa' }] };
  const asked = []; let failNext = 0;
  const fetch = async (input, init = {}) => { const req = typeof input === 'object' && 'url' in input ? input : null, signal = init.signal || req?.signal, method = (init.method || req?.method || 'GET').toUpperCase(), text = init.body ?? (req && method !== 'GET' ? await req.text() : undefined);
    const url = new URL(req?.url || input, 'https://shop.example'), [, , list, id] = url.pathname.split('/'), call = { method, url: url.pathname + url.search, cancelled: false }; asked.push(call);
    const q = (url.searchParams.get('q') || '').toLowerCase(), wait = (q && q.length < 2) || (list === 'users' && id === '1') ? 400 : 150;
    await new Promise((ok, no) => { const stop = () => { call.cancelled = true; clearTimeout(t); no(signal.reason ?? new DOMException('The request was aborted.', 'AbortError')); }; const t = setTimeout(() => { signal?.removeEventListener('abort', stop); ok(); }, wait); if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop); });
    const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (failNext > 0) { failNext--; return answer(503, { message: 'Service Unavailable' }); }
    if (list === 'broken') return answer(500, { message: 'Server Error' }); if (!db[list]) return answer(404, { message: 'Not Found' });
    if (method === 'GET') { const b = id ? db[list].find(x => x.id === +id) : db[list].filter(x => x.name.toLowerCase().includes(q)); return b ? answer(200, b) : answer(404, { message: 'Not Found' }); }
    const body = text ? JSON.parse(text) : {};
    if (method === 'POST') { const b = { id: db[list].length + 1, ...body }; db[list].push(b); return answer(201, b); }
    if (method === 'DELETE') { db[list] = db[list].filter(x => x.id !== +id); return answer(200, null); }
    const x = db[list].find(x => x.id === +id); return x ? answer(200, Object.assign(x, body)) : answer(404, { message: 'Not Found' }); };
  globalThis.fetch = fetch; const NativeRequest = globalThis.Request; globalThis.Request = class extends NativeRequest { constructor(u, o) { super(typeof u === 'string' ? new URL(u, 'https://shop.example').href : u, o); } };
  const kept = new Map(), localStorage = { getItem: k => kept.has(k) ? kept.get(k) : null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: k => { kept.delete(k); }, clear: () => kept.clear() };

  /* ---- a small test runner, for the chapter about testing ---- */
  const same = (a, b) => a === b || Object.is(a, b) || (a && b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])));
  const say = t => { throw Object.assign(new Error(t), { check: 1 }); }, norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const fn = impl => { const f = (...a) => { f.mock.calls.push(a); return impl?.(...a); }; f.mock = { calls: [] }; return f; };
  const M = { toBe: (a, b) => [Object.is(a, b), show(b)], toEqual: (a, b) => [same(a, b), show(b)], toBeInTheDocument: a => [!!a && document.contains(a), 'something on the page'], toHaveTextContent: (a, b) => [b instanceof RegExp ? b.test(norm(a?.textContent)) : norm(a?.textContent).includes(b), String(b), norm(a?.textContent)], toBeDisabled: a => [a.disabled, 'a disabled element'], toBeEnabled: a => [!a.disabled, 'an enabled element'], toHaveValue: (a, b) => [a.value === b, show(b), a.value], toBeChecked: a => [a.checked, 'a ticked box'], toHaveLength: (a, b) => [a.length === b, `length ${b}`, `length ${a.length}`], toBeNull: a => [a === null, 'null'], toBeTruthy: a => [!!a, 'something truthy'], toContain: (a, b) => [a.includes(b), show(b)], toHaveBeenCalled: a => [a.mock.calls.length > 0, 'a call', 'no call'], toHaveBeenCalledTimes: (a, b) => [a.mock.calls.length === b, `${b} calls`, `${a.mock.calls.length} calls`], toHaveBeenCalledWith: (a, ...b) => [a.mock.calls.some(c => same(c, b)), `a call with ${b.map(show).join(', ')}`, `calls: ${a.mock.calls.map(c => c.map(show).join(', ')).join(' | ') || 'none'}`] };
  const expect = a => { const make = not => Object.fromEntries(Object.entries(M).map(([k, f]) => [k, (...b) => { const [ok, want, got] = f(a, ...b); if (!!ok === not) say(`expected ${not ? 'not ' : ''}${want}, got ${got ?? (a instanceof Element ? `<${a.localName}>` : show(a))}`); }])); return { ...make(false), not: make(true) }; };
  let cases = []; const test = (name, f) => cases.push({ name, f }), testing = { test, it: test, expect, vi: { fn }, describe: (name, f) => f() };

  const compile = code => {
    const body = code.replace(/^\s*import\s+(?:type\s+)?(?:[\w$]+\s*,?\s*)?(?:\{[^}]*\}|\*\s+as\s+\w+)?\s*(?:from\s+)?(['"])([^'"]+)\1;?[ \t]*$/gm, (_, q, m) => { if (!mods[m] && m !== 'vitest') throw new Error(`This practice page has no “${m}”. It has React, Redux Toolkit, React Router and Testing Library.`); return ''; }).replace(/^export\s+(?:default\s+)?(?=class|const|let|function|async|interface|type)/gm, '');
    const s = transform(body, { transforms: ['typescript', 'jsx'], jsxRuntime: 'classic', production: true, disableESTransforms: true }).code;
    const comps = [...s.matchAll(/^(?:function\s+([A-Z]\w*)|class\s+([A-Z]\w*)|const\s+([A-Z]\w*)\s*=\s*(?:\(|\w+\s*=>|(?:React\.)?(?:memo|forwardRef|lazy)\())/gm)].map(m => m[1] || m[2] || m[3]), main = comps.includes('App') ? 'App' : comps.at(-1);
    const names = { ...all, ...testing, React: mods.react, fetch, localStorage }, used = Object.keys(names).filter(k => new RegExp(`(?<![\\w$.])${k.replace(/\$/g, '\\$')}(?![\\w$])|\\.\\.\\.${k}\\b`).test(s));
    return new Function(...used, `"use strict";{${s}\n;return ${main || 'null'};}`)(...used.map(k => names[k])); };

  const sleep = ms => new Promise(r => setTimeout(r, ms)), settle = () => sleep(25);
  let root, src;
  const runTests = async list => { const res = []; for (const c of list) { try { await c.f(); res.push({ name: c.name, ok: true }); } catch (e) { res.push({ name: c.name, ok: false, text: clean(e).split('\n')[0] }); } cleanup(); } return res; };
  const Results = ({ list }) => createElement('div', null, list.map((r, i) => createElement('p', { key: i, className: r.ok ? 'pass' : 'bad' }, `${r.ok ? '✓' : '✗'} ${r.name}${r.text ? ': ' + r.text : ''}`)));
  let results = null;
  const start = async code => { src = code; cases = []; const App = compile(code);
    root = mods['react-dom/client'].createRoot(rootEl, { unstable_strictMode: /<StrictMode>/.test(code), onUncaughtError: e => fail(e, true), onCaughtError: e => { logs.push('caught: ' + clean(e)); send({ log: 'An error boundary caught: ' + clean(e) }); }, onRecoverableError: e => warn(clean(e)) });
    if (cases.length) { results = await runTests(cases); root.render(createElement(Results, { list: results })); }
    else { if (!App) throw new Error('There is no component yet. Write a function whose name starts with a capital letter.'); root.render(createElement(App)); }
    /* a slow phone needs a moment for the first drawing */ for (let i = 0; i < 100 && !rootEl.hasChildNodes() && !errors.length; i++) await sleep(10);
    await settle(); };

  /* ---- what a task's test lines can use ---- */
  const setValue = (n, v) => { Object.getOwnPropertyDescriptor(n instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : n instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(n, v); };
  const bare = () => src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  const H = {
    $: s => rootEl.querySelector(s), $$: s => [...rootEl.querySelectorAll(s)], sleep, settle, logs, asked, errors, warns, saved: k => localStorage.getItem(k),
    text: s => { const n = s ? H.$(s) : rootEl; if (!n) say(`There is no <${s}> on the page.`); return norm(n.textContent); },
    texts: s => H.$$(s).map(n => norm(n.textContent)),
    btn: t => H.$$('button,a,[role=tab],[role=button]').find(b => norm(b.textContent) === t || b.getAttribute('aria-label') === t) || (/^[.#[a-z][^ ]*$/.test(t) ? H.$(t) : null) || say(`I can't find a button “${t}”.`),
    click: async (t, n = 1) => { for (let i = 0; i < n; i++) { (typeof t === 'string' ? H.btn(t) : t).click(); await settle(); } },
    type: async (s, v) => { const n = typeof s === 'string' ? H.$(s) || say(`There is no <${s}> on the page.`) : s; n.focus(); if (n.type === 'checkbox') { if (n.checked !== v) n.click(); } else { setValue(n, v); n.dispatchEvent(new Event(n.localName === 'select' ? 'change' : 'input', { bubbles: true })); } await settle(); },
    key: async (s, k) => { (H.$(s) || say(`There is no <${s}> on the page.`)).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await settle(); },
    hover: async (s, on = true) => { H.$(s).dispatchEvent(new MouseEvent(on ? 'mouseover' : 'mouseout', { bubbles: true, relatedTarget: document.body })); await settle(); },
    blur: async s => { const n = H.$(s); n.focus(); n.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); await settle(); },
    submit: async (s = 'form') => { (H.$(s) || say('There is no <form> on the page.')).requestSubmit(); await settle(); },
    leave: async () => { root.unmount(); await settle(); },
    count: re => logs.filter(l => re.test(l)).length,
    results: () => results || say('There is no test yet. Write test(\'…\', () => { … }).'),
    withBug: async (a, b) => { const s = src.replace(a, b); if (s === src) say('Leave the component as it is, and write only the test.'); cases = []; compile(s); return runTests(cases); },
    eq: (a, b, where) => { const one = v => typeof v === 'string' ? norm(v) : show(v), nice = v => Array.isArray(v) ? (v.length ? v.map(x => `“${one(x)}”`).join(', ') : 'nothing') : `“${one(v)}”`; if (Array.isArray(a) ? JSON.stringify(a) !== JSON.stringify(b) : one(a) !== one(b)) say(`${where}: expected ${nice(b)}, your app shows ${nice(a)}.`); },
    ok: (c, t) => { if (!c) say(t); }, uses: (re, t) => { if (!re.test(bare())) say(t); }, not: (re, t) => { if (re.test(bare())) say(t); },
    quiet: () => { if (warns.length) say('React warns about something. Read the message below.'); },
    failNext: n => { failNext = n; },
  };
  /* asked for at the end of a run too: a frame that is not in view doesn't watch its size */
  const size = () => send({ h: Math.ceil(document.body.getBoundingClientRect().height) + 2 });
  const Async = (async () => {}).constructor;
  const go = async ({ src: code, test: lines, wait = 60 }) => {
    try { await start(code); } catch (e) { fail(e, true); return; }
    if (!lines) { await sleep(wait); size(); return send({ done: { ok: !errors.length, text: errors[0] || '', html: rootEl.innerHTML, warns } }); }
    const broken = () => { if (errors.length) say('React reports an error. Read the message below.'); };
    try { broken(); for (const l of lines) { await new Async(...Object.keys(H), l)(...Object.values(H)); broken(); } size(); send({ done: { ok: true, warns } }); }
    catch (e) { size(); send({ done: { ok: false, text: e.check ? e.message : 'The check stopped: ' + clean(e), warns } }); }
  };
  addEventListener('error', e => { e.preventDefault(); fail(e.error || e.message); }); addEventListener('unhandledrejection', e => { e.preventDefault(); if (e.reason?.name !== 'AbortError') fail(e.reason); });
  /* a form or link that React does not stop would load this small page again */
  addEventListener('submit', e => { if (!e.defaultPrevented) { e.preventDefault(); fail('The form was sent, and the page would load again. Call e.preventDefault() in onSubmit.'); } });
  addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && !e.defaultPrevented) { e.preventDefault(); warn(`This link would load the whole page again: ${a.getAttribute('href')}`); } });
  let once = false; addEventListener('message', e => { if (e.source !== parent || once || !e.data?.src) return; once = true; go(e.data); });
  new ResizeObserver(size).observe(document.body);
  send({ ready: 1 });
})();
