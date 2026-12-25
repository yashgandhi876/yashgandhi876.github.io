= The waiter walks the same round again and again: look at the clock, look at the kitchen window, look at the notes on the counter, say goodbye to those who leave. At each stop the waiter finishes everything that lies there. This round is the **event loop**.
## The round
@demo phases
| Stop | What is waiting there |
|---|---|
| **Timers** | `setTimeout` and `setInterval` whose time is over |
| **Poll** | results of files and network; here Node also waits when there is nothing to do |
| **Check** | `setImmediate` |
| **Close** | goodbye callbacks, such as `socket.on('close')` |
(There are two more small stops for Node's own use: “pending callbacks” and “idle, prepare”.)
## Two queues that go first
Between any two callbacks Node empties two small queues completely:
1. `process.nextTick`
2. **microtasks**: `.then`, code after `await`, `queueMicrotask`
They don't belong to a stop. They always push in.
```node The classic interview question
const fs = require('node:fs');
console.log('1 start');

setTimeout(() => console.log('6 timeout'), 0);

fs.readFile(__filename, () => {
  setTimeout(() => console.log('9 timeout inside'), 0);
  setImmediate(() => console.log('8 immediate inside'));
  console.log('7 file');
});

Promise.resolve().then(() => console.log('4 promise'));
process.nextTick(() => console.log('3 tick'));
queueMicrotask(() => console.log('5 microtask'));

console.log('2 end');
```
Read it like this: first the whole program from top to bottom (1, 2). Then ticks (3), then microtasks (4, 5). Then the round begins: timers (6), later the file (7), right after it the check stop (8), and in the next round the timer (9).
> Inside an I/O callback, `setImmediate` always comes before `setTimeout(…, 0)`. In the main program the order of these two is not certain. It depends on how quickly Node has started.
~ “After the main code, Node empties the nextTick queue, then the promise queue. Then the loop goes through timers, poll, check and close. After each callback the two small queues are emptied again.”
## The await that surprises people
Code after `await` is a microtask, even if there is nothing to wait for.
```node Where does the function pause?
async function brew() {
  console.log('B');
  await null;
  console.log('D');
}

console.log('A');
brew();
console.log('C');
```
## How to starve the loop
A tick that makes a new tick, again and again, never lets the round go on. The same is true for microtasks. `setImmediate` is polite: each one waits for the next round.
```node Three rounds of ticks before the timer gets its turn
let n = 0;
function tick() { console.log('tick', ++n); if (n < 3) process.nextTick(tick); }

setTimeout(() => console.log('timer, at last'), 0);
process.nextTick(tick);
```
Without `n < 3` the timer would never run, and a server would answer nobody.
```node Big work in small pieces
const list = Array.from({ length: 9 }, (_, i) => i);

function work(from) {
  for (let i = from; i < Math.min(from + 3, 9); i++) list[i] *= 2;
  console.log('piece done, up to', from + 3);
  if (from + 3 < 9) setImmediate(work, from + 3);
}

setImmediate(() => console.log('  a user is served'));
work(0);
```
## A timer is a promise not to be early
`setTimeout(f, 100)` means: not before 100 ms. If the thread is busy, it comes later.
```node Late, because somebody was in the way
const start = performance.now();

setTimeout(() => {
  const ms = performance.now() - start;
  console.log(ms >= 50 ? 'much too late' : 'on time');
}, 10);

while (performance.now() - start < 60) {}   // blocks for 60 ms
```
This is also how you measure the health of a server: how late are the timers? The number is called **event loop lag**. `perf_hooks.monitorEventLoopDelay()` gives it to you.
```task l1 | Put the numbers right, so that the log says 1, 2, 3, 4, 5. Change only the numbers.
hint: Main code first, then tick, then promise, then the round.
test: eq(logs, ['1', '2', '3', '4', '5'], 'The log'); uses(/setImmediate/, 'Keep all five lines.'); uses(/nextTick/, 'Keep all five lines.'); uses(/\.then/, 'Keep all five lines.')
start:
const fs = require('node:fs');
fs.readFile(__filename, () => {
  setImmediate(() => console.log(1));
  Promise.resolve().then(() => console.log(2));
  process.nextTick(() => console.log(3));
  setTimeout(() => console.log(4), 0);
  console.log(5);
});
sol:
const fs = require('node:fs');
fs.readFile(__filename, () => {
  setImmediate(() => console.log(4));
  Promise.resolve().then(() => console.log(3));
  process.nextTick(() => console.log(2));
  setTimeout(() => console.log(5), 0);
  console.log(1);
});
```
```task l2 | `sum(numbers, done)` must not block. Add at most 1000 numbers, then let others work, and go on. At the end call `done(total)`.
hint: A function step(i, total) that adds a piece and calls setImmediate(step, i + 1000, total).
test: const s = value('sum'), order = []; const r = await wait(() => new Promise(ok => { s(Array(5000).fill(2), t => { order.push('done'); ok(t); }); setTimeout(() => order.push('timer'), 0); setImmediate(() => order.push('user')); })); eq(r, 10000, 'The sum of 5000 times 2'); ok(order.includes('user') && order.indexOf('user') < order.indexOf('done'), 'Another callback had to wait until your sum was finished. Take a break with setImmediate.')
test: eq(await wait(() => new Promise(ok => value('sum')([], ok))), 0, 'The sum of an empty list')
start:
function sum(numbers, done) {
  let total = 0;
  for (const n of numbers) total += n;
  done(total);
}
sol:
function sum(numbers, done) {
  function step(i, total) {
    const end = Math.min(i + 1000, numbers.length);
    for (; i < end; i++) total += numbers[i];
    if (i < numbers.length) setImmediate(step, i, total);
    else done(total);
  }
  step(0, 0);
}
```
```quiz What is printed: setTimeout(a, 0), Promise.resolve().then(b), process.nextTick(c), and d() called directly?
* d, c, b, a | Direct code, then ticks, then promises, then the timers.
- d, b, c, a | In CommonJS files, ticks go before promises.
- a, b, c, d | 0 ms doesn't mean “now”. It means “in the next round, at the earliest”.
```
?* Explain the event loop.
One thread goes round and round: timers, poll (files and network), check (`setImmediate`), close. At each stop it runs the callbacks that wait there. After every callback it first empties the `nextTick` queue, then the microtasks. If nothing waits any more, the program ends.
?* What is the difference between `process.nextTick` and `setImmediate`?
The names are the wrong way round. `nextTick` runs right after the current code, before anything else. `setImmediate` runs in the check stop of the round. For breaks in long work use `setImmediate`, because `nextTick` can starve the loop.
?* What is the difference between `setImmediate` and `setTimeout(fn, 0)`?
Both run later in the round, at different stops. Inside an I/O callback, `setImmediate` always comes first. From the main program the order is not certain. And 0 is changed to 1 ms.
?* Which comes first: a promise or `nextTick`?
In a CommonJS file `nextTick`. After a top-level `await` in an ES module it is the other way round, because this code is already part of the microtasks.
? What are microtasks and macrotasks?
Microtasks are promise callbacks and `queueMicrotask`. All of them run before the loop goes on. Macrotasks are timers, I/O and immediates. After each one, the microtasks get their turn.
? What blocks the event loop?
Long loops, `JSON.parse` on very big texts, `Sync` functions, and regular expressions that go wrong (ReDoS).
? How do you notice a blocked loop?
Measure its delay with `monitorEventLoopDelay`, and look at a CPU profile. Users notice it too: all requests get slow at the same time.
? When does a Node program end?
When nothing is left to wait for: no timer, no open connection, no server. `timer.unref()` says “don't stay alive only for this one”.
?+ Does `await` block the thread?
No. It pauses only this function. The thread does other things in the meantime.
