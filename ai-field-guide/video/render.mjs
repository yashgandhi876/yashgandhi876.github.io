/* Makes media/*.mp4 with the voice from video/voice/ and the poster pictures. Needs playwright and ffmpeg.
   If the words in content/videos.json change, run video/voice.py first.
   node video/render.mjs            all videos
   node video/render.mjs loop       one video
   node video/render.mjs loop poster  only its poster picture
   node video/render.mjs loop 12.5  one picture, for checking: /tmp/loop-12.5.jpg */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('./', import.meta.url), videos = JSON.parse(readFileSync(new URL('../content/videos.json', here)));
const [only, ...times] = process.argv.slice(2), FPS = 30, POSTER = { loop: 18.9, desk: 27.6, lanes: 25 };
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(new URL('index.html', here).href);
await page.evaluate(() => Promise.all(['500 30px Inter', '600 30px Inter', '400 30px "JetBrains Mono"', '600 30px "Space Grotesk"', '700 30px "Space Grotesk"'].map(f => document.fonts.load(f))));
const shot = (id, ts, q = .92, words = true) => page.evaluate(([id, ts, cues, q]) => ts.map(t => { draw(id, t, cues); return document.querySelector('canvas').toDataURL('image/jpeg', q).slice(23); }), [id, ts, words && videos[id].cues, q]).then(a => a.map(x => Buffer.from(x, 'base64')));
for (const id of only ? [only] : Object.keys(videos)) {
  if (times[0] !== 'poster' && times.length) { for (const t of times) writeFileSync(`/tmp/${id}-${t}.jpg`, (await shot(id, [+t]))[0]); continue; }
  if (times[0] !== 'poster') await film(id);
  writeFileSync(new URL(`../media/${id}.jpg`, here), (await shot(id, [POSTER[id]], .8, false))[0]);
  console.log(id, 'done');
}
async function film(id) {
  const out = new URL(`../media/${id}.mp4`, here).pathname, voice = new URL(`voice/${id}.m4a`, here).pathname;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-i', voice, '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = videos[id].length * FPS;
  for (let i = 0; i < n; i += 15) for (const b of await shot(id, Array.from({ length: Math.min(15, n - i) }, (_, k) => (i + k) / FPS))) if (!ff.stdin.write(b)) await once(ff.stdin, 'drain');
  ff.stdin.end(); await once(ff, 'close');
}
await browser.close();
