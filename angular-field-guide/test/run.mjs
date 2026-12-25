/* Runs every app and every task of the guide with real Angular, in a real browser. Needs Playwright.
   node test/run.mjs          check
   node test/run.mjs --write  also save what each app shows (content/out.json), then rebuild
   NG=<folder with @angular/compiler-cli and typescript> also checks the types of all code. */
import http from 'node:http';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blocks, tasks, out, key } from '../build.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), dir = fileURLToPath(new URL('..', import.meta.url)), write = process.argv.includes('--write'), only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
const HOST = `<!doctype html><body><script>window.go = job => new Promise(res => { const f = document.createElement('iframe'); f.sandbox = 'allow-scripts allow-forms'; f.src = 'stage.html'; const logs = [], errs = []; let t;
  const end = r => { clearTimeout(t); removeEventListener('message', on); f.remove(); res({ ...r, logs, errs }); };
  const on = e => { if (e.source !== f.contentWindow) return; const m = e.data; if (m.ready) f.contentWindow.postMessage(job, '*'); if (m.log !== undefined) logs.push(m.log); if (m.err) errs.push(m.err); if (m.stop) end({ ok: false, text: m.err }); if (m.done) end(m.done); };
  addEventListener('message', on); t = setTimeout(() => end({ ok: false, text: 'time is up' }), 15000); document.body.append(f); });</script>`;
const server = http.createServer((q, r) => { const p = q.url.split('?')[0]; let b; try { b = p === '/_host.html' ? HOST : readFileSync(path.join(dir, p)); } catch { r.writeHead(404); return r.end(); } r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); });
await new Promise(r => server.listen(0, r));
const bad = [], shots = {}; let n = 0;
const jobs = [
  ...blocks.map(b => ({ name: `${b.file}: ${b.label}`, job: { src: b.text, wait: /retry\(/.test(b.text) ? 1300 : /\/api\//.test(b.text) ? 500 : 60 }, end(r) { n++;
    if (b.fails) { if (r.ok) bad.push(`${this.name}: should fail`); shots[key(b.text)] = { err: r.errs[0] }; }
    else { if (!r.ok) bad.push(`${this.name}: ${r.text}`); shots[key(b.text)] = { html: (r.html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s(?:_ng\w+-[\w-]+|ng-version|ng-reflect-[\w-]+)="[^"]*"/g, '').replace(/ src="x"/g, '').replace(/\s+/g, ' ').trim(), logs: r.logs }; } } })),
  ...tasks.flatMap(t => [
    { name: `${t.file} ${t.id} solution`, job: { src: t.sol, test: t.test }, end(r) { n++; if (!r.ok) bad.push(`${this.name}: ${r.text} ${r.errs.join(' | ')}`); } },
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

if (process.env.NG) { /* the real compiler, strict */
  const tmp = path.join(process.env.NG, 'types'), mods = ['@angular/core', '@angular/core/rxjs-interop', '@angular/common', '@angular/common/http', '@angular/platform-browser', '@angular/forms/signals', '@angular/forms', '@angular/router', 'rxjs'];
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp);
  const from = Object.create(null); for (const m of mods) { if (m === 'rxjs') { for (const k of Object.keys(createRequire(path.join(process.env.NG, 'x.js'))('rxjs'))) from[k] ??= m; continue; } const [, pk, sub] = m.match(/^(@angular\/\w[\w-]*)\/?(.*)$/), d = readFileSync(path.join(process.env.NG, 'node_modules', pk, 'types', (sub || pk.split('/')[1]) + '.d.ts'), 'utf8'); for (const [, l] of d.matchAll(/^export (?:type )?\{([^}]*)\}/gm)) for (const x of l.split(',')) { const k = x.trim().replace(/^type /, '').split(' as ').pop(); if (/^\w/.test(k)) from[k] ??= m; } } delete from.Event; /* the browser's Event is meant */
  const all = [...blocks.filter(b => !b.fails).map(b => [b.label, b.text]), ...tasks.map(t => [t.id, t.sol])];
  all.forEach(([label, src], k) => { const own = new Set([...src.matchAll(/\b(?:class|const|function|interface|let)\s+(\w+)/g)].map(m => m[1])), need = {}; for (const [w] of src.matchAll(/\b[A-Za-z]\w*\b/g)) if (from[w] && !own.has(w)) (need[from[w]] ||= new Set()).add(w); writeFileSync(path.join(tmp, `a${k}.ts`), `// ${label}\n${Object.entries(need).map(([m, s]) => `import { ${[...s].join(', ')} } from '${m}';`).join('\n')}\n${src}\nexport {};\n`); });
  writeFileSync(path.join(tmp, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ES2022', moduleResolution: 'bundler', strict: true, noEmit: true, skipLibCheck: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], types: [] }, angularCompilerOptions: { strictTemplates: true }, include: ['*.ts'] }));
  n += all.length; try { execFileSync('npx', ['ngc', '-p', tmp], { cwd: process.env.NG, stdio: 'pipe' }); } catch (e) { bad.push('types:\n' + String(e.stdout || '') + String(e.stderr || '')); }
}
console.log(bad.length ? bad.join('\n') + `\n${bad.length} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad.length ? 1 : 0);
