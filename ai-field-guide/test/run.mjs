/* Checks the small AI, every example and solution, the example files and the pages. The demos are played by guide-kit/test/browser.cjs. */
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { blocks, tasks } from '../build.mjs';

const A = globalThis.LAB, bad = [], dir = new URL('..', import.meta.url), path = f => fileURLToPath(new URL(f, dir)), nl = s => (s || '').replaceAll(' ; ', '\n'), text = f => readFileSync(new URL(f, dir), 'utf8'); let n = 0;
const ok = (what, good, more = '') => { n++; if (!good) bad.push(`${what} ${more}`); };

/* tokens: put together again they are the text */
const back = t => { let o = '', b = []; const flush = () => { if (b.length) { o += Buffer.from(b).toString('utf8'); b = []; } }; for (const x of t) for (const [p, hex] of x.matchAll(/<([0-9A-F]{2})>|[^<]|</g)) if (hex) b.push(parseInt(hex, 16)); else { flush(); o += p; } flush(); return o; };
const prose = readdirSync(new URL('content/', dir)).filter(f => f.endsWith('.md')).flatMap(f => text('content/' + f).split('\n')).filter(l => l && !/  |<[0-9A-F]{2}>/.test(l));
for (const l of [...prose, 'मुझे चाय चाहिए', 'Zoë ☕ 12345', 'a  b']) ok('tokens', back(A.tokens(l)) === l, `${l.slice(0, 60)} → ${back(A.tokens(l)).slice(0, 60)}`);

/* the next word, compared with a slow count written in another way */
const corpus = prose.slice(0, 160).join(' '), w = A.split(corpus);
for (let i = 5; i < w.length; i += 7) { const [a, b] = w.slice(i, i + 2), s = w.join('\u0000'), want = {}; if (b === undefined) break; for (const [, x] of ('\u0000' + s + '\u0000').matchAll(new RegExp(`(?<=\u0000${a.replace(/[.?]/g, '\\$&')}\u0000${b.replace(/[.?]/g, '\\$&')}\u0000)([^\u0000]+)(?=\u0000)`, 'g'))) want[x] = (want[x] || 0) + 1;
  const c = A.chances(corpus, `${a} ${b}`); if (c.used.length < 2) continue; const got = Object.fromEntries(c.list.map(x => [x.word, x.k])); ok(`next ${a} ${b}`, Object.keys(want).length === Object.keys(got).length && Object.keys(want).every(k => want[k] === got[k])); for (const T of [0, .3, 1, 2]) { const h = A.heat(c.list, T); ok('sum is 1', Math.abs(h.reduce((x, y) => x + y.p, 0) - 1) < 1e-9); } ok('temperature 1 changes nothing', A.heat(c.list, 1).every((x, k) => Math.abs(x.p - c.list[k].p) < 1e-9)); }

/* examples and tasks */
for (const [name, t] of [...blocks.map(b => [`${b.file}: ${b.label}`, b.text]), ...tasks.map(t => [`${t.file} ${t.id}`, `${nl(t.given)}\n${t.sol}\n${nl(t.then)}`])]) for (const x of A.run(t).out) ok(name, !x.err, `${x.src}: ${x.err}`);
for (const t of tasks) for (const [what, a] of [['nothing', '# nothing'], ...(t.state === 'then' ? [] : [['too much', t.sol + '\nnote extra: more']])]) { const g = A.grade(a, t); ok(`${t.file} ${t.id}: ${what}`, !g.ok); if (process.env.SHOW && what === 'nothing') console.log(t.id, '→', g.text); }

/* files to copy */
for (const f of ['stop-hook.json', 'permissions.json']) try { JSON.parse(text('content/files/' + f)); n++; } catch (e) { bad.push(f); }
for (const f of ['batch-claude.sh', 'batch-codex.sh']) ok(f, spawnSync('bash', ['-n', path('content/files/' + f)]).status === 0);

/* pages: links, ids, files, and no leftovers */
const htmls = readdirSync(dir).filter(f => f.endsWith('.html')), ids = Object.fromEntries(htmls.map(f => [f, new Set([...text(f).matchAll(/ id="([^"]+)"/g)].map(m => m[1]))]));
for (const f of htmls) { const s = text(f); for (const [, h] of s.matchAll(/ href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/|\/)/.test(h)) continue; const [p, id] = h.replace(/\?.*/, '').replace('./', '').split('#'), t = p || f; ok(`${f}: link ${h}`, t.endsWith('.html') ? ids[t] && (!id || ids[t].has(id)) : existsSync(new URL(t, dir))); } for (const [, m] of s.matchAll(/(?:src|poster)="(media[^"?]*)/g)) ok(`${f}: ${m}`, existsSync(new URL(m, dir))); ok(`${f}: open marks`, !/\{\{\w+\}\}|@(demo|file|chapter|two|fig|video)\b/.test(s)); }
console.log(bad.length ? bad.slice(0, 40).join('\n') + `\n${bad.length} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad.length ? 1 : 0);
