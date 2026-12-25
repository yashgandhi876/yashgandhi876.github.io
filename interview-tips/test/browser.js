/* Build first, then: node test/browser.js [folder for screenshots]  (needs Playwright). Checks errors, links, sideways scrolling and every exercise. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '../..'), shots = process.argv[2], dir = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/interview-tips/`;
  const browser = await chromium.launch(), bad = [], ok = (n, c) => { if (!c) bad.push(n); };
  const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
  const open = async (opts) => { const c = await browser.newContext(opts), p = await c.newPage(); p.setDefaultTimeout(4000); await p.route(u => u.hostname !== 'localhost', r => r.abort()); p.on('pageerror', e => bad.push('error: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) bad.push('console: ' + m.text()); }); return p; };
  for (const [name, opts] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true }], ['dark', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }]]) {
    const p = await open(opts);
    for (const f of pages) {
      await p.goto(base + f); ok(`${f} scrolls sideways on ${name}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      ok(`${f}: empty exercise`, await p.locator('.demo:empty').count() === 0);
      if (name === 'desktop') for (const h of await p.$$eval('a[href]', a => a.map(x => x.getAttribute('href')))) { if (/^https?:/.test(h)) continue; const [u, id] = h.replace('./', '').split('#'), file = path.join(dir, u || f); ok(`${f}: dead link ${h}`, fs.existsSync(file) && (!id || fs.readFileSync(file, 'utf8').includes(`id="${id}"`))); }
      if (shots) await p.screenshot({ path: path.join(shots, `${name}-${f.replace('.html', '')}.png`), fullPage: true });
    }
  }
  const p = await open({ viewport: { width: 1100, height: 900 } }), D = id => p.locator(`[data-demo="${id}"]`), text = id => D(id).innerText(), press = (id, n) => D(id).getByRole('button', { name: n }).first().click();
  await p.goto(base + 'rounds.html'); await press('rounds', 'Manager'); ok('rounds', /people disagree/.test(await text('rounds')));
  await p.locator('.quiz button[data-ok="1"]').first().click(); ok('quiz', await p.locator('.quiz .right').count() === 1);
  await p.locator('.can input').first().check(); await p.reload(); ok('tick is kept', await p.locator('.can input').first().isChecked());
  await p.goto(base + 'prepare.html');
  for (const d of ['1', '2', '3', '5', '7', '14', '30']) for (const h of ['1', '3']) for (const l of ['f', 'e']) for (const w of ['code', 'story']) {
    const s = D('plan').locator('select'); await s.nth(0).selectOption(d); await s.nth(1).selectOption(h); await s.nth(2).selectOption(l); await s.nth(3).selectOption(w);
    const t = await D('plan').locator('tbody').innerText(), nums = [...t.matchAll(/Days? (\d+)(?: to (\d+))?/g)]; let next = 1; for (const m of nums) { ok(`plan ${d}/${h}/${l}/${w}: day ${m[1]}`, +m[1] === next); next = +(m[2] || m[1]) + 1; }
    ok(`plan ${d}/${h}/${l}/${w} covers all days`, next === +d + 1); ok('plan has introduction', /introduction/.test(t)); ok(`plan ${d}/${h}/${l}/${w} has the weak spot`, (w === 'code' ? /coding problem|one easy problem/ : /stories/).test(t));
    if (shots && w === 'code' && l === 'e' && h === '1') console.log(`--- ${d} days\n${t}`);
  }
  await p.goto(base + 'intro.html'); const cv = D('cvline').locator('input'); await cv.nth(0).fill('responsible for'); await cv.nth(1).fill('the order module'); ok('vague words', /hides what you did/.test(await text('cvline')));
  await cv.nth(0).fill('cut'); await cv.nth(1).fill('the build time'); await cv.nth(2).fill('from 12 minutes to 4'); ok('cv line', /Cut the build time, from 12/.test(await text('cvline')) && await D('cvline').locator('.notes .ok').count() === 4);
  const it = D('intro').locator('textarea'); await it.nth(0).fill('I am a backend developer with three years in Java and I look after orders.'); await it.nth(1).fill('Last year I rebuilt the order search for a bookshop, and staff now find an order in 2 seconds instead of 15 seconds, even while a customer waits on the phone.'); await it.nth(2).fill('I enjoy that kind of work, and your role is about search at a much larger size.'); ok('intro', await D('intro').locator('.notes .ok').count() === 4);
  await press('intro', 'Start the clock'); await p.waitForTimeout(1100); await press('intro', 'Stop'); ok('clock', /You took 1 seconds?/.test(await text('intro')));
  await p.goto(base + 'projects.html'); await press('ladder', 'Ask the first'); for (let i = 0; i < 4; i++) await press('ladder', 'Ask one level'); ok('ladder', /admits a limit/.test(await text('ladder')));
  await p.goto(base + 'coding.html'); await D('order').getByRole('button', { name: 'Check', exact: true }).click(); ok('order wrong', /of 6 are in place/.test(await text('order')));
  const want = ['Repeat', 'Do a small', 'Say the simple', 'Check that', 'Write the code', 'Run it']; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const t = await D('order').locator('li').allInnerTexts(), at = t.findIndex(x => x.startsWith(want[i])); if (at <= i) break; await D('order').locator('li').nth(at).getByRole('button', { name: /Move up/ }).click(); }
  await D('order').getByRole('button', { name: 'Check', exact: true }).click(); ok('order right', /Right\. Four/.test(await text('order')));
  await p.goto(base + 'stories.html'); const st = D('star').locator('textarea'); await st.nth(0).fill('We had a release in two weeks and disagreed.'); await st.nth(1).fill('I had to get us to a decision.'); await st.nth(2).fill('I asked for their reasons. I wrote both options down. '.repeat(8)); await st.nth(3).fill('We released on time. Since then I test early.'); ok('star', await D('star').locator('.notes .ok').count() === 5 && /1 of 6/.test(await text('star')));
  await D('star').locator('select').selectOption('1'); ok('second story is empty', await D('star').locator('textarea').first().inputValue() === ''); await D('star').locator('select').selectOption('0'); ok('first story is kept', /disagreed/.test(await D('star').locator('textarea').first().inputValue()));
  await p.goto(base + 'day.html'); await press('breathe', 'Start'); ok('breathe', /Breathe in/.test(await text('breathe'))); await press('breathe', 'Stop');
  await p.goto(base + 'salary.html'); ok('offers', /offer B pays about 2 lakh more/.test(await text('offers'))); await D('offers').locator('input[type=range]').fill('100'); ok('offers full variable', /offer B pays about 0.5|both pay|offer A/.test(await text('offers')));
  await p.goto(base + 'after.html'); const lg = D('log'); await lg.locator('input').fill('<b>Why Redis?</b>'); await lg.locator('textarea').fill('Say the cost'); await press('log', 'Add the note'); ok('log', /<b>Why Redis\?<\/b>/.test(await text('log'))); await p.reload(); ok('log kept', /Why Redis/.test(await text('log'))); await press('log', 'Remove'); ok('log removed', !/Why Redis/.test(await text('log')));
  await p.goto(base + 'questions.html'); await press('mock', 'Ask me'); await press('mock', 'Show the answer'); ok('mock', /What they want to know/.test(await text('mock')));
  await p.goto(base + 'index.html'); ok('progress', /1 task/.test(await p.locator('#ptext').innerText()));
  await browser.close(); server.close(); console.log(bad.length ? bad.join('\n') : 'All good'); process.exitCode = bad.length ? 1 : 0;
})();
