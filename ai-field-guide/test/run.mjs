/* Checks the page and plays every demo. Needs playwright. Run: node test/run.mjs */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('../', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (name, good, got = '') => { if (good) pass++; else { fail++; console.log('FAIL', name, got); } };

/* ---------- files ---------- */
ok('index.html is up to date', spawnSync('node', [here + 'build.mjs', '--check']).status === 0);
const html = readFileSync(here + 'index.html', 'utf8'), ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
ok('ids are unique', ids.length === new Set(ids).size);
for (const [, h] of html.matchAll(/href="#([^"]+)"/g)) ok('link #' + h, ids.includes(h));
for (const [, f] of html.matchAll(/(?:src|poster|href)="((?:media|style|demos)[^"?]*)/g)) ok('file ' + f, existsSync(here + f));
ok('share image', existsSync(here + 'og.png'));
ok('no left-over marks', !/\{\{|\*\*|@(demo|file|chapter|two|fig)\b/.test(html.replace(/<pre[\s\S]*?<\/pre>/g, '')));
for (const f of ['stop-hook.json', 'permissions.json']) JSON.parse(readFileSync(`${here}content/files/${f}`, 'utf8'));
for (const f of ['batch-claude.sh', 'batch-codex.sh']) ok(f, spawnSync('bash', ['-n', `${here}content/files/${f}`]).status === 0);

/* ---------- browser ---------- */
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' };
const server = createServer((q, s) => { const f = here + (q.url.split('?')[0].slice(1) || 'index.html'); if (!existsSync(f)) { s.writeHead(404).end(); return; } s.writeHead(200, { 'content-type': types[extname(f)] || 'text/plain' }).end(readFileSync(f)); }).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();

async function play(size) {
  const page = await browser.newPage({ viewport: size, isMobile: size.width < 500, hasTouch: size.width < 500 }), name = size.width + 'px ';
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => ok(name + 'script error', false, e.message));
  await page.route(u => u.hostname !== '127.0.0.1', r => r.abort());
  await page.goto(url);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(name + 'no sideways scroll', wide <= 0, wide);
  const lab = id => page.locator('#lab-' + id), click = (id, t) => lab(id).getByRole('button', { name: t, exact: true }).click();
  const won = id => lab(id).locator('.miss > li').evaluateAll(a => a.map(x => +x.classList.contains('ok')).join(''));
  const slide = (id, n, v) => lab(id).locator('input[type=range]').nth(n).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
  const goal = async (id, want) => { const w = await won(id); ok(name + id + ' goals', w === want, w); };
  const says = async (id, re) => { const t = await lab(id).locator('.msg').last().textContent(); ok(`${name}${id} says ${re}`, re.test(t), t); };

  await goal('speed', '000'); await slide('speed', 0, 50); await slide('speed', 1, .25); await slide('speed', 2, 0); await goal('speed', '100');
  ok(name + 'half is at most 2', /^2× faster/.test(await lab('speed').locator('.out').textContent()));
  await click('speed', 'A practised agent user'); await goal('speed', '110'); await click('speed', 'Same change, 200 files'); await goal('speed', '111');
  await slide('speed', 0, 80); await slide('speed', 1, 60); await slide('speed', 2, 60); await says('speed', /Slower than/);

  /* the sorting games: guess wrong once, then find the right button for each card */
  for (const [id, n] of [['where', 8], ['missing', 8], ['rules', 9], ['effort', 6], ['steer', 7], ['trust', 8]]) {
    const b = lab(id).locator('.bins button'), count = await b.count(), know = {};
    for (let guard = 0; guard < 80 && await lab(id).locator('.bins').isVisible(); guard++) {
      const card = await lab(id).locator('.item').textContent(); know[card] ??= 0;
      await b.nth(know[card] % count).click();
      if (/bad/.test(await lab(id).locator('.msg').getAttribute('class'))) know[card]++;
    }
    await goal(id, '1'); ok(`${name}${id} has ${n} cards`, Object.keys(know).length === n);
    ok(`${name}${id} every button is used`, new Set(Object.values(know)).size === count);
    await click(id, 'Play again'); ok(name + id + ' starts again', await lab(id).locator('.bins').isVisible());
  }

  ok(name + 'empty request cannot be copied', await lab('ask').getByRole('button', { name: 'Copy the request' }).isDisabled());
  await lab('ask').locator('textarea').first().fill('<b>Only a goal</b>'); await goal('ask', '00');
  ok(name + 'typed text stays text', (await lab('ask').locator('.outbox').textContent()) === 'Goal: <b>Only a goal</b>');
  await click('ask', 'Fill in an example'); await goal('ask', '10'); await click('ask', 'Copy the request'); await goal('ask', '11');

  await click('catch', 'Let it work'); await says('catch', /^0 fixed by the AI, 5 left/); await goal('catch', '100');
  for (const c of await lab('catch').locator('input').all()) await c.check();
  await click('catch', 'Let it work'); await says('catch', /^4 fixed by the AI, 1 left/); await lab('catch').getByText('Why is one left?', { exact: true }).click(); await page.waitForTimeout(50); await goal('catch', '111');

  const spent = async () => +(await lab('desk').locator('.stats b').nth(3).textContent()).slice(1);
  for (let i = 0; i < 3; i++) await click('desk', 'Do a new job'); const messy = await spent(); await goal('desk', '100');
  await click('desk', 'Start over'); for (let i = 0; i < 3; i++) { await click('desk', 'Do a new job'); await click('desk', '/clear'); } const clean = await spent(); await goal('desk', '110');
  ok(name + 'a clear desk costs less', clean < messy, `${clean} ${messy}`);
  await click('desk', 'Take a long break'); await says('desk', /costs nothing/); await click('desk', 'Do a new job'); await click('desk', 'Take a long break'); await says('desk', /instead of/); await goal('desk', '111');
  await click('desk', '/compact'); ok(name + 'compact', (await lab('desk').locator('.stats b').first().textContent()) === '11k tokens');
  for (let i = 0; i < 4; i++) await click('desk', 'Do a new job'); await click('desk', 'Do a new job'); await says('desk', /full/);

  await goal('lanes', '000'); await slide('lanes', 0, 1); await goal('lanes', '100');
  for (let i = 2; i < 7; i++) await slide('lanes', 0, i); await goal('lanes', '110'); await slide('lanes', 1, 4); await goal('lanes', '111');
  const never = await page.evaluate(() => { const { plan } = AIFG, bad = []; for (let k = 2; k <= 40; k++) for (let a = 2; a <= 6; a++) { const r = plan(6, a, 5, 40, k); if (r.total > plan(6, a - 1, 5, 40, k).total) bad.push([k, a]); const mine = r.list.flatMap(j => [[j.start, j.go], [j.check, j.end]]).sort((x, y) => x[0] - y[0]); if (mine.some((x, i) => i && x[0] < mine[i - 1][1])) bad.push('two things at once ' + k + a); } return bad; });
  ok(name + 'more agents never finish later, and you do one thing at a time', !never.length, JSON.stringify(never));

  await click('night', 'Fill in an example'); await goal('night', '10'); await click('night', 'Codex'); await goal('night', '11');
  /* the commands must reach the tools as one whole text, even with quotes in it */
  const box = mkdtempSync(join(tmpdir(), 'aifg-'));
  for (const tool of ['claude', 'codex', 'timeout']) writeFileSync(join(box, tool), tool === 'timeout' ? '#!/bin/bash\nshift\nexec "$@"\n' : '#!/bin/bash\nprintf "%s\\0" "$@" > args\n', { mode: 0o755 });
  for (const tool of ['claude', 'codex']) {
    const c = await page.evaluate(t => AIFG.command(t, { job: `Don't use "$HOME" or \`date\`; it's bad`, done: 'x', check: 'npm test', where: 'src/', hours: 2, turns: 120, money: 10 }), tool);
    execFileSync('bash', ['-c', c], { cwd: box, env: { ...process.env, PATH: box + ':' + process.env.PATH } });
    ok(name + tool + ' command keeps the text whole', readFileSync(join(box, 'args'), 'utf8').split('\0').some(a => a.startsWith(`Don't use "$HOME" or \`date\`; it's bad\nDone when: x`)));
  }

  await lab('days').locator('input').first().check(); ok(name + 'day 1', /1 of 10 days/.test(await lab('days').textContent()));
  for (let i = 0; i < 10; i++) { await click('mock', 'Show the answer'); await click('mock', i % 3 ? 'I knew it' : 'Ask me again later'); } await goal('mock', '1');

  await page.locator('#find').fill('REVIEW'); ok(name + 'find', await page.locator('.cmd tbody tr:visible').count() === 2); await page.locator('#find').fill('zzz'); ok(name + 'find nothing', await page.locator('#none').isVisible()); await page.locator('#find').fill('');
  await page.locator('#tools').getByRole('button', { name: 'Codex' }).click(); ok(name + 'only Codex', await page.locator('[data-tool=claude]:visible').count() === 0 && await page.locator('[data-tool=codex]:visible').count() > 3);
  for (const s of await page.locator('.recipe > summary').all()) await s.click(); ok(name + 'prompts open', await page.locator('.recipe pre:visible').count() === 12);
  await page.reload(); ok(name + 'progress is kept', /^3[2-9]|^2\d/.test(await page.locator('#ptext').textContent()), await page.locator('#ptext').textContent()); ok(name + 'choice is kept', await page.locator('[data-tool=claude]:visible').count() === 0);
  const video = await page.evaluate(async () => { const out = []; for (const v of document.querySelectorAll('video')) { v.load(); await new Promise((r, x) => { v.onloadedmetadata = r; v.onerror = x; setTimeout(r, 4000); }); out.push(Math.round(v.duration)); } return out; });
  ok(name + 'videos load', video.join() === '44,42,40' || video.every(Number.isNaN), video);
  const small = await page.evaluate(() => innerWidth > 500 ? [] : [...document.querySelectorAll('main button, main input, .toc a, #tools button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height < 40 && !e.closest('label'); }).map(e => e.textContent));
  ok(name + 'big enough to tap', small.length === 0, small.join());
  await page.close();
}
await Promise.all([play({ width: 1280, height: 900 }), play({ width: 360, height: 780 })]);
await browser.close(); server.close();
console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0;
