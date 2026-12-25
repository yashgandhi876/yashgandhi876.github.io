= You order by telephone. Old way: “Call me back when it's ready” (**callback**). New way: you get a ticket with a number that will turn green or red (**promise**). And with `await` you simply stand at the counter with your ticket, while others are served.
## Three styles, one job
```node 1. Callback: the error always comes first
const fs = require('node:fs');
fs.writeFileSync('tea.txt', 'Masala');

fs.readFile('tea.txt', 'utf8', (err, text) => {
  if (err) return console.log('error', err.code);
  console.log('callback:', text);
});
```
```node 2. A promise, and 3. await
import fs from 'node:fs/promises';
await fs.writeFile('tea.txt', 'Masala');

await fs.readFile('tea.txt', 'utf8')
  .then(text => console.log('promise:', text))
  .catch(err => console.log('error', err.code));

try {
  console.log('await:', await fs.readFile('nothing.txt', 'utf8'));
} catch (err) {
  console.log('await: error', err.code);
}
```
**Error first** is an old agreement in Node: `callback(err, result)`. If all went well, `err` is `null`.
Callbacks inside callbacks inside callbacks lead to code that moves to the right and handles errors five times. People call it **callback hell**. `await` cures it.
`util.promisify` turns a function with an error-first callback into one that gives a promise.
```node From callback to promise
const { promisify } = require('node:util');

function brew(kind, cb) {
  setTimeout(() => kind === 'coffee' ? cb(new Error('no coffee here')) : cb(null, kind + ' tea'), 5);
}

const brewTea = promisify(brew);
brewTea('green').then(console.log);
brewTea('coffee').catch(e => console.log(e.message));
```
## One after the other, or together?
@demo together
```node The same three jobs in two ways
import { setTimeout as sleep } from 'node:timers/promises';
const job = async (name, ms) => { await sleep(ms); console.log('done', name); return name; };

const t1 = performance.now();
for (const n of ['a', 'b', 'c']) await job(n, 40);
console.log('one by one: more than 100 ms?', performance.now() - t1 > 100);

const t2 = performance.now();
await Promise.all([job('a', 40), job('b', 20), job('c', 30)]);
console.log('together: more than 100 ms?', performance.now() - t2 > 100);
```
| You want | Use |
|---|---|
| all results, and stop at the first error | `Promise.all` |
| all results, good or bad | `Promise.allSettled` |
| the first that is finished, good or bad | `Promise.race` |
| the first good one | `Promise.any` |
```node all gives up, allSettled tells everything
const jobs = () => [Promise.resolve('tea'), Promise.reject(new Error('no milk')), Promise.resolve('cup')];

try { await Promise.all(jobs()); } catch (e) { console.log('all:', e.message); }

for (const r of await Promise.allSettled(jobs()))
  console.log(r.status, r.value ?? r.reason.message);
```
! `Promise.all` doesn't stop the other jobs. It only stops waiting for them.
! `list.forEach(async x => { await … })` doesn't wait for anything. Use `for … of` for one after the other, or `Promise.all(list.map(…))` for all together.
## Not too many at once
A thousand requests at the same time can bring down the server you ask. Set a limit: for example five at a time. This is a favourite task in interviews. You will build it below.
## Give up after a while
Never wait forever. An `AbortSignal` cancels a job, and `AbortSignal.timeout(ms)` makes one that rings by itself.
```node A server that is too slow
import http from 'node:http';
http.createServer((req, res) => setTimeout(() => res.end('late'), 500)).listen(3000);

try {
  await fetch('http://localhost:3000/', { signal: AbortSignal.timeout(50) });
} catch (e) {
  console.log(e.name);
}
process.exit();
```
## Which request am I?
You want each line of the log to show the number of its request, without handing the number to every function. `AsyncLocalStorage` keeps a value for everything that follows from one call, also after an `await`.
```real A pocket that travels with the request
import { AsyncLocalStorage } from 'node:async_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
const request = new AsyncLocalStorage();
const log = text => console.log(`[request ${request.getStore()}]`, text);

async function handle() {
  log('starts');
  await sleep(10);
  log('ends');           // still knows its number
}

request.run(1, handle);
request.run(2, handle);
```
```task a1 | Write `promisify(fn)` yourself. `fn` takes a callback `(err, value)` as its last argument.
hint: return (...args) => new Promise((resolve, reject) => fn(...args, (err, value) => …));
test: const p = value('promisify'); eq(await wait(() => p((a, b, cb) => setTimeout(() => cb(null, a + b), 5))(2, 3)), 5, 'A function that adds 2 and 3'); const e = await fails(() => p(cb => cb(new Error('no milk')))()); ok(e?.message === 'no milk', 'An error must reject the promise.')
start:
function promisify(fn) {

}
sol:
function promisify(fn) {
  return (...args) => new Promise((resolve, reject) => {
    fn(...args, (err, value) => err ? reject(err) : resolve(value));
  });
}
```
```task a2 | Write `mapLimit(list, limit, fn)`: it calls the async `fn` for each item, but never more than `limit` at the same time. It returns the results in the order of the list.
hint: Start `limit` workers. Each one takes the next index in a loop until the list is empty. Then await Promise.all(workers).
test: const m = value('mapLimit'); let now = 0, most = 0; const r = await wait(() => m([1, 2, 3, 4, 5, 6, 7], 3, async x => { now++; most = Math.max(most, now); await new Promise(ok => setTimeout(ok, x % 2 ? 15 : 5)); now--; return x * 10; })); eq(r, [10, 20, 30, 40, 50, 60, 70], 'The results'); eq(most, 3, 'Jobs at the same time')
test: eq(await wait(() => value('mapLimit')([], 2, async x => x)), [], 'An empty list'); const e = await fails(() => value('mapLimit')([1, 2], 2, async () => { throw new Error('x'); })); ok(e, 'An error in fn must reject.')
start:
async function mapLimit(list, limit, fn) {
  return Promise.all(list.map(fn));
}
sol:
async function mapLimit(list, limit, fn) {
  const results = [];
  let next = 0;

  async function worker() {
    while (next < list.length) {
      const i = next++;
      results[i] = await fn(list[i]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, worker));
  return results;
}
```
```task a3 | Write `retry(fn, times)`: call the async `fn`. After an error wait 10 ms, then 20, then 40 and so on, and try again. After `times` tries give up with the last error.
hint: A for loop with try and catch. In catch: if it was the last try, throw. Otherwise wait 10 * 2 ** i.
test: const r = value('retry'); let n = 0; const t = performance.now(); eq(await wait(() => r(async () => { if (++n < 3) throw new Error('not yet'); return 'ok'; }, 5)), 'ok', 'A job that works at the third try'); eq(n, 3, 'Number of tries'); ok(performance.now() - t >= 28, 'Wait 10 ms and then 20 ms between the tries.')
test: let n = 0; const e = await fails(() => value('retry')(async () => { n++; throw new Error('down ' + n); }, 3)); eq(e?.message, 'down 3', 'The last error'); eq(n, 3, 'Number of tries when nothing works')
start:
async function retry(fn, times) {
  return fn();
}
sol:
async function retry(fn, times) {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === times - 1) throw err;
      await new Promise(r => setTimeout(r, 10 * 2 ** i));
    }
  }
}
```
```quiz ids.forEach(async id => { await save(id); }); console.log('all saved'); What is wrong?
* The log comes before anything is saved | forEach doesn't wait for the promises of its function.
- Only the first id is saved | All are started. Nobody waits for them.
- Nothing | An error in save would also be lost.
```
?* What is an error-first callback?
A function that Node calls with `(err, result)`. You must look at `err` first. If it is not `null`, the result can't be used.
?* What is the difference between `Promise.all` and `Promise.allSettled`?
`all` gives all results, or stops at the first error. `allSettled` always waits for everything and tells you for each one whether it worked.
?* How do you avoid callback hell?
With promises and `await`. Old functions you turn into promises with `util.promisify`, or you use the ready ones such as `fs.promises`.
? What happens to a rejected promise that nobody catches?
Node ends the program with an error (since version 15). So catch errors, or let the framework do it. As a last net there is `process.on('unhandledRejection')`.
? Why is `return await` useful inside `try`?
Without `await`, the function leaves the `try` before the promise is finished, and `catch` doesn't see the error.
? How do you add a time limit to a job?
Best with a signal that really stops it: `AbortSignal.timeout(1000)`. `Promise.race` with a timer only stops the waiting, and the job runs on.
? What is exponential backoff with jitter?
Wait longer after each failed try: 1, 2, 4 seconds. Jitter adds a little chance, so that not all clients come back in the same moment.
?+ What is `AsyncLocalStorage` good for?
For values that belong to one request, such as its number or the user, in logs and tracing. You don't have to hand them through all functions.
