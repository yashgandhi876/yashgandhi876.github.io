/* Node's event loop, rebuilt for the browser: ticks, microtasks, timers, I/O, immediates and close callbacks, in Node's order. */
import EventEmitter from 'events';
const now = () => performance.now(), t0 = now(), realTimeout = globalThis.setTimeout.bind(globalThis), realClear = globalThis.clearTimeout.bind(globalThis), chan = new MessageChannel(), wait = [];
chan.port1.onmessage = () => wait.shift()(); const macro = () => new Promise(r => { wait.push(r); chan.port2.postMessage(0); });
let ticks = [], timers = [], immediates = [], io = [], closing = [], seq = 0, pending = 0, dead = null, wake = null, nap = 0; const poke = () => { if (wake) { realClear(nap); const w = wake; wake = null; w(); } };

export class Exit extends Error {}
export const process = new EventEmitter(); process.setMaxListeners(0);
Object.assign(process, { title: 'node', version: 'v26.15.1', versions: { node: '26.15.1', v8: '14' }, platform: 'linux', arch: 'x64', pid: 4242, ppid: 1, argv: ['/usr/bin/node', '/app/main.js'], env: { NODE_ENV: undefined, HOME: '/home/asha', PATH: '/usr/bin' }, execArgv: [], exitCode: undefined, browser: false,
  cwd: () => '/app', uptime: () => (now() - t0) / 1000, memoryUsage: () => ({ rss: 5e7, heapTotal: 2e7, heapUsed: 1e7, external: 1e6, arrayBuffers: 1e4 }), hrtime: Object.assign(p => { const t = now(), s = Math.floor(t / 1000), n = Math.floor(t % 1000 * 1e6); return p ? [s - p[0] - (n < p[1] ? 1 : 0), (n - p[1] + 1e9) % 1e9] : [s, n]; }, { bigint: () => BigInt(Math.round(now() * 1e6)) }),
  nextTick(fn, ...a) { if (typeof fn !== 'function') throw new TypeError('The "callback" argument must be of type function. Received ' + fn); ticks.push(() => fn(...a)); poke(); }, emitWarning(w) { process.emit('warning', w); },
  exit(code) { if (code !== undefined) process.exitCode = code; quit(process.exitCode ?? 0); throw new Exit(); }, kill() {}, on: process.on });
delete process.env.NODE_ENV;
const quit = code => { if (!dead) { dead = { code }; process.emit('exit', code); poke(); } };
export const state = { onCrash: () => {}, limit: 4000 };
export const crash = (e, kind = 'uncaughtException') => { if (e instanceof Exit || dead) return; if (process.listenerCount(kind)) { try { process.emit(kind, e, kind === 'unhandledRejection' ? Promise.resolve() : kind); } catch (x) { if (!(x instanceof Exit)) { state.onCrash(x); quit(1); } } return; } if (kind === 'unhandledRejection' && process.listenerCount('uncaughtException')) return crash(e); state.onCrash(e); process.exitCode = 1; quit(1); };

/* after each callback: all ticks, then all microtasks, until both are empty */
const settle = async () => { do { while (ticks.length && !dead) { const t = ticks.shift(); try { t(); } catch (e) { crash(e); } } await macro(); } while (ticks.length && !dead); };
const call = async f => { if (dead) return; try { f(); } catch (e) { crash(e); } await settle(); };

class Timeout { constructor(f, ms, a, every) { this.f = f; this.ms = !(ms >= 1 && ms <= 2147483647) ? 1 : Math.trunc(ms); this.a = a; this.every = every; this.alive = true; this.counts = true; this.set(); }
  set() { this.due = now() + this.ms; this.seq = seq++; timers.push(this); poke(); } unref() { this.counts = false; poke(); return this; } ref() { this.counts = true; return this; } hasRef() { return this.counts; } refresh() { drop(this); this.alive = true; this.set(); return this; } [Symbol.toPrimitive]() { return (this.id ??= ++seq); } [Symbol.dispose]() { drop(this); } }
