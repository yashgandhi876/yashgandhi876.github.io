= `async` and `await` are a nicer way to use promises. `await` means “pause **this function** until the buzzer goes”. The rest of the program carries on.
## try, catch, finally
```js Errors work the normal way
const wait = (ms, value) => new Promise(resolve => setTimeout(resolve, ms, value));
async function brew(kind) {
  await wait(20);
  if (kind === 'coffee') throw new Error('We only sell tea');
  return `${kind} is ready`;             // an async function always returns a promise
}
async function serve(kind) {
  try {
    console.log(await brew(kind));
  } catch (error) {
    console.log('Sorry:', error.message);
  } finally {
    console.log('next!');
  }
}
await serve('chai');
await serve('coffee');
```
## One after the other, or together
**One after the other, or together?** If the second task doesn’t need the first one’s answer, start them together. Move the sliders:
@demo serial
```js The slow loop and the fast one
const wait = (ms, value) => new Promise(resolve => setTimeout(resolve, ms, value));
const load = id => wait(60, `item ${id}`);
let start = Date.now();
for (const id of [1, 2, 3]) await load(id);                // one after the other
console.log('slow took over 150 ms:', Date.now() - start > 150);
start = Date.now();
const items = await Promise.all([1, 2, 3].map(load));      // all together
console.log('fast took under 150 ms:', Date.now() - start < 150);
console.log(items);
```
## Two traps
! `forEach(async …)` does not wait for anything. Use `for…of` with `await`, or `Promise.all` with `map`.
! `return brew()` inside `try` won’t be caught there. Write `return await brew()` if this function should handle the error.
## Practice
```quiz Three requests of 1 second each don’t need each other. How long does `await a(); await b(); await c();` take?
* About 3 seconds | Right. Start them together with Promise.all, and it is about 1 second.
- About 1 second | Only if all three start before the first await.
- It depends on the number of threads | JavaScript waits here because you told it to.
```
```task order | One after the other | medium
`inOrder(jobs)` runs functions that return promises. Start each job only when the one before is done. Give back the results.
hint: A for…of loop with await inside is all you need.
after: forEach(async …) would start all of them at once.
test: const log = []; const job = (n, ms) => async () => { log.push('start ' + n); await wait(ms); log.push('end ' + n); return n; }; check('results', await inOrder([job(1, 20), job(2, 5)]), [1, 2]); check('one at a time', log, ['start 1', 'end 1', 'start 2', 'end 2']); check('no jobs', await inOrder([]), [])
start:
async function inOrder(jobs) {
  // your code
}
sol:
async function inOrder(jobs) {
  const results = [];
  for (const job of jobs) results.push(await job());
  return results;
}
```
```task retry | Retry with a wait | hard
Write async `retry(fn, times, ms)`. Call fn. If it fails, wait ms milliseconds and try again, with at most times tries in all. After the last failure, throw its error, without waiting.
hint: Use a loop with try/catch inside. On the last round, throw the error again.
test: let n = 0; check('works at the third try', await retry(async () => { if (++n < 3) throw new Error('no'); return 'yes'; }, 5, 5), 'yes'); check('stops after a success', n, 3); let m = 0, why; try { await retry(async () => { m++; throw new Error('try ' + m); }, 3, 5); } catch (e) { why = e.message; } check('throws the last error', why, 'try 3'); check('tries three times', m, 3); const t = Date.now(); let k = 0; await retry(async () => { if (++k < 3) throw 1; }, 3, 40); check('waits between the tries', Date.now() - t >= 70, true);
start:
async function retry(fn, times, ms) {
  // your code here
}
sol:
async function retry(fn, times, ms) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i >= times) throw error;
      await new Promise(resolve => setTimeout(resolve, ms));
    }
  }
}
```
```task pool | A pool: only a few at a time | hard
Write async `pool(jobs, limit)`. jobs is a list of functions that return promises. Run them all, but never more than limit at the same time. Give back the results in order.
hint: Start limit workers. Each one takes the next index in a loop until no jobs are left. Then wait for all the workers.
test: let now = 0, most = 0; const job = (ms, v) => async () => { now++; most = Math.max(most, now); await wait(ms); now--; return v; }; const t = Date.now(); check('results in order', await pool([job(60, 'a'), job(10, 'b'), job(30, 'c'), job(10, 'd'), job(40, 'e')], 2), ['a', 'b', 'c', 'd', 'e']); check('two at a time, not more and not fewer', most, 2); check('starts the next one as soon as one is done', Date.now() - t < 135, true); check('no jobs', await pool([], 3), []);
start:
async function pool(jobs, limit) {
  // your code here
}
sol:
async function pool(jobs, limit) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}
```
?* What does async/await do under the hood?
An `async` function always returns a promise. `await` pauses that function, gives the worker back, and continues in a microtask when the promise is settled. Rejections become exceptions, so `try/catch` works.
?* How do you handle errors in async code?
With `try/catch` around `await`, or with `.catch()` at the end of a chain. Every promise needs an owner: await it, return it or catch it. Otherwise you get an unhandled rejection, which ends a Node process by default.
? What goes wrong with await inside forEach?
`forEach` ignores the promises, so the code after it runs too early and errors get lost. Use `for…of` to go one by one, or `await Promise.all(list.map(fn))` to go together.
? How do you run many requests, but only five at a time?
Start five workers that share one list. Each takes the next item, awaits it, and goes on until the list is empty. Then `await Promise.all(workers)`. It is the “pool” task in this guide.
