/* Load the page, then: node test/browser.js  (needs Playwright). Checks for errors, sideways scrolling and the demos. */
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const shots = process.argv[2];
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), problems = [];
  await page.route(/^https?:/, r => r.abort());                                  // fonts are not needed here
  page.on('pageerror', e => problems.push('error: ' + e.message));
  const ok = (name, cond) => { if (!cond) problems.push('failed: ' + name); };
  await page.goto(pathToFileURL(path.join(__dirname, '../index.html')).href);
  await page.click('#expand');
  const D = id => page.locator('#demo-' + id), click = (id, t) => D(id).getByRole('button', { name: t }).first().click(), text = id => D(id).innerText();

  for (let i = 0; i < 9; i++) await click('memory', 'Next step');
  ok('memory ends with garbage', await D('memory').locator('.cell.dead').count() === 2);
  await D('pool').locator('select').nth(1).selectOption('1'); ok('pool literal', /a == b is true/.test(await text('pool')));
  await D('pool').locator('select').nth(1).selectOption('3'); ok('pool run time', /a == b is false/.test(await text('pool')));
  await D('dispatch').locator('select').nth(1).selectOption('meet(x);'); await click('dispatch', 'meet a dog'); ok('dispatch', /Not this time/.test(await text('dispatch')));
  for (let i = 0; i < 6; i++) await click('finally', 'Next step'); ok('finally', /really returns -1/.test(await text('finally')));
  await D('chooser').locator('select').nth(0).selectOption('map'); await D('chooser').locator('input').check(); ok('chooser', /ConcurrentHashMap/.test(await text('chooser')));
  await click('hashmap', /collision/); ok('collision', /Collision!/.test(await text('hashmap')));
  await click('hashmap', 'put'); ok('tea in bucket 1', /gives bucket 1\./.test(await text('hashmap')));
  await click('hashmap', 'Add 6'); await click('hashmap', 'Add 6'); ok('resize', /in 32 buckets/.test(await text('hashmap')));
  await D('stream').getByLabel('.limit(2)').check(); ok('limit', /\[50, 120\].*ran 4 times/.test(await text('stream')));
  await D('stream').getByLabel('.sorted()').check(); ok('sorted', /\[50, 80\]/.test(await text('stream')));
  await D('stream').getByLabel('.toList()').uncheck(); ok('lazy', /Nothing happened/.test(await text('stream')));
  for (const b of ['A:', 'B:', 'A:', 'B:', 'A:', 'B:']) await click('race', b); ok('lost update', /One update is lost/.test(await text('race')));
  await D('race').locator('input').check(); await click('race', 'A:'); ok('lock blocks', await D('race').getByRole('button', { name: /BLOCKED/ }).isDisabled());
  await click('deadlock', 'Rhea'); await click('deadlock', 'Amit'); ok('deadlock', /DEADLOCK/.test(await text('deadlock')));
  await D('deadlock').locator('input').check(); for (const b of ['Rhea', 'Rhea', 'Rhea', 'Amit', 'Amit', 'Amit']) await click('deadlock', b); ok('no deadlock', /cannot happen/.test(await text('deadlock')));
  ok('virtual', /about 5 s/.test(await text('virtual')));
  for (let i = 0; i < 8; i++) await click('gc', 'Handle'); ok('promotion', await D('gc').locator('.pane').nth(3).locator('i').count() > 0);

  const P = await page.evaluate(() => window.PUZZLES);
  for (const p of P) { await D('puzzles').locator('.opts button').filter({ hasText: new RegExp('^' + p.right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click(); ok('puzzle ' + p.title, /Right\./.test(await text('puzzles'))); await click('puzzles', 'Next puzzle'); }
  ok('all solved', (await text('puzzles')).includes(`${P.length} of ${P.length} solved`));
  await click('mock', 'Start'); for (let i = 0; i < 5; i++) { await click('mock', 'Show the answer'); await click('mock', i % 2 ? 'I knew it' : 'Not yet'); } ok('mock', /You knew 2 of 5/.test(await text('mock')));

  for (const w of [320, 375, 768, 1280]) for (const s of ['light', 'dark']) {
    await page.setViewportSize({ width: w, height: 850 }); await page.emulateMedia({ colorScheme: s });
    const over = await page.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth <= W ? '' : [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('pre,.lines,.tbl,.chips')).slice(0, 3).map(e => e.className || e.tagName).join(); });
    ok(`no sideways scroll at ${w}`, !over);
    if (shots && (w === 375 || w === 1280)) for (const id of ['', '#oop', '#hashmap', '#streams', '#threads', '#memory', '#puzzles']) {
      await page.evaluate(h => h ? document.querySelector(h).scrollIntoView() : scrollTo(0, 0), id); await page.waitForTimeout(60);
      await page.screenshot({ path: `${shots}/${w}-${s}-${id.slice(1) || 'top'}.jpg`, type: 'jpeg', quality: 80 });
    }
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'All good');
  process.exit(problems.length ? 1 : 0);
})();
