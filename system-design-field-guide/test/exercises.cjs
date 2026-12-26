/* Plays the exercises that are not code, and the goals of the shop simulator, in a real browser. Needs Playwright. Run: node system-design-field-guide/test/exercises.cjs
   Everything else is tested by guide-kit/test/browser.cjs. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const base = path.join(__dirname, '../..'), slug = 'system-design-field-guide', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => fs.readFile(path.join(base, decodeURIComponent(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); }));
(async () => {
  await new Promise(r => server.listen(0, r)); const root = `http://localhost:${server.address().port}/${slug}/`, b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(), bad = []; let n = 0; p.on('pageerror', e => bad.push(e.message)); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  for (const f of fs.readdirSync(path.join(base, slug)).filter(f => f.endsWith('.html'))) { await p.goto(root + f); const r = await p.evaluate(() => { const bad = []; let n = 0; const B = (x, t) => [...x.querySelectorAll('button')].find(b => b.textContent === t);
    for (const x of document.querySelectorAll('.exer')) { n++; const T = JSON.parse(x.querySelector('script').textContent), msg = x.querySelector('.msg'), check = want => { B(x, 'Check my answer').click(); if (!msg.classList.contains(want)) bad.push(`${T.id} ${want}: ${msg.textContent}`); }; check('bad'); if (x.classList.contains('ok')) bad.push(T.id + ' solved too early');
      if (T.kind === 'sort') { [...x.querySelectorAll('select')].forEach((s, i) => { s.value = T.rows[i].a; s.dispatchEvent(new Event('change')); }); }
      else if (T.kind === 'guess') x.querySelector('input').value = String(T.answer);
      else for (let want = 0; want < T.rows.length; want++) for (let g = 0; g < 50; g++) { const at = [...x.querySelectorAll('.orders li')].findIndex(l => l.querySelector('span').innerHTML === new DOMParser().parseFromString(T.rows[want].t, 'text/html').body.innerHTML); if (at <= want) break; x.querySelectorAll('.orders li')[at].querySelectorAll('button')[0].click(); }
      check('good'); if (!x.classList.contains('ok')) bad.push(T.id + ' not marked'); }
    return { bad, n }; }); n += r.n; bad.push(...r.bad.map(x => `${f}: ${x}`)); }
  /* the simulator: each goal can be reached, with the cheapest answer */
  await p.goto(root + 'scale.html'); const set = (label, v) => p.locator('[data-demo=lab] .sld', { hasText: label }).locator('input').evaluate((i, v) => { i.value = v; i.dispatchEvent(new Event('input')); }, v), D = p.locator('[data-demo=lab]');
  await D.getByRole('button', { name: '200 per second', exact: true }).click(); await D.getByRole('button', { name: '5,000 per second' }).click(); await D.getByLabel('CDN').check(); await set('App servers', 1); await D.getByRole('button', { name: '50,000 per second' }).click(); for (const l of ['Large database', 'Cache']) await D.getByLabel(l, { exact: true }).check(); await set('App servers', 5);
  const solved = await D.locator('.tick .y').count(); if (solved !== 3) bad.push(`simulator: ${solved} of 3 goals: ${await D.innerText()}`);
  console.log(`${n} exercises`); console.log(bad.length ? bad.join('\n') : 'All good'); await b.close(); server.close(); process.exit(bad.length ? 1 : 0);
})();
