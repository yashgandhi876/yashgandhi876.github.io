/* Turns a guide's content folder into pages: one cover, one page per chapter, all questions, one summary.
   A guide's build.mjs calls build({ dir, guide, code, bar }).
   code: { word: (block, chapter, count) => html } for ```word blocks. bar: html under the introduction of every chapter. Edit content/, never the .html files. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const inline = s => s.split(/(`[^`]+`)/).map(p => p[0] === '`' && p.length > 1
  ? `<code>${esc(p.slice(1, -1))}</code>`
  : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')).join('');

const NOTES = { '= ': ['plain', 'In plain words'], '> ': ['tip', 'Remember'], '! ': ['warn', 'Watch out'], '~ ': ['say', 'Say it in an interview'] };
const slugify = s => s.toLowerCase().replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* text → list of blocks */
export function parse(text, file = '') {
  const L = text.split('\n'), out = []; let i = 0;
  const many = re => { const r = []; while (re.test(L[i] ?? '')) r.push(L[i++].replace(re, '')); return r; };
  while (i < L.length) {
    const l = L[i]; let m;
    if ((m = l.match(/^```(\S+) ?(.*)$/))) {
      const body = []; while (L[++i] !== '```') { if (i >= L.length) throw new Error(`${file}: open block ${l}`); body.push(L[i]); }
      i++; out.push({ k: 'code', lang: m[1], label: m[2], text: body.join('\n') });
    } else if ((m = l.match(/^## (.+)$/))) { out.push({ k: 'h2', text: m[1] }); i++; }
    else if ((m = l.match(/^### (.+)$/))) { out.push({ k: 'h3', text: m[1] }); i++; }
    else if ((m = l.match(/^@(demo|fig) (\w+)$/))) { out.push({ k: m[1], id: m[2] }); i++; }
    else if ((m = l.match(/^\?([*+]?) (.+)$/))) {
      const a = []; while (L[++i]?.trim() && !/^[?#@]/.test(L[i])) a.push(L[i]);
      if (!a.length) throw new Error(`${file}: no answer: ${l}`);
      out.push({ k: 'q', kind: { '*': 'often', '+': 'next' }[m[1]] || '', q: m[2], a });
    } else if (l.startsWith('|')) { const r = []; while (L[i]?.startsWith('|')) r.push(L[i++].replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(c => c.trim().replace(/\u0001/g, '|'))); out.push({ k: 'table', head: r[0], rows: r.slice(2) }); }
    else if (/^- /.test(l)) out.push({ k: 'ul', items: many(/^- /) });
    else if (/^\d+\. /.test(l)) out.push({ k: 'ol', items: many(/^\d+\. /) });
    else if (NOTES[l.slice(0, 2)]) { out.push({ k: 'note', kind: l.slice(0, 2), text: l.slice(2) }); i++; }
    else if (/^[@`]/.test(l) && !/^`[^`]/.test(l)) throw new Error(`${file}: unknown line ${l}`);
    else { if (l.trim()) out.push({ k: 'p', text: l }); i++; }
  }
  return out;
}

export const question = (b, from = '') => `<details class="qa ${b.kind}"><summary><span class="qt">${inline(b.q)}</span>${b.kind === 'often' ? '<span class="tag star">Asked often</span>' : b.kind === 'next' ? '<span class="tag">Follow-up</span>' : ''}</summary><div class="ans">${b.a.map(x => `<p>${inline(x)}</p>`).join('')}${from}</div></details>`;

/* ```task id | question, then hint: order: state: after: lines, then sol: and the solution. For longer code: several test: lines, and start: with the code to begin with, before sol: */
export function readTask(b, file) {
  const m = b.label.match(/^(\w+) \| (.+)$/); if (!m) throw new Error(`${file}: task needs "id | question"`);
  const [first, sol] = b.text.split(/^sol:\n/m), [headText, start] = first.split(/^start:\n/m), t = { id: `t-${m[1]}`, q: m[2], sol }; if (!sol) throw new Error(`${file}: no sol in ${m[1]}`);
  for (const l of headText.split('\n').filter(Boolean)) { const [, k, v] = l.match(/^(hint|order|state|after|test|given|other|then): (.+)$/) || (() => { throw new Error(`${file}: ${l}`); })(); if (k === 'test') (t.test ||= []).push(v); else t[k] = v; }
  if (start) t.start = start.trimEnd();
  return t;
}
export const taskHtml = (t, tint) => `<div class="task" id="${t.id}"><p class="tq"><b>Try it</b> ${inline(t.q)}</p><noscript><pre>${tint(t.sol)}</pre></noscript><script type="application/json">${JSON.stringify(t).replace(/</g, '\\u003c')}</script></div>`;
export const boxHtml = (label, code, out = '', attr = '') => `<div class="box"${attr}><div class="lbl"><span>${inline(label)}</span></div><pre tabindex="0">${code}</pre><div class="out">${out}</div></div>`;

function quiz(b, file) {
  const opts = b.text.split('\n').filter(Boolean).map(l => { const m = l.match(/^([*-]) (.+?) \| (.+)$/); if (!m) throw new Error(`${file}: quiz line ${l}`); return m; });
  if (opts.filter(o => o[1] === '*').length !== 1) throw new Error(`${file}: a quiz needs one right answer: ${b.label}`);
  return `<div class="quiz" data-quiz="${slugify(b.label)}"><p class="qz">${inline(b.label)}</p><div class="opts">${opts.map(([, k, t, why]) => `<button type="button" data-ok="${k === '*' ? 1 : 0}" data-why="${esc(inline(why))}">${inline(t)}</button>`).join('')}</div><p class="why" role="status" hidden></p></div>`;
}

export async function build({ dir, guide, code = {}, bar = '', check = false }) {
  const at = p => new URL(p, dir), read = p => readFileSync(at(p), 'utf8');
  const kit = process.env.KIT || '../guide-kit', V = guide.v, chapters = guide.chapters, count = { q: 0, often: 0, tasks: 0, demos: new Set(), quiz: 0, run: 0 };
  for (const c of chapters) c.blocks = parse(read(`content/${c.id}.md`), c.id);

  const render = async (blocks, c) => {
    let o = ''; const heads = [];
    for (const b of blocks) switch (b.k) {
      case 'h2': { const id = slugify(b.text); heads.push([id, b.text]); o += `<h2 id="${id}">${inline(b.text)}</h2>`; break; }
      case 'h3': o += `<h3>${inline(b.text)}</h3>`; break;
      case 'p': o += `<p>${inline(b.text)}</p>`; break;
      case 'ul': case 'ol': o += `<${b.k}>${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</${b.k}>`; break;
      case 'note': { const [cls, name] = NOTES[b.kind]; o += `<div class="note ${cls}"><strong>${name}</strong><p>${inline(b.text)}</p></div>`; break; }
      case 'table': if (b.rows.some(r => r.length !== b.head.length)) throw new Error(`${c.id}: uneven table ${b.head}`);
        o += `<div class="tbl"><table class="stack"><thead><tr>${b.head.map(h => `<th scope="col">${inline(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((x, k) => k ? `<td data-l="${esc(b.head[k].replace(/[`*]/g, ''))}">${inline(x)}</td>` : `<th scope="row">${inline(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`; break;
      case 'demo': if (count.demos.has(b.id)) throw new Error('demo used twice: ' + b.id); count.demos.add(b.id); o += `<section class="demo" data-demo="${b.id}"></section>`; break;
      case 'fig': o += read(`content/figs/${b.id}.html`); break;
      case 'code': if (b.lang === 'quiz') { count.quiz++; o += quiz(b, c.id); break; }
        if (!code[b.lang]) throw new Error(`${c.id}: no handler for ${b.lang}`);
        o += await code[b.lang](b, c, count); break;
      default: throw new Error(b.k);
    }
    return [o, heads];
  };

  const topic = guide.topic || `${guide.short} interview`;
  const last = chapters.findLast(c => c.part)?.part, extra = [{ id: 'questions', title: 'All interview questions', seo: `${topic} questions and answers`, part: last === 'Get ready' ? '' : 'Get ready' }, { id: 'summary', title: 'One-page summary', seo: guide.summarySeo || `${guide.short} cheat sheet` }];
  const pages = [...chapters, ...extra], side = cur => { let o = '', n = 0; for (const p of pages) { if (p.part) o += `<p class="part">${esc(p.part)}</p>`; const ch = chapters.includes(p); if (ch) n++; o += `<a href="${p.id}.html"${p.id === cur ? ' aria-current="page"' : ''}${ch ? ` data-ch="${p.id}"` : ''}><span class="n">${ch ? n : ''}</span><span>${esc(p.title)}</span></a>`; } return o; };

  const url = `https://yashgandhi.app/${guide.slug}/`;
  /* Tells search engines who wrote the page and where it sits: home > guide > chapter */
  const person = { '@type': 'Person', '@id': 'https://yashgandhi.app/#person', name: 'Yash Gandhi', url: 'https://yashgandhi.app/' };
  const linked = (title, desc, file, crumb) => JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'TechArticle', headline: title, description: desc, url: url + file, image: `${url}og.png`, inLanguage: 'en', isAccessibleForFree: true, author: person, publisher: person },
    { '@type': 'BreadcrumbList', itemListElement: [['Yash Gandhi', 'https://yashgandhi.app/'], [guide.title, url], ...(file ? [[crumb, url + file]] : [])].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ] }).replace(/</g, '\\u003c');
  const head = (title, desc, file, crumb) => `<!doctype html>
<!-- Made by build.mjs from the content folder. Edit there, not here. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}${file}">
<meta property="og:image" content="${url}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(guide.title)}">
<link rel="canonical" href="${url}${file}">
<meta name="author" content="Yash Gandhi">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${linked(title, desc, file, crumb)}</script>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${guide.color}"/><text x="16" y="22" font-family="sans-serif" font-size="${guide.icon.length > 2 ? 12 : 16}" font-weight="700" text-anchor="middle" fill="#fff">${guide.icon}</text></svg>`)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap">
<link rel="stylesheet" href="${kit}/kit.css?v=${V}">
${existsSync(at('style.css')) ? `<link rel="stylesheet" href="style.css?v=${V}">\n` : ''}</head>`;
  const top = `<div class="topbar"><div class="wrap"><a class="yg-back" href="https://yashgandhi.app/" aria-label="Back to yashgandhi.app"><span aria-hidden="true">←</span> yashgandhi.app</a><a class="home" href="./index.html">${esc(guide.title)}</a><a class="more" href="https://yashgandhi.app/guides/">All guides</a></div></div>`;
  const foot = `<footer class="wrap"><p>Your progress and what you type stay in this browser. Last updated ${esc(guide.updated)}. <a href="https://github.com/yashgandhi876/yashgandhi876.github.io/issues">Report a mistake</a></p></footer>
<script src="${kit}/kit.js?v=${V}" data-guide="${guide.slug}"></script>
${guide.scripts.map(s => `<script src="${s.replace(/^@/, kit + '/')}?v=${V}"></script>`).join('\n')}
<!-- Cloudflare Web Analytics: cookieless page-view counts -->
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "31c7937f9d64499c893aa2bbc71e0399"}'></script>
</body>
</html>
`;
  const shell = (p, main, desc) => { const k = pages.indexOf(p), prev = pages[k - 1], next = pages[k + 1];
    return `${head(`${p.seo || p.title} · ${guide.title}`, desc, p.id, p.title)}
<body data-page="${p.id}">
<a class="skip" href="#main">Skip to the text</a>
${top}
<div class="wrap layout">
<nav class="side" aria-label="Chapters"><details open><summary>Chapters</summary><div class="links">${side(p.id)}</div></details></nav>
<main id="main">
${main}
<nav class="pn" aria-label="Previous and next">${prev ? `<a rel="prev" href="${prev.id}.html"><small>Previous</small>${esc(prev.title)}</a>` : `<a rel="prev" href="index.html"><small>Back to</small>Start page</a>`}${next ? `<a rel="next" href="${next.id}.html"><small>Next</small>${esc(next.title)}</a>` : ''}</nav>
</main>
</div>
${foot}`; };

  const files = {}, bank = [];
  for (const [n, c] of chapters.entries()) {
    const qs = c.blocks.filter(b => b.k === 'q'), before = count.tasks, [body, heads] = await render(c.blocks.filter(b => b.k !== 'q'), c);
    if (!qs.length) throw new Error(c.id + ' has no questions'); count.q += qs.length; count.often += qs.filter(q => q.kind === 'often').length; bank.push([c, qs]); c.tasks = count.tasks - before; c.nq = qs.length;
    files[c.id] = shell(c, `<p class="eyebrow">Chapter ${n + 1} of ${chapters.length}</p>
<h1>${esc(c.title)}</h1>
<p class="lede">${inline(c.sub)}</p>
${bar}
<p class="jump">On this page: ${[...heads, ['asked', 'Interview questions']].map(([id, t]) => `<a href="#${id}">${inline(t)}</a>`).join(' ')}</p>
${body}
<h2 id="asked">Interview questions</h2>
<p class="sub">Say your answer out loud first, then open it.</p>
${qs.map(q => question(q)).join('\n')}
<div class="done"><button type="button" class="go" data-done="${c.id}">Mark this chapter as done</button></div>`, c.desc || c.sub.replace(/[`*]/g, ''));
  }
  const total = { chapters: chapters.length, q: count.q, often: count.often, tasks: count.tasks, demos: count.demos.size, quiz: count.quiz, run: count.run };
  const fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in total)) throw new Error('no value for ' + k); return total[k]; });
  files.questions = shell(extra[0], `<h1>All interview questions</h1>
<p class="lede">${count.q} questions with short answers you can say out loud. “Asked often” marks the ${count.often} that come back most. “Follow-up” marks what an interviewer may ask next.</p>
<section class="demo" data-demo="mock"></section>
<div class="filter" role="group" aria-label="Which questions to show"><button type="button" data-f="" aria-pressed="true">All</button><button type="button" data-f="often" aria-pressed="false">Asked often</button><button type="button" data-f="next" aria-pressed="false">Follow-ups</button></div>
${bank.map(([c, qs]) => `<section class="bank" data-name="${esc(c.title)}"><h2 id="${c.id}">${esc(c.title)}</h2>${qs.map(q => question(q, `<p><a href="${c.id}.html">Read the chapter</a></p>`)).join('\n')}</section>`).join('\n')}
${fill(read('content/about-questions.html'))}`, `${count.q} ${topic} questions with short, plain answers you can say out loud. Filter by the ones asked often, or try a mock interview.`);
  files.summary = shell(extra[1], (await render(parse(read('content/summary.md')), { id: 'summary' }))[0], guide.summaryDesc || `${guide.short} on one page, to read before an interview.`);
  let part = ''; const toc = chapters.map((c, n) => `${c.part ? `${part ? '</ol>' : ''}<h3>${esc(part = c.part)}</h3><ol start="${n + 1}">` : ''}<li data-ch="${c.id}"><a href="${c.id}.html"><b>${esc(c.title)}</b><span>${inline(c.sub)}</span></a><small>${c.tasks ? `${c.tasks} task${c.tasks > 1 ? 's' : ''}, ` : ''}${c.nq} questions</small></li>`).join('') + '</ol>';
  files.index = `${head(`${guide.title}: ${guide.tagline}`, fill(guide.description), '')}
<body data-page="index">
<a class="skip" href="#chapters">Skip to the chapters</a>
${top}
${fill(read('content/cover.html')).replace('[[toc]]', toc)}
${foot}`;
  let old = 0;
  for (const [f, html] of Object.entries(files)) { const p = at(f + '.html'); if (check) { if (!existsSync(p) || readFileSync(p, 'utf8') !== html) { old++; console.error(`${fileURLToPath(p)} is old: run node build.mjs`); } } else writeFileSync(p, html); }
  if (old) process.exitCode = 1;
  console.log(Object.entries(total).map(([k, v]) => `${v} ${k}`).join(', '));
  return { chapters, total, pages: Object.keys(files) };
}
