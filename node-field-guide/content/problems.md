= These are the small things interviewers ask you to build at a whiteboard. Each one shows whether you understood a chapter. Try without looking. Then open the solution and explain it aloud.
## How to go about it
1. Repeat the task in your own words, and ask about the edges: empty list? errors? order?
2. Say the simple solution first, then write it.
3. Try it with a small example, step by step.
4. Name what you would add in real life: limits, time limits, logs.
You already built these in earlier chapters: [promisify](async.html), [mapLimit](async.html), [retry](async.html), [an event emitter](events.html), [an LRU cache](running.html), [a rate limiter](security.html), [a lock](data.html). Here come more.
```task x1 | Write `runAll(middlewares, req, res)`, the heart of Express. Each middleware is `(req, res, next)`. Call them in order. `runAll` gives a promise that is ready when the last one called `next()`, and that fails when one throws or calls `next(err)`.
hint: A function go(i): if i is the end, resolve. Otherwise call middlewares[i] with next = err => err ? reject(err) : go(i + 1).
test: const f = value('runAll'), log = []; const req = {}; await wait(() => f([(q, s, n) => { log.push(1); q.user = 'asha'; n(); }, async (q, s, n) => { await sleep(5); log.push(q.user); n(); }], req, {})); eq(log, [1, 'asha'], 'The order')
test: const f = value('runAll'); let later = false; const third = (q, s, n) => { later = true; n(); }; eq((await fails(() => f([(q, s, n) => n(new Error('no')), third], {}, {})))?.message, 'no', 'next(err)'); eq((await fails(() => f([() => { throw new Error('sync'); }, third], {}, {})))?.message, 'sync', 'throw'); eq((await fails(() => f([async () => { throw new Error('async'); }, third], {}, {})))?.message, 'async', 'throw in an async function'); ok(!later, 'After an error the others must not run.')
start:
function runAll(middlewares, req, res) {

}
sol:
function runAll(middlewares, req, res) {
  return new Promise((resolve, reject) => {
    async function go(i) {
      if (i === middlewares.length) return resolve();
      try {
        await middlewares[i](req, res, err => err ? reject(err) : go(i + 1));
      } catch (err) {
        reject(err);
      }
    }
    go(0);
  });
}
```
```task x2 | Write `match(pattern, path)`: `match('/teas/:id', '/teas/7')` gives `{ id: '7' }`, without a match `null`. A pattern without `:` that fits gives `{}`.
hint: Split both at '/'. Different lengths: null. Then compare part by part.
test: const m = value('match'); eq(m('/teas/:id', '/teas/7'), { id: '7' }, "match('/teas/:id', '/teas/7')"); eq(m('/teas', '/teas'), {}, "match('/teas', '/teas')"); eq(m('/teas/:id', '/teas'), null, "match('/teas/:id', '/teas')"); eq(m('/teas/:id', '/cups/7'), null, "match('/teas/:id', '/cups/7')")
test: const m = value('match'); eq(m('/u/:user/orders/:order', '/u/asha/orders/12'), { user: 'asha', order: '12' }, 'Two names'); eq(m('/teas/:name', '/teas/green%20tea'), { name: 'green tea' }, 'A name with %20 must be decoded'); eq(m('/teas/:id', '/teas/'), null, 'An empty part')
start:
function match(pattern, path) {

}
sol:
function match(pattern, path) {
  const want = pattern.split('/'), have = path.split('/');
  if (want.length !== have.length) return null;

  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) {
      if (!have[i]) return null;
      params[want[i].slice(1)] = decodeURIComponent(have[i]);
    } else if (want[i] !== have[i]) return null;
  }
  return params;
}
```
```task x3 | Write `withTimeout(fn, ms)`. It calls `fn(signal)`. If it takes longer than `ms`, the signal is aborted and the promise fails with the message `timeout`. No timer may stay behind.
hint: new AbortController(). Promise.race between fn(signal) and a promise that rejects in a timer. clearTimeout in finally.
test: const w = value('withTimeout'); eq(await wait(() => w(async () => 'ok', 50)), 'ok', 'A quick job'); let seen; const e = await fails(() => w(signal => { seen = signal; return new Promise(() => {}); }, 20)); eq(e?.message, 'timeout', 'The message of the error'); ok(seen?.aborted, 'The signal must be aborted.')
test: const w = value('withTimeout'); let signal; await wait(() => w(async s => { signal = s; }, 30)); await sleep(50); ok(signal && !signal.aborted, 'The timer still ran after the job was done. Clear it.'); eq((await fails(() => w(async () => { throw new Error('own'); }, 30)))?.message, 'own', 'An error of fn itself')
start:
async function withTimeout(fn, ms) {
  return fn();
}
sol:
async function withTimeout(fn, ms) {
  const controller = new AbortController();
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('timeout'));
    }, ms);
  });
  try {
    return await Promise.race([fn(controller.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}
```
```task x4 | Write a class `Queue` for jobs. `add(job)` takes an async function and gives a promise with its result. At most `limit` jobs run at the same time. The event `idle` is sent when nothing is left.
hint: extends EventEmitter. A list of waiting jobs and a number running. After each job: running--, start the next, or emit('idle').
test: const Q = value('Queue'), q = new Q(2); let now = 0, most = 0, idle = 0; q.on('idle', () => idle++); const job = (n, bad) => async () => { now++; most = Math.max(most, now); await sleep(5); now--; if (bad) throw new Error('bad ' + n); return n; }; const r = await wait(() => Promise.allSettled([q.add(job(1)), q.add(job(2, true)), q.add(job(3)), q.add(job(4))])); eq(r.map(x => x.value ?? x.reason?.message), [1, 'bad 2', 3, 4], 'The results'); eq(most, 2, 'Jobs at the same time'); await sleep(5); eq(idle, 1, 'How often idle was sent')
start:
const { EventEmitter } = require('node:events');

class Queue extends EventEmitter {
  constructor(limit) { super(); this.limit = limit; }
  add(job) { return job(); }
}
sol:
const { EventEmitter } = require('node:events');

class Queue extends EventEmitter {
  #waiting = [];
  #running = 0;
  constructor(limit) { super(); this.limit = limit; }

  add(job) {
    return new Promise((resolve, reject) => {
      this.#waiting.push({ job, resolve, reject });
      this.#next();
    });
  }

  async #next() {
    if (this.#running === this.limit || !this.#waiting.length) return;
    const { job, resolve, reject } = this.#waiting.shift();
    this.#running++;
    try { resolve(await job()); } catch (err) { reject(err); }
    this.#running--;
    if (this.#waiting.length) this.#next();
    else if (!this.#running) this.emit('idle');
  }
}
```
```task x5 | Write a circuit breaker `breaker(fn, { max, wait })`. After `max` errors in a row it is open: calls fail at once with `open`, without calling `fn`. After `wait` ms it lets one call through. If that works, everything is normal again.
hint: Keep `errors` and `until`. A success sets errors to 0. After an error with errors >= max set until = Date.now() + wait.
test: const b = value('breaker'); let calls = 0, good = false; const f = b(async x => { calls++; if (!good) throw new Error('down'); return x; }, { max: 2, wait: 40 }); const m = async () => (await fails(() => f(1)))?.message; eq([await m(), await m(), await m()], ['down', 'down', 'open'], 'Three calls while the service is down'); eq(calls, 2, 'How often fn was called'); await sleep(50); good = true; eq(await wait(() => f(7)), 7, 'A call after the pause'); eq(await wait(() => f(8)), 8, 'The next call')
test: const b = value('breaker'); let n = 0; const f = b(async () => { if (++n % 2) throw new Error('down'); return 'ok'; }, { max: 2, wait: 1000 }); const out = []; for (let i = 0; i < 4; i++) out.push(await f().catch(e => e.message)); eq(out, ['down', 'ok', 'down', 'ok'], 'Error, success, error, success: never two errors in a row'); let c = 0; const g = b(async () => { c++; throw new Error('down'); }, { max: 1, wait: 20 }); await g().catch(() => {}); await sleep(30); await g().catch(() => {}); eq((await fails(() => g()))?.message, 'open', 'The trial call failed: open again')
start:
function breaker(fn, { max, wait }) {
  return fn;
}
sol:
function breaker(fn, { max, wait }) {
  let errors = 0, until = 0;
  return async (...args) => {
    if (errors >= max) {
      if (Date.now() < until) throw new Error('open');
      until = Date.now() + wait;          // only this one call may try
    }
    try {
      const value = await fn(...args);
      errors = 0;
      return value;
    } catch (err) {
      if (++errors >= max) until = Date.now() + wait;
      throw err;
    }
  };
}
```
```task x6 | Repair this service. It has four bugs from the chapters: an answer comes twice, a file is read in a blocking way, the name can lead out of the folder, and the text of an error reaches the user.
hint: return before the 400. await fs.promises.readFile. path.basename(name) === name. In the error handler: 404 for ENOENT, otherwise 500 with a fixed text.
test: const a = await http('GET', '/file?name=menu.txt'); eq([a.status, a.text], [200, 'Masala 120'], 'GET /file?name=menu.txt'); eq((await http('GET', '/file')).status, 400, 'GET /file without a name'); ok(!rows.some(r => r.err || /headers/.test(r.log ?? '')), 'There is still an error in the log.'); not(/readFileSync/, 'Read the file without Sync.')
test: const r = await http('GET', '/file?name=../secret.txt'); ok([400, 403, 404].includes(r.status) && !/gold/.test(r.text), `GET /file?name=../secret.txt gave ${r.status} ${r.text}`); const n = await http('GET', '/file?name=none.txt'); eq(n.status, 404, 'A file that isn’t there'); ok(!/ENOENT|\/app/.test(n.text), 'The answer shows inner details: ' + n.text)
start:
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('files', { recursive: true });
fs.writeFileSync('files/menu.txt', 'Masala 120');
fs.writeFileSync('secret.txt', 'gold');

const app = express();
app.get('/file', (req, res) => {
  const { name } = req.query;
  if (!name) res.status(400).send('name is missing');
  const text = fs.readFileSync(path.join('files', String(name)), 'utf8');
  res.send(text);
});
app.use((err, req, res, next) => res.status(500).send(err.message));
app.listen(3000);
//> GET /file?name=menu.txt
//> GET /file?name=../secret.txt
//> GET /file?name=none.txt
sol:
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('files', { recursive: true });
fs.writeFileSync('files/menu.txt', 'Masala 120');
fs.writeFileSync('secret.txt', 'gold');

const app = express();
app.get('/file', async (req, res) => {
  const { name } = req.query;
  if (typeof name !== 'string' || path.basename(name) !== name) {
    return res.status(400).send('a file name, please');
  }
  const text = await fs.promises.readFile(path.join('files', name), 'utf8');
  res.send(text);
});
app.use((err, req, res, next) => {
  if (err.code === 'ENOENT') return res.status(404).send('no such file');
  res.status(500).send('something went wrong');
});
app.listen(3000);
//> GET /file?name=menu.txt
//> GET /file?name=../secret.txt
//> GET /file?name=none.txt
```
## Questions without code
?* Design a service that shortens links. How would you do it in Node?
`POST /links` makes a short code and stores code and address. `GET /:code` answers with a redirect. Reads are far more common, so put a cache such as Redis in front. Make the code from a counter or from random characters with a unique index. Count clicks through a queue, not in the request. Several copies behind a load balancer, no state inside.
?* How would you build a chat with Node?
WebSockets, for example Socket.IO. Each server only knows its own connections. So messages go through Redis Pub/Sub or a broker to the other servers. Store the messages in a database, with a number per room, so that a client can ask for what it missed.
?* An import of a file with two million lines crashes. What do you change?
Read it as a stream, work in groups of about 1000 rows, respect backpressure, and do it in a background job, not in the request. Remember how far you came, so that a restart can go on.
? Your API gets ten times more traffic tomorrow. What do you do?
Measure first. Then: more copies, a cache for the most common reads, indexes, a pool of the right size, rate limits, and slow work into a queue.
? A new version makes everything slow. What are your first steps?
Go back to the old version, so that users are fine again. Then look for the reason with profiles and traces in peace. Afterwards add a test or an alarm for it.
? How do two services talk to each other?
Directly with HTTP or gRPC, when an answer is needed now. Through a queue or Kafka, when it can come later. Always with a time limit, some tries and an idempotent receiver.
?+ What do you look at first when you read someone else's Node code?
Missing `await`, `Sync` functions, errors that are swallowed, inputs without a check, listeners and timers without an end, and text put together for a query.
