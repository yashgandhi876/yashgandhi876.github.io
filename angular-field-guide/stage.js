/* The page in which the reader's Angular code runs. Angular's own compiler (JIT) builds it here, in the browser. */
(() => {
  const { transform, mods, testing } = NG, core = mods['@angular/core'], send = m => parent.postMessage(m, '*'), root = () => document.querySelector('app-root');
  const all = Object.create(null); for (const [m, e] of Object.entries(mods)) for (const k of Object.keys(e)) if (!/^[ɵ_]/.test(k)) all[k] ??= m;
  const clean = e => { let t = String(e?.message ?? e); if (e?.status !== undefined && e?.name === 'HttpErrorResponse') t = `HttpErrorResponse: ${e.status} ${e.statusText}`; return t.replace(/\s*Find more at https?:\S+/g, '').replace(/^(Error|ERROR)\b:? ?/, '').split('\n').slice(0, 6).join('\n').trim().slice(0, 600); };
  const show = v => typeof v === 'string' ? v : v instanceof Error ? clean(v) : (() => { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } })();
  const logs = [], errors = [];
  console.log = (...a) => { const t = a.map(show).join(' '); if (/^Angular is running/.test(t)) return; logs.push(t); send({ log: t }); };
  const fail = (e, stop) => { const t = clean(e); if (!errors.includes(t)) { errors.push(t); send({ err: t, stop }); } };
  console.error = (...a) => fail(a.map(x => x instanceof Error ? clean(x) : typeof x === 'string' ? x : '').join(' ')); console.warn = () => {};

  /* ---- TypeScript with decorators → JavaScript that the browser can run ---- */
  /* index just after the bracket that closes the one at i; knows strings, templates and comments */
  const skip = (s, i) => { const q = s[i];
    if (q === '"' || q === "'") { for (i++; s[i] !== q && i < s.length; i++) if (s[i] === '\\') i++; return i + 1; }
    if (q === '`') { for (i++; s[i] !== '`' && i < s.length;) { if (s[i] === '\\') i += 2; else if (s[i] === '$' && s[i + 1] === '{') i = skip(s, i + 1); else i++; } return i + 1; }
    if (s.startsWith('//', i)) { const n = s.indexOf('\n', i); return n < 0 ? s.length : n; }
    if (s.startsWith('/*', i)) return s.indexOf('*/', i) + 2;
    if (q === '/' && /[(,=:[!&|?{};]\s*$/.test(s.slice(Math.max(0, i - 6), i))) { let set = false; for (i++; (s[i] !== '/' || set) && i < s.length; i++) { if (s[i] === '\\') i++; else if (s[i] === '[') set = true; else if (s[i] === ']') set = false; } return i + 1; }
    if ('([{'.includes(q)) { for (i++; !')]}'.includes(s[i]) && i < s.length;) i = skip(s, i); return i + 1; }
    return i + 1; };
  const args = s => { const out = []; let a = 0; for (let i = 0; i < s.length;) { if (s[i] === ',') { out.push(s.slice(a, i)); a = ++i; } else i = skip(s, i); } if (s.slice(a).trim()) out.push(s.slice(a)); return out; };
  /* input(), output(), model() and viewChild() need a note on the class; Angular's own build tool does the same */
  const members = (name, body) => { let out = '', depth0 = 0, m; const re = /^\s*(?:(?:readonly|static)\s+)?(#?[\w$]+)\s*=\s*(input|model|output|outputFromObservable|viewChild|viewChildren|contentChild|contentChildren)(\.required)?\s*\(/;
    while (depth0 < body.length) { if ((m = body.slice(depth0).match(re)) && (depth0 === 0 || /[;\n}]/.test(body[depth0 - 1]) || /[;\n}]/.test(body[depth0]))) { const open = depth0 + m[0].length - 1, end = skip(body, open), a = args(body.slice(open + 1, end - 1)), [, p, kind, req] = m, P = `(${name}.prototype, '${p}')`;
        if (kind === 'input' || kind === 'model') { const o = `...(${a[req ? 0 : 1] || '{}'})`; out += `;__core.Input({ ${o}, isSignal: true, required: ${!!req}, transform: undefined })${P}`; if (kind === 'model') out += `;__core.Output(((${a[req ? 0 : 1] || '{}'}).alias || '${p}') + 'Change')${P}`; }
        else if (kind.startsWith('output')) out += `;__core.Output((${a[kind === 'output' ? 0 : 1] || '{}'}).alias)${P}`;
        else out += `;__core.${kind[0].toUpperCase() + kind.slice(1)}(${a[0]}, { ...(${a[1] || '{}'}), isSignal: true })${P}`;
        depth0 = end; } else depth0 = skip(body, depth0); }
    return out; };
  /* the older style: @Input(), @Output(), @HostListener() … in front of a member, and services in the constructor */
  const older = (name, body) => { let b = '', out = ''; for (let i = 0; i < body.length;) { const m = body[i] === '@' && body.slice(i).match(/^@(\w+)\s*\(/); if (!m) { const e = skip(body, i); b += body.slice(i, e); i = e; continue; }
      const e = skip(body, i + m[0].length - 1), n = body.slice(e).match(/^[\s\n]*(?:@[^\n]*\n\s*)?(?:readonly\s+)?(?:(?:set|get)\s+(?=[\w$]+\s*\())?([\w$]+)/); out += `;__dec(${body.slice(i + 1, e)}, ${name}.prototype, '${n[1]}')`; i = e; }
    return [b, out]; };
  const dec = (d, proto, k) => { const old = Object.getOwnPropertyDescriptor(proto, k); d(proto, k, old); };
  const compile = src => {
    const names = new Map(), own = new Set();
    let s = src.replace(/^\s*import\s+(?:type\s+)?(?:\{([^}]*)\}|\*\s+as\s+\w+|\w+)\s+from\s+(['"])([^'"]+)\2;?/gm, (_, list, q, m) => { if (!mods[m]) throw new Error(`This practice page has no “${m}”. It has Angular and RxJS.`); return ''; }).replace(/^export\s+(default\s+)?(?=class|const|let|function|interface|type|enum|abstract|async)/gm, '');
    s = transform(s, { transforms: ['typescript'], disableESTransforms: true }).code.replace(/\bexport\s+(?:default\s+)?(?=class\b)/g, '');
    for (const m of s.matchAll(/\b(?:class|const|let|var|function)\s+([\w$]+)/g)) own.add(m[1]);
    for (const m of s.matchAll(/[A-Za-z_$][\w$]*/g)) if (all[m[0]] && !own.has(m[0])) names.set(m[0], mods[all[m[0]]][m[0]]);
    let out = '', i = 0, decs = [], classes = [];
    while (i < s.length) { const rest = s.slice(i, i + 400); let m;
      if (s[i] === '@' && (m = rest.match(/^@(\w+)\s*\(/))) { const e = skip(s, i + m[0].length - 1); decs.push(s.slice(i + 1, e)); i = e; continue; }
      if (/\bclass$/.test(s.slice(Math.max(0, i - 5), i)) && (m = rest.match(/^\s+([\w$]+)[^{]*\{/)) ) { const open = i + m[0].length - 1, e = skip(s, open); const [body, extra] = older(m[1], s.slice(open + 1, e - 1)); out += s.slice(i, open + 1) + body + '}' + members(m[1], body) + extra + decs.reverse().map(d => `;${d}(${m[1]})`).join('') + ';'; classes.push([m[1], decs.join()]); decs = []; i = e; continue; }
      const e = skip(s, i); out += s.slice(i, e); i = e; }
    const comps = classes.filter(c => /^Component|,Component/.test(c[1])).map(c => c[0]);
    if (!comps.length) throw new Error('There is no @Component class yet.');
    const main = comps.includes('App') ? 'App' : comps.at(-1);
    return new Function(...names.keys(), '__core', '__dec', `"use strict";${out}\n;return { App: ${main}, config: typeof appConfig === 'undefined' ? {} : appConfig };`)(...names.values(), core, dec);
  };

  /* ---- a small server, for HttpClient and httpResource ---- */
  const DATA = () => ({ products: [{ id: 1, name: 'Masala Tea', price: 120 }, { id: 2, name: 'Filter Coffee', price: 250 }, { id: 3, name: 'Green Tea', price: 180 }, { id: 4, name: 'Clay Cup', price: 90 }], users: [{ id: 1, name: 'Asha', city: 'Pune' }, { id: 2, name: 'Bilal', city: 'Delhi' }, { id: 3, name: 'Chitra', city: 'Goa' }] });
  const db = DATA(), asked = []; let failNext = 0;
  const { HttpResponse, HttpErrorResponse, HttpBackend } = mods['@angular/common/http'], { Observable } = mods.rxjs;
  const backend = { handle: req => new Observable(o => {
    const url = new URL(req.urlWithParams, 'https://shop.example'), [, , list, id] = url.pathname.split('/'), call = { method: req.method, url: url.pathname + url.search, headers: Object.fromEntries(req.headers.keys().map(k => [k, req.headers.get(k)])), cancelled: false }; asked.push(call); let open = true;
    const q = (url.searchParams.get('q') || '').toLowerCase(), wait = q && q.length < 2 ? 400 : 150;
    const t = setTimeout(() => { open = false; const bad = (status, statusText) => o.error(new HttpErrorResponse({ status, statusText, url: req.url }));
      if (failNext > 0) { failNext--; return bad(503, 'Service Unavailable'); }
      if (list === 'broken') return bad(500, 'Server Error');
      if (!db[list]) return bad(404, 'Not Found');
      let body; if (req.method === 'GET') { body = id ? db[list].find(x => x.id === +id) : db[list].filter(x => x.name.toLowerCase().includes(q)); if (!body) return bad(404, 'Not Found'); }
      else if (req.method === 'POST') { body = { id: db[list].length + 1, ...req.body }; db[list].push(body); }
      else if (req.method === 'DELETE') { db[list] = db[list].filter(x => x.id !== +id); body = null; }
      else { const x = db[list].find(x => x.id === +id); if (!x) return bad(404, 'Not Found'); body = Object.assign(x, req.body); }
      o.next(new HttpResponse({ status: 200, statusText: 'OK', url: req.url, body: structuredClone(body) })); o.complete(); }, wait);
    return () => { if (open) { call.cancelled = true; clearTimeout(t); } }; }) };

  let ref, src;
  const start = async code => {
    src = code; const { App, config } = compile(code); if (!core.reflectComponentType(App)) throw new Error('App is not a component.');
    const sel = core.reflectComponentType(App).selector; if (sel && sel !== 'app-root') { const n = document.createElement(sel); root().replaceWith(n); }
    const app = await mods['@angular/platform-browser'].createApplication({ providers: [...(config.providers || []), { provide: core.ErrorHandler, useValue: { handleError: e => fail(e?.rejection || e) } }, { provide: mods['@angular/common'].LocationStrategy, useClass: testing.MockLocationStrategy }, { provide: HttpBackend, useValue: backend }, { provide: mods['@angular/common/http'].HttpXsrfTokenExtractor, useValue: { getToken: () => null } }] });
    ref = app.bootstrap(App, document.querySelector(sel && sel !== 'app-root' ? sel : 'app-root')); await settle(); return app; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const settle = async () => { await sleep(20); };

  /* ---- what a task's test lines can use ---- */
  const host = () => ref.location.nativeElement;
  const say = t => { throw Object.assign(new Error(t), { check: 1 }); };
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const H = {
    $: s => host().querySelector(s), $$: s => [...host().querySelectorAll(s)], sleep, settle, logs, asked, errors,
    text: s => { const n = s ? H.$(s) : host(); if (!n) say(`There is no <${s}> on the page.`); return norm(n.textContent); },
    texts: s => H.$$(s).map(n => norm(n.textContent)),
    btn: t => H.$$('button,a,[role=tab]').find(b => norm(b.textContent) === t || b.getAttribute('aria-label') === t) || (/^[.#[a-z]/.test(t) ? H.$(t) : null) || say(`I can't find a button “${t}”.`),
    click: async (t, n = 1) => { for (let i = 0; i < n; i++) { (typeof t === 'string' ? H.btn(t) : t).click(); await settle(); } },
    type: async (s, v) => { const n = typeof s === 'string' ? H.$(s) || say(`There is no <${s}> on the page.`) : s; n.focus(); if (n.type === 'checkbox') { if (n.checked !== v) n.click(); } else { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); } await settle(); },
    blur: async s => { const n = H.$(s); n.focus(); n.blur(); n.dispatchEvent(new Event('blur')); await settle(); },
    submit: async (s = 'form') => { H.$(s).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); await settle(); },
    eq: (a, b, where) => { const one = v => typeof v === 'string' ? norm(v) : show(v), nice = v => Array.isArray(v) ? (v.length ? v.map(x => `“${one(x)}”`).join(', ') : 'nothing') : `“${one(v)}”`; if (Array.isArray(a) ? JSON.stringify(a) !== JSON.stringify(b) : one(a) !== one(b)) say(`${where}: expected ${nice(b)}, your app shows ${nice(a)}.`); },
    ok: (c, t) => { if (!c) say(t); }, uses: (re, t) => { if (!re.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))) say(t); }, not: (re, t) => { if (re.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))) say(t); },
    failNext: n => { failNext = n; },
  };
  /* asked for at the end of a run too: a frame that is not in view doesn't watch its size */
  const size = () => send({ h: Math.ceil(document.body.getBoundingClientRect().height) + 2 });
  const Async = (async () => {}).constructor;
  const go = async ({ src: code, test, wait = 60 }) => {
    try { await start(code); } catch (e) { fail(e, true); return; }
    if (!test) { await sleep(wait); size(); if (!host().childNodes.length && errors.length) return send({ done: { ok: false, text: errors[0] } }); return send({ done: { ok: !errors.length, text: errors[0] || '', html: host().innerHTML } }); }
    try { if (errors.length) say('Angular reports an error. Read the message below.'); for (const l of test) { await new Async(...Object.keys(H), l)(...Object.values(H)); if (errors.length) say('Angular reports an error. Read the message below.'); } size(); send({ done: { ok: true } }); }
    catch (e) { size(); send({ done: { ok: false, text: e.check ? e.message : 'The check stopped: ' + clean(e) } }); }
  };
  addEventListener('error', e => { e.preventDefault(); fail(e.error || e.message); }); addEventListener('unhandledrejection', e => { e.preventDefault(); fail(e.reason); });
  addEventListener('submit', e => e.preventDefault());
  let once = false; addEventListener('message', e => { if (e.source !== parent || once || !e.data?.src) return; once = true; go(e.data); });
  new ResizeObserver(size).observe(document.body);
  send({ ready: 1 });
})();
