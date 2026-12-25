/* Runs every app and every task of the guide with real React, in a real browser. Needs Playwright.
   node test/run.mjs          check
   node test/run.mjs --write  also save what each app shows (content/out.json), then rebuild
   RC=<folder with eslint and eslint-plugin-react-hooks> also checks the solutions against the rules of React. */
import http from 'node:http';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blocks, tasks, out, key } from '../build.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), dir = fileURLToPath(new URL('..', import.meta.url)), write = process.argv.includes('--write'), only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
const HOST = `<!doctype html><body><script>window.go = job => new Promise(res => { const f = document.createElement('iframe'); f.sandbox = 'allow-scripts allow-forms'; if (/\\buserEvent\\b/.test(job.src)) f.allow = 'focus-without-user-activation *'; f.src = 'stage.html'; const logs = [], errs = [], warns = []; let t;
  const end = r => { clearTimeout(t); removeEventListener('message', on); f.remove(); res({ ...r, logs, errs, warns }); };
  const on = e => { if (e.source !== f.contentWindow) return; const m = e.data; if (m.ready) f.contentWindow.postMessage(job, '*'); if (m.log !== undefined) logs.push(m.log); if (m.err) errs.push(m.err); if (m.warn) warns.push(m.warn.replace('React warns: ', '')); if (m.stop) end({ ok: false, text: m.err }); if (m.done) end(m.done); };
  addEventListener('message', on); t = setTimeout(() => end({ ok: false, text: 'time is up' }), 15000); document.body.append(f); });</script>`;
const server = http.createServer((q, r) => { const p = q.url.split('?')[0]; let b; try { b = p === '/_host.html' ? HOST : readFileSync(path.join(dir, p)); } catch { r.writeHead(404); return r.end(); } r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); });
await new Promise(r => server.listen(0, r));
const bad = [], shots = {}; let n = 0;
const jobs = [
  ...blocks.map(b => ({ name: `${b.file}: ${b.label}`, job: { src: b.text, wait: /setInterval\(/.test(b.text) ? 700 : /api\/|'\/api/.test(b.text) ? 500 : 80 }, end(r) { n++;
    if (b.kind === 'fails') { if (r.ok) bad.push(`${this.name}: should fail`); shots[key(b.text)] = { err: r.errs[0] }; }
    else { if (!!r.warns.length !== (b.kind === 'warns')) bad.push(`${this.name}: ${r.warns.length ? 'warns: ' + r.warns : 'should warn'}`); if (!r.ok) bad.push(`${this.name}: ${r.text}`); shots[key(b.text)] = { html: (r.html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s(?:id|href|for|aria-describedby|name|action|data-discover)="[^"]*"/g, '').replace(/\s+/g, ' ').trim(), logs: r.logs, warns: r.warns.length ? r.warns : undefined }; } } })),
  ...tasks.flatMap(t => [
    { name: `${t.file} ${t.id} solution`, job: { src: t.sol, test: t.test }, end(r) { n++; if (!r.ok || r.warns.length) bad.push(`${this.name}: ${r.text ?? ''} ${r.errs.join(' | ')} ${r.warns.join(' | ')}`); } },
    { name: `${t.file} ${t.id} start`, job: { src: t.start, test: t.test }, end(r) { n++; if (r.ok) bad.push(`${this.name}: the code to begin with already passes`); else if (process.env.SHOW) console.log(this.name, '→', r.text); } }]),
].filter(j => !only || j.name.includes(only));
const b = await chromium.launch(); let i = 0;
await Promise.all([...Array(4)].map(async () => { const p = await b.newPage(); await p.goto(`http://localhost:${server.address().port}/_host.html`); while (i < jobs.length) { const j = jobs[i++]; j.end(await p.evaluate(x => go(x), j.job)); } }));
await b.close(); server.close();
if (write) { writeFileSync(new URL('../content/out.json', import.meta.url), JSON.stringify(shots, null, 1) + '\n'); execFileSync('node', [path.join(dir, 'build.mjs')], { stdio: 'inherit' }); }
else for (const b of blocks) { n++; const a = out[key(b.text)], s = shots[key(b.text)]; if (s && JSON.stringify(a) !== JSON.stringify(s)) bad.push(`${b.file}: ${b.label}: the picture is old, run with --write`); }

/* pages: links, ids, and no leftovers */
const htmls = readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'stage.html'), ids = Object.fromEntries(htmls.map(f => [f, new Set([...readFileSync(path.join(dir, f), 'utf8').matchAll(/ id="([^"]+)"/g)].map(m => m[1]))]));
for (const f of htmls) { const s = readFileSync(path.join(dir, f), 'utf8'); for (const [, h] of s.matchAll(/ href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/)/.test(h)) continue; n++; const [p, id] = h.replace(/\?.*/, '').replace('./', '').split('#'), t = p || f; if (t.endsWith('.html') && !ids[t]) bad.push(`${f}: no page ${h}`); else if (id && !ids[t].has(id)) bad.push(`${f}: no place ${h}`); } if (/\{\{\w+\}\}(?![^<]*<\/(?:span|code|pre))/.test(s.replace(/<script type="application\/json">[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>|<code>[^<]*<\/code>/g, ''))) bad.push(`${f}: open {{ }}`); }

if (process.env.RC) { /* the official lint rules, also those of the React Compiler */
  const need = createRequire(path.join(process.env.RC, 'x.js')), { Linter } = need('eslint'), hooks = need('eslint-plugin-react-hooks'), l = new Linter(), own = { 't-k3': 'refs', 't-v1': 'set-state-in-effect' }; /* on purpose, the guide says why */
  for (const [name, src] of [...tasks.map(t => [t.id, t.sol]), ...(process.env.SHOW ? blocks.filter(b => !b.kind).map(b => [b.label, b.text]) : [])]) { n++; for (const m of l.verify(src, [{ files: ['**/*.jsx'], plugins: { 'react-hooks': hooks }, languageOptions: { ecmaVersion: 2024, parserOptions: { ecmaFeatures: { jsx: true } } }, rules: { ...hooks.configs.flat['recommended-latest'].rules } }], { filename: 'a.jsx' })) if (m.ruleId !== 'react-hooks/' + own[name]) bad.push(`lint ${name}: ${m.line} ${m.ruleId} ${m.message.split('\n')[0]}`); }
}
console.log(bad.length ? bad.join('\n') + `\n${bad.length} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad.length ? 1 : 0);
