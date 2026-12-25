= When a function is created, it packs a backpack with links to the variables around it. It carries that backpack wherever it goes, even after the outer function has finished. The function together with its backpack is a **closure**.
## A private counter
```js A private counter
function makeCounter() {
  let count = 0;                        // nobody outside can touch this
  return {
    add: () => ++count,
    read: () => count,
  };
}
const visits = makeCounter();
const orders = makeCounter();           // a second, separate backpack
visits.add();
visits.add();
orders.add();
console.log(visits.read(), orders.read());
```
## The loop question
The backpack holds the **variable itself**, not a photo of its value. That explains the most famous interview question of all. Step through both versions:
@demo closure
## Where you use them
Closures are everywhere: event handlers, `debounce`, private data, functions that remember earlier results, and React hooks.
```js once: run a function a single time
function once(fn) {
  let done = false, result;
  return (...args) => {
    if (!done) { done = true; result = fn(...args); }
    return result;
  };
}
const pay = once(amount => { console.log('charging', amount); return 'paid'; });
console.log(pay(60), pay(60));
```
! While a closure is alive, everything in its backpack stays in memory. A forgotten event listener that holds a large array is a classic memory leak.
~ A closure is a function plus the variables around it at the place where it was created. I use it to keep state private, for example the timer inside a debounce function.
## Practice
```quiz What does a closure keep?
* The variable itself | Right. If somebody changes it later, the closure sees the new value.
- A copy of the value when it was created | That is the usual mistake, and the reason for 3 3 3.
- Only constants | Any variable around it that the function uses.
```
```task limited | Only a few times | medium
`limited(fn, times)` gives back a function that calls `fn` at most `times` times. After that it returns `undefined` and doesn’t call `fn`.
hint: Keep the number of calls that are left in the closure.
after: Each limited function has its own counter, because each call of limited makes a new variable.
test: let n = 0; const f = limited(x => { n++; return x * 2; }, 2); check('first two calls', [f(1), f(2)], [2, 4]); check('then nothing', f(3), undefined); check('fn ran twice', n, 2); const a = limited(() => 'a', 1), b = limited(() => 'b', 1); a(); check('they don’t share a counter', b(), 'b')
start:
function limited(fn, times) {
  // your code
}
sol:
function limited(fn, times) {
  let left = times;
  return (...args) => {
    if (left === 0) return undefined;
    left--;
    return fn(...args);
  };
}
```
```task once | once | easy
Write `once(fn)`. The function it returns calls fn only the first time. Later calls give back the first result.
hint: Keep two variables in the closure: done and result.
test: let n = 0; const f = once((a, b) => { n++; return a + b; }); check('the first call works', f(1, 2), 3); check('the second gives the same result', f(5, 5), 3); check('fn ran one time', n, 1); let m = 0; const g = once(() => { m++; }); g(); g(); check('also when the result is undefined', m, 1);
start:
function once(fn) {
  // your code here
}
sol:
function once(fn) {
  let done = false, result;
  return function (...args) {
    if (!done) {
      done = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}
```
?* What is a closure? Give a real use.
A function together with the variables around it at the place where it was created. It keeps access to them after the outer function has returned. Uses: private state, `debounce`, `once`, `memoize`, event handlers and React hooks.
?* Why does a var loop with setTimeout print 3 3 3? How do you fix it?
There is one shared `i`, and the loop has finished before any timer runs. With `let`, each round gets its own `i`, so you see 0 1 2. Older fixes: wrap the body in a function that takes `i`, or pass it as an extra argument: `setTimeout(fn, 0, i)`.
? What is an IIFE?
A function that runs as soon as it is defined: `(() => { … })()`. Before modules, people used it to keep names out of the global scope. Today a block or a module does that.
? Can closures cause memory leaks?
Yes, if the closure itself stays reachable. A listener or interval that nobody removes keeps everything it uses in memory. Remove listeners, clear timers, and don’t capture large objects without need.
