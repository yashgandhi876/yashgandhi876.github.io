= You never free memory by hand. The **garbage collector** starts from the things your program can still reach, such as global names and running functions, and follows every link. What it can’t reach is thrown away.
## Leaks
So a **memory leak** is something you no longer need but can still reach. The usual suspects:
- Timers from `setInterval` that nobody stops.
- Event listeners on `window` or `document` that stay after their part of the page is gone.
- A cache that only grows. Give it a limit, or use a `WeakMap`.
- Removed page elements that an array or a closure still holds.
@demo reach
## Remembering answers
```js Remembering answers: memoize
function memoize(fn) {
  const answers = new Map();
  return key => {
    if (!answers.has(key)) answers.set(key, fn(key));
    return answers.get(key);
  };
}
const square = memoize(n => { console.log('working…'); return n * n; });
console.log(square(9));
console.log(square(9));
```
## Speed
**Speed, in the right order:** measure first, with the Performance tab. Then do less work: fewer requests, smaller files, load parts when they are needed. Then avoid blocking the worker for more than about 50 ms at a time. Clever tricks inside a loop come last.
| Big O | In plain words | Example |
|---|---|---|
| O(1) | The same time, however long the list | `map.get(key)` |
| O(n) | Twice the list, twice the time | `list.includes(x)`, one loop |
| O(n log n) | A bit more than that | `sort` |
| O(n²) | Twice the list, four times the time | A loop in a loop. Try a `Map` or a `Set` |
## Practice
```quiz Which one is a memory leak?
* A Map of answers that only grows | Right. You can still reach the entries, so nobody may remove them. Set a limit.
- An array inside a function that has returned | Nobody can reach it any more, so it is cleaned up.
- Two objects that point at each other, and nobody else points at them | The collector starts from the roots, so circles are no problem.
```
```task memoize | memoize | medium
Write `memoize(fn)` for a function with any number of simple arguments. The same arguments must not run fn again. `memoize(f)`(1, "2") and `memoize(f)`("1", 2) are different calls.
hint: Use a Map. JSON.stringify(args) makes a key that keeps text and numbers apart. Ask with has, not with get.
test: let n = 0; const f = memoize((a, b) => { n++; return a + '-' + b; }); check('works', f(1, 2), '1-2'); f(1, 2); check('the same call runs once', n, 1); f(2, 1); check('the order matters', n, 2); f('1', 2); check('text and numbers are different', n, 3); let m = 0; const g = memoize(() => { m++; }); g(); g(); check('remembers undefined too', m, 1);
start:
function memoize(fn) {
  // your code here
}
sol:
function memoize(fn) {
  const answers = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (!answers.has(key)) answers.set(key, fn.apply(this, args));
    return answers.get(key);
  };
}
```
? What is memoization?
Remembering the results of a function so that the same input isn’t worked out twice. It suits slow, pure functions. Limit the size of the memory, or it becomes a leak.
? How do you show 10,000 rows without freezing the page?
Put only the visible rows in the page and swap them while scrolling (virtualisation), or show them in pages. If you must add many, build them in a `DocumentFragment` and add them in one go.
?* How does garbage collection work?
The engine starts from the roots, such as globals and the current stack, and marks everything it can reach. The rest is removed. New objects are checked often and old ones less often, because most objects live a short time.
?* What causes memory leaks, and how do you find them?
Forgotten timers and listeners, caches without a limit, and removed elements that are still held somewhere. In DevTools, open the Memory tab, take a heap snapshot, repeat the action a few times, take another one, and compare what grew.
? How do you make a slow page faster?
Measure first. Then send less JavaScript (code splitting, tree shaking), load images late, cache, and break up tasks longer than 50 ms. Measure again, and look at what users feel: loading, response to a tap, and jumping content.
