= Cooking at home is one thing, running a kitchen every day another. You want to know what is going on, notice when something runs over, and be able to change the salt without rebuilding the kitchen.
## Settings come from outside
The same code runs on your laptop, in the test and in production. What differs comes from the **environment**. Read everything at the start, in one place, and stop at once if something is missing.
```node Fail early, not at midnight
process.env.PORT = '8080';

function readConfig(env) {
  const missing = ['PORT', 'DATABASE_URL'].filter(k => !env[k]);
  if (missing.length) throw new Error('missing settings: ' + missing.join(', '));
  return { port: Number(env.PORT), db: env.DATABASE_URL };
}

try { readConfig(process.env); } catch (e) { console.log(e.message); }
console.log(readConfig({ PORT: '8080', DATABASE_URL: 'postgres://…' }).port + 1);
```
All values in `process.env` are texts. `if (process.env.DEBUG)` is also true for `DEBUG=false`.
`NODE_ENV=production` is read by many packages. Express then keeps templates in memory and doesn't show stack traces.
## Logs for machines
In production nobody reads logs line by line. Programs search them. So write one JSON object per line, with a level, a time and the request number.
```node Structured logs
const log = (level, msg, extra) => console.log(JSON.stringify({ level, msg, ...extra }));

log('info', 'order made', { requestId: 'r-81', orderId: 12, ms: 34 });
log('error', 'payment failed', { requestId: 'r-81', code: 'CARD_DECLINED' });
```
Take `pino` for real work. Never log passwords, tokens or card numbers. Write to standard output, and let the platform collect it.
Three things together make a system visible: **logs** (what happened), **metrics** (how much, how fast), and **traces** (the way of one request through all services). OpenTelemetry is the common standard.
## Memory that only grows
V8 cleans up what nobody can reach any more. A **leak** is something you don't need, but that is still reachable. The four usual ones:
| Leak | Cure |
|---|---|
| a `Map` as cache without an end | a limit (LRU) and a TTL |
| listeners added again and again | `off`, `once`, `signal` |
| `setInterval` never stopped | `clearInterval` |
| a closure that holds a big object | keep only what you need |
@demo leak
```node A cache that never forgets
const cache = new Map();
function handle(id) {
  cache.set(id, 'x'.repeat(1000));      // every visitor stays forever
}
for (let i = 0; i < 5000; i++) handle(i);
console.log('still held:', cache.size);
```
**How to find it:** does the memory after cleaning (`process.memoryUsage().heapUsed`) rise over hours? Take a **heap snapshot** at two moments (`node --inspect`, then the Memory tab in Chrome) and compare: which kind of object got more, and who holds it?
```real Live objects, in numbers
const mb = n => (n / 1024 / 1024).toFixed(0);
globalThis.gc ??= (require('node:v8').setFlagsFromString('--expose-gc'), require('node:vm').runInNewContext('gc'));

gc(); const start = process.memoryUsage().heapUsed;
let big = Array.from({ length: 300_000 }, (_, i) => ({ id: i }));
gc(); console.log('more than 5 MB with the list?', mb(process.memoryUsage().heapUsed - start) > 5);
big = null;
gc(); console.log('less than 2 MB without it?', mb(process.memoryUsage().heapUsed - start) < 2);
```
A process that uses more than its limit ends with “JavaScript heap out of memory”. `--max-old-space-size=2048` raises the limit. That helps if the work needs it, and only delays the end if there is a leak.
## Slow: where is the time?
| You see | Likely | Look at |
|---|---|---|
| CPU at 100%, everything slow | code blocks the loop | CPU profile: `node --cpu-prof`, flame graph |
| CPU low, still slow | waiting for something | traces, slow queries, the pool |
| Some requests very slow | garbage collection, or one big job | event loop delay, p99 |
Look at **p95 and p99**, not at the average. “p99 is 900 ms” means: one of a hundred requests takes longer than that.
```node An average hides the pain
const ms = [...Array(97).fill(20), 900, 950, 990];
const p = q => ms.toSorted((a, b) => a - b)[Math.ceil(q / 100 * ms.length) - 1];
console.log('average', ms.reduce((a, b) => a + b) / ms.length);
console.log('p50', p(50), ' p95', p(95), ' p99', p(99));
```
## Are you alive? Are you ready?
```node Two different questions
import express from 'express';
const app = express();
let database = false;

app.get('/live', (req, res) => res.send('yes'));            // no? then restart me
app.get('/ready', (req, res) =>                             // no? then send nobody to me
  database ? res.send('yes') : res.status(503).send('not yet'));
app.listen(3000);
app.post('/connect', (req, res) => { database = true; res.send('the database is there'); });
//> GET /live
//> GET /ready
//> POST /connect
//> GET /ready
```
Don't ask the database in `/live`. If the database is away for a moment, all your servers would be restarted, and that makes it worse.
~ “For a slow service I first ask: is the CPU busy or not? Busy means a profile. Not busy means waiting, so I look at traces, queries and the pool. For memory I compare two heap snapshots.”
```task u1 | Write an `LRU` cache with a limit. `get` gives the value or `undefined`. `set` adds one. When there are more than `max`, the one that was not used for the longest time goes.
hint: A Map keeps the order of adding. On get: delete and set again. The oldest is map.keys().next().value.
test: const L = value('LRU'), c = new L(2); c.set('a', 1); c.set('b', 2); eq(c.get('a'), 1, 'get a'); c.set('c', 3); eq([c.get('a'), c.get('b'), c.get('c')], [1, undefined, 3], 'a, b, c after a was used and c was added')
test: const L = value('LRU'), c = new L(2); c.set('a', 1); c.set('b', 2); c.set('a', 9); c.set('c', 3); eq([c.get('a'), c.get('b')], [9, undefined], 'set on a key that is there counts as used'); const d = new L(3); for (let i = 0; i < 100; i++) d.set(i, i); eq(d.size, 3, 'size after 100 values with a limit of 3')
start:
class LRU {
  #map = new Map();
  constructor(max) { this.max = max; }
  get size() { return this.#map.size; }
  get(key) { return this.#map.get(key); }
  set(key, value) { this.#map.set(key, value); }
}
sol:
class LRU {
  #map = new Map();
  constructor(max) { this.max = max; }
  get size() { return this.#map.size; }

  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value);        // now it is the newest
    return value;
  }

  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.max) this.#map.delete(this.#map.keys().next().value);
  }
}
```
```quiz The CPU is at 5%, but requests take 3 seconds. What do you do first?
* Look at what the requests wait for: queries, other services, the pool | The thread has nothing to do. So the time is lost elsewhere.
- Start worker threads | They help when the CPU is busy.
- Raise the memory limit | Nothing points to memory.
```
?* How do you find a memory leak?
Watch the memory over time. If it rises after each cleaning, compare two heap snapshots, look for the kind of object that grows, and see who holds it. Usual reasons: caches without a limit, listeners, timers.
?* How do you find out why an app is slow?
First CPU or waiting. Busy CPU: a CPU profile with a flame graph. Waiting: traces and slow queries. And measure p95 and p99.
?* How do you handle settings and secrets?
Through environment variables, checked once at the start. Secrets come from a store such as AWS Secrets Manager, never from Git.
? What does `NODE_ENV=production` change?
Express caches templates and hides stack traces. Many packages leave out checks. It is only a text that packages read. Node itself does nothing with it.
? What is the difference between liveness and readiness?
Liveness: does the process still work? If not, restart it. Readiness: can it take requests now? If not, send it nothing for the moment.
? What does PM2 do?
It starts your app again after a crash, runs several copies, and collects logs. In Kubernetes the platform does this.
? How does garbage collection work in V8?
New objects go into a small area that is cleaned often and quickly. What survives twice moves to the old area, which is cleaned more seldom. V8 keeps what can be reached from the roots.
?+ What is event loop utilization?
The share of time in which the loop works and doesn't wait. Near 1 means that this process is full. It is a better sign for scaling than CPU alone.
