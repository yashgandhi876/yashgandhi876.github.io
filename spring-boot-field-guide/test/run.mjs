/* Checks every example, task and page. With REAL=/folder (see README: the jars of a real Spring Boot in lib/, and the compiled Run.java in h/)
   each example and solution also runs there, and what it prints is compared with what the page shows. ONLY="a|b" runs only those whose name contains one of the texts.
   Left out in the comparison: times, object ids, the rows of import.sql, and the long texts of DataIntegrityViolationException and BindValidationException. */
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { blocks, tasks } from '../build.mjs';

const L = globalThis.LAB, S = globalThis.SPRING, bad = [], dir = new URL('..', import.meta.url); let n = 0;
for (const t of tasks) { n++; if (!L.grade(t.sol, t).ok) bad.push(`${t.id}: the solution is not accepted`); for (const w of [t.start, '@Service class Nothing {}']) if (w) { n++; if (L.grade(w, t).ok) bad.push(`${t.id}: accepts a wrong answer: ${w.slice(0, 60)}`); } }

if (process.env.REAL) {
  const R = process.env.REAL, all = [...blocks.filter(b => b.real).map(b => [`${b.file}: ${b.label}`, L.full(b.text)]), ...tasks.map(t => [`${t.file} ${t.id}`, L.full(t.sol, t.check)])].filter(([x]) => !process.env.ONLY || process.env.ONLY.split('|').some(o => x.includes(o)));
  const norm = t => t.replace(/"timestamp":"[^"]*"/g, '"timestamp":"T"').replace(/issuedAt=[^\]]*/g, 'I').replace(/^Hibernate: (insert into \w+ \([^)]*\) values \([^?\n]*'|insert into \w+ \([^)]*\) values \([\d, null]+\)|alter ).*\n/gm, '').replace(/@[0-9a-f]{5,8}\b/g, '@H').replace(/(BindValidationException: Binding validation errors on \w+)[\s\S]*?(?=\n== |$)/, '$1').replace(/DataIntegrityViolationException: [\s\S]*?(?=\n== |$)/g, 'DataIntegrityViolationException').trim();
  const lib = readdirSync(`${R}/lib`).map(f => `${R}/lib/${f}`), cp = [`${R}/h`, ...lib].join(':');
  for (let i = 0; i < all.length; i += 40) { const d = mkdtempSync('/tmp/spring-'), part = all.slice(i, i + 40); part.forEach(([, t], k) => writeFileSync(`${d}/${k}.txt`, t)); spawnSync('java', ['-XX:CompressedClassSpaceSize=3g', '-cp', cp, 'Run', d], { stdio: 'ignore' }); part.forEach(([name, t], k) => { n++; const a = norm(S.plain(S.run(t).out)), b = norm(readFileSync(`${d}/${k}.out`, 'utf8')); if (a !== b) bad.push(`--- ${name}\npage:\n${a}\nreal:\n${b}`); }); }
}

/* pages: links, ids */
const htmls = readdirSync(dir).filter(f => f.endsWith('.html')), ids = Object.fromEntries(htmls.map(f => [f, new Set([...readFileSync(new URL(f, dir), 'utf8').matchAll(/ id="([^"]+)"/g)].map(m => m[1]))]));
for (const f of htmls) { const s = readFileSync(new URL(f, dir), 'utf8'); for (const [, h] of s.matchAll(/ href="([^"]+)"/g)) { if (/^(https?:|data:|\.\.\/|\/)/.test(h)) continue; n++; const [p, id] = h.split('#'); const q = p === '' ? f : p.replace(/^\.\//, '') || 'index.html'; if (q.endsWith('.html') && !ids[q]) bad.push(`${f}: link to ${h}`); else if (id && ids[q] && !ids[q].has(id)) bad.push(`${f}: link to ${h}`); } if (/@(demo|fig) /.test(s)) bad.push(`${f}: a block was not filled in`); }
console.log(bad.length ? bad.join('\n') + `\n${bad.length} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad.length ? 1 : 0);
