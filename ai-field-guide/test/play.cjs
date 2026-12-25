/* Plays every demo until all its goals are reached. Run from the main folder: NODE_PATH=$(npm root -g) node ai-field-guide/test/play.cjs */
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), root = path.join(__dirname, '../..');
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(root, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); })); await new Promise(r => s.listen(0, r));
  const u = `http://localhost:${s.address().port}/ai-field-guide/`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } }); let bad = 0; p.setDefaultTimeout(5000);
  p.on('pageerror', e => { bad++; console.log('ERROR', e.message); }); await p.route(x => x.hostname !== 'localhost', r => r.abort());
  const demo = async (page, id, play) => { await p.goto(`${u}${page}.html`); const d = p.locator(`[data-demo=${id}]`), go = async (...names) => { for (const n of names) await d.getByRole('button', { name: n, exact: true }).click(); }, slide = async (n, ...v) => { for (const x of v) await d.locator('input[type=range]').nth(n).fill(String(x)); }; await play(d, go, slide); const won = await d.locator('.miss li.ok').count(), all = await d.locator('.miss li').count(); if (won !== all) { bad++; console.log(`${id}: ${won} of ${all} goals`); } };
  await demo('tokens', 'tokenbox', async (d, go) => { await d.locator('textarea').fill('refrigerator'); await d.locator('textarea').fill('the people have time'); await go('In Hindi', 'In English'); });
  await demo('dice', 'dice', async (d, go, slide) => { await slide(0, 0); await go('Roll 100 times'); await slide(0, 2); await go('Roll 100 times', 'Roll 100 times'); await slide(0, .7); await go('Roll 100 times', 'Roll 100 times', 'Roll 100 times'); });
  await demo('training', 'stages', (d, go) => go('2. Then saw good answers', '3. Then learned what people prefer', '1. Only read the library'));
  await demo('meaning', 'near', async d => { const [x, y] = [0, 1].map(i => d.locator('select').nth(i)); for (const [a, c] of [['tea', 'coffee'], ['cake', 'parcel'], ['refund', 'return']]) { await x.selectOption(a); await y.selectOption(c); } });
  await demo('rag', 'chunk', async (d, go, slide) => { await slide(0, 1, 2, 3); await d.locator('input[type=checkbox]').check(); });
  await demo('agents', 'agent', (d, go) => go('send_new_parcel(7)', 'Start again', 'find_order(7)', 'track_parcel(P88)', 'ask_a_person(…)', 'send_new_parcel(7)', 'Answer Rhea'));
  await demo('evals', 'evals', (d, go) => go('Version B', 'Version C', 'Version A', 'All eight cases', 'Version B', 'Version C'));
  await demo('safe', 'inject', async (d, go) => { const c = d.locator('input'); await go('Read my mail'); await c.nth(2).uncheck(); await go('Read my mail'); await c.nth(2).check(); await c.nth(3).check(); await go('Read my mail'); });
  await demo('leverage', 'speed', async (d, go, slide) => { await slide(0, 50); await slide(1, .25); await slide(2, 0); await go('A practised agent user', 'Same change, 200 files'); });
  await demo('ask', 'ask', async (d, go) => { await go('Fill in an example', 'Copy the request'); });
  await demo('check', 'catch', async (d, go) => { await go('Let it work'); for (const c of await d.locator('input').all()) await c.check(); await go('Let it work'); await d.getByText('Why is one left?', { exact: true }).click(); await p.waitForTimeout(80); });
  await demo('desk', 'desk', async (d, go) => { await go('Do a new job', 'Do a new job', 'Do a new job', 'Start over', 'Do a new job', '/clear', 'Do a new job', '/clear', 'Do a new job', 'Take a long break', '/compact'); });
  await demo('lanes', 'lanes', async (d, go, slide) => { await slide(0, 1, 2, 3, 4, 5, 6); await slide(1, 4); });
  await demo('night', 'night', (d, go) => go('Fill in an example', 'Codex'));
  for (const [page, id] of [['where', 'where'], ['ask', 'missing'], ['rules', 'rules'], ['effort', 'effort'], ['steer', 'steer'], ['safe', 'trust']]) await demo(page, id, async (d, go) => { const [bins, cards] = await p.evaluate(i => AIFG.CARDS[i], id); await d.getByRole('button', { name: bins[0], exact: true }).click(); for (let n = 0; n < cards.length * 2; n++) { const t = await d.locator('.item').textContent(), c = cards.find(x => x.t === t); if (!c) break; await go(bins[c.a]); } });
  /* ten days, commands, tools, start page */
  await p.goto(u + 'start.html'); await p.locator('.days input').first().check(); await p.reload(); if (!await p.locator('.days input').first().isChecked()) { bad++; console.log('the days are not kept'); }
  await p.locator('#find').fill('clear'); const n = await p.locator('.cmd tbody tr:visible').count(); if (!n || n > 5) { bad++; console.log('find a command: ' + n); } await p.locator('#find').fill('zzz'); if (!await p.locator('#none').isVisible()) { bad++; console.log('no message for an unknown command'); }
  await p.goto(u + 'lanes.html'); await p.getByRole('button', { name: 'Codex', exact: true }).click(); if (await p.locator('[data-tool=claude]:visible').count() || !await p.locator('[data-tool=codex]:visible').count()) { bad++; console.log('only Codex does not work'); }
  await p.goto(u + 'daily.html'); if (await p.locator('.recipe').count() !== 12) { bad++; console.log('12 prompts expected'); }
  await p.goto(u + 'index.html'); await p.locator('.hpick button').first().click(); await p.getByRole('button', { name: 'Let it write' }).click(); if (!/^the .+\.$/.test(await p.locator('.hline').textContent())) { bad++; console.log('start page: ' + await p.locator('.hline').textContent()); }
  console.log(bad ? bad + ' problems' : 'Every demo can be played to the end'); await b.close(); s.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