const drop = t => { if (t instanceof Timeout) { t.alive = false; timers = timers.filter(x => x !== t); poke(); } else if (t !== undefined && t !== null) { const x = timers.find(x => x.id === +t); if (x) drop(x); } };
const need = f => { if (typeof f !== 'function') throw new TypeError('The "callback" argument must be of type function. Received ' + f); };
export const setTimeout = (f, ms, ...a) => { need(f); return new Timeout(f, ms, a, false); }, setInterval = (f, ms, ...a) => { need(f); return new Timeout(f, ms, a, true); }, clearTimeout = drop, clearInterval = drop;
class Immediate { constructor(f, a) { this.f = f; this.a = a; this.alive = true; this.counts = true; immediates.push(this); poke(); } unref() { return this; } ref() { return this; } hasRef() { return true; } }
export const setImmediate = (f, ...a) => { need(f); return new Immediate(f, a); }, clearImmediate = i => { if (i) { i.alive = false; immediates = immediates.filter(x => x !== i); } };

/* work outside the loop (a file, a request): done(fn) puts the callback into the poll phase */
export const start = (ms = 0) => { pending++; const at = now() + ms; return fn => { const put = () => { pending--; io.push(fn); poke(); }; const left = at - now(); if (left > 0) realTimeout(put, left); else chan2(put); }; };
const c2 = new MessageChannel(), q2 = []; c2.port1.onmessage = () => q2.shift()(); const chan2 = f => { q2.push(f); c2.port2.postMessage(0); };
export const onClose = f => { closing.push(f); poke(); };

const round = async (first, until, awaits, woke) => { const end = now() + state.limit;
  let early = 0; if (first) { if (awaits) { try { first(); } catch (e) { crash(e); } await macro(); await settle(); } /* with a top-level await, promises go before ticks */ else await call(first); early = 2; /* starting real Node takes a moment, so a timer of 1 ms is due in the first round */ await new Promise(r => realTimeout(r, 0)); /* the browser reports a lost rejection a little later */ }
  for (;;) { if (dead) return 'exit'; if (until?.()) return 'until';
    const t = now() + early; early = 0; if (t > end) return 'limit';
    timers.sort((a, b) => a.due - b.due || a.seq - b.seq); for (const x of timers.filter(x => x.due <= t)) { if (!x.alive || dead) continue; timers = timers.filter(y => y !== x); if (!x.every) x.alive = false; await call(() => x.f(...x.a)); if (x.every && x.alive && !timers.includes(x)) x.set(); }
    const batch = io; io = []; for (const f of batch) await call(f);
    const im = immediates; immediates = []; for (const i of im) if (i.alive) { i.alive = false; await call(() => i.f(...i.a)); }
    const cl = closing; closing = []; for (const f of cl) await call(f);
    if (ticks.length) await settle(); if (until?.()) return 'until'; if (woke()) { await settle(); continue; } if (dead || io.length || immediates.length || closing.length) continue;
    const next = timers.length ? Math.min(...timers.map(x => x.due)) : Infinity; if (next <= now()) continue;
    if (!pending && !timers.some(x => x.counts)) { await macro(); await macro(); if (io.length || immediates.length || ticks.length || pending || dead || timers.some(x => x.counts)) continue; return 'idle'; }
    await new Promise(r => { wake = r; nap = realTimeout(poke, Math.max(0, Math.min(next, end + 5) - now())); }); } };
/* A turn that begins while another one runs joins it. */
let running = false, guests = [];
export const turn = async (first, until, awaits) => { if (running) return new Promise(ok => { guests.push({ until, ok }); start()(first); }); running = true; let left = 0;
  const check = () => { const done = guests.filter(g => g.until?.()); guests = guests.filter(g => !done.includes(g)); left += done.length; done.forEach(g => g.ok('until')); return !!until?.() && !guests.length; };
  try { const r = await round(first, check, awaits, () => { const n = left; left = 0; return n > 0; }); guests.splice(0).forEach(g => g.ok(r)); return r; } finally { running = false; } };
