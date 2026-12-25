= Now the big one. JavaScript has **one worker**, but the page still feels alive while it waits. How?
## The rule
Slow work, such as timers and downloads, is done by the browser, not by your worker. When it is ready, a small job is put in a **queue**. The worker always follows the same rule:
1. Finish the current code until the call stack is empty.
2. Do **all** the **microtasks**: promise callbacks, the code after an `await`, `queueMicrotask`.
3. The browser may now paint the screen.
4. Do **one task**: a timer, a click, a message. Then go back to 2.
Think of a doctor. The patient in the room comes first. Then all the quick questions from people already seen (microtasks). Only then the next patient from the waiting room (a task).
@demo loop
## What blocks the page
> `setTimeout(fn, 0)` doesn’t mean “now”. It means “as soon as the current code and every microtask are finished”.
A long loop blocks everything: no clicks, no timers, no painting. Split the work into parts, or give it to a **Web Worker**, which is a second worker with its own memory. This page’s Run button uses one, so your endless loop can’t freeze the page.
Node.js has the same idea with a few more queues. `process.nextTick` callbacks usually run before promise callbacks, and `setImmediate` runs right after the phase that handles files and network. The [Node.js guide](../node-field-guide/loop.html) shows them step by step.
~ JavaScript runs one thing at a time. When the stack is empty, it runs all the microtasks, such as promise callbacks, then one task, such as a timer, and repeats. So a resolved promise always runs before a zero timeout.
```guess Which order?
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C')).then(() => console.log('D'));
(async () => {
  console.log('E');
  await null;
  console.log('F');
})();
console.log('G');
===
* A | E | G | C | F | D | B
- A | G | C | D | E | F | B
- A | E | G | B | C | F | D
- A | E | F | G | C | D | B
> Normal code first: A, E (async code is normal code until its first await), G. Then the microtasks in the order they were added: C, F, and then D, which was added when C was done. The timer comes last.
```
## Practice
```task batch | Once is enough | hard
Many parts of a program ask for the same work, for example “draw the page again”. `batch(fn)` gives a function that you can call many times. `fn` runs only once, after the current code is finished, and before any timer.
hint: “After the current code, before any timer” is a microtask. Remember in the closure whether one is already waiting.
after: React and Vue collect several changes into one update in a similar way.
test: let n = 0; const draw = batch(() => { n++; }); const log = []; setTimeout(() => log.push('timer saw ' + n), 0); draw(); draw(); draw(); check('not at once', n, 0); await null; await null; check('one time', n, 1); await wait(10); check('before the timer', log, ['timer saw 1']); draw(); await wait(5); check('works again', n, 2)
start:
function batch(fn) {
  // your code
}
sol:
function batch(fn) {
  let waiting = false;
  return () => {
    if (waiting) return;
    waiting = true;
    queueMicrotask(() => {
      waiting = false;
      fn();
    });
  };
}
```
?* Explain the event loop.
JavaScript runs one thing at a time on a call stack. When the stack is empty, it runs all microtasks (promise callbacks), then the browser may paint, then it runs one task (timer, click, message), and repeats. Slow work such as network requests happens outside and comes back as a task or a microtask.
?* What is the difference between a microtask and a task?
Microtasks are promise callbacks, code after `await`, and `queueMicrotask`. Tasks are timers, events and messages. The whole microtask queue is emptied after each task, so microtasks come first. Endless microtasks can freeze the page.
? Is setTimeout exact?
No. The delay is a minimum. The callback waits until the stack and the microtasks are done. Timers nested several levels deep wait at least 4 ms, and browsers slow timers down in background tabs.
? If JavaScript has one thread, how can it do heavy work?
Give it to a Web Worker (or worker threads in Node). A worker has its own memory and event loop and talks through `postMessage`. It can’t touch the DOM. Or split the work into small pieces so that the page can breathe in between.
?+ Can microtasks starve the page?
Yes. If each microtask adds another one, the queue never gets empty, and no click, timer or painting gets a turn. A chain of `setTimeout` doesn’t have this problem, because the browser can do other things between two tasks.
