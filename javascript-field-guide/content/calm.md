= Some events fire dozens of times a second: typing, scrolling, resizing. You don’t want a search request for every letter.
## The lift and the bus
**Debounce** is a lift door. Each new person makes it wait again, and it closes when nobody has come for a while. **Throttle** is a bus: it leaves every ten minutes, however many people are waiting.
@demo calm
## Debounce
```js Debounce in six lines
function debounce(fn, ms) {
  let timer;                                   // lives in the closure
  return function (...args) {
    clearTimeout(timer);                       // somebody came: wait again
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
const search = debounce(text => console.log('searching for', text), 50);
search('c'); search('ch'); search('chai');
```
| | Runs | Use it for |
|---|---|---|
| Debounce | Once, after things go quiet | Search box, autosave, window resize |
| Throttle | At most once per period | Scroll position, dragging, games |
## Practice
```quiz A search box should ask the server when the user stops typing. You take …
* debounce | Right. It waits for a quiet moment.
- throttle | That would also ask in the middle of a word.
- setInterval | That asks again and again, even when nobody types.
```
```task debounce | debounce | medium
Write `debounce(fn, ms)`. fn runs with the latest arguments, once there has been no call for ms milliseconds.
hint: Keep the timer in the closure. Each call clears it and starts a new one.
test: const got = []; const f = debounce(x => got.push(x), 30); f('a'); f('b'); f('c'); check('nothing runs at once', got, []); await wait(90); check('only the last call runs', got, ['c']); f('d'); await wait(90); check('it works again later', got, ['c', 'd']); let who; const o = { n: 7, f: debounce(function () { who = this?.n; }, 5) }; o.f(); await wait(40); check('keeps this', who, 7);
start:
function debounce(fn, ms) {
  // your code here
}
sol:
function debounce(fn, ms) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
```
```task throttle | throttle | medium
Write `throttle(fn, ms)`. The first call runs at once. Calls within the next ms milliseconds are ignored.
hint: Remember the time of the last run, starting at minus infinity.
test: const got = []; const f = throttle(x => got.push(x), 60); f(1); check('the first call runs at once', got, [1]); f(2); f(3); check('quick calls are ignored', got, [1]); await wait(120); f(4); check('after the wait it runs again', got, [1, 4]);
start:
function throttle(fn, ms) {
  // your code here
}
sol:
function throttle(fn, ms) {
  let last = -Infinity;
  return function (...args) {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    fn.apply(this, args);
  };
}
```
?* What is the difference between debounce and throttle?
Debounce waits until calls stop for a while, then runs once: search boxes, autosave. Throttle runs at most once per period: scrolling, dragging.
?+ What are leading and trailing calls?
Leading means: run at the first call, then stay quiet. Trailing means: run at the end of the period, with the latest arguments. Debounce is usually trailing. For scrolling, a throttle often does both, so that the last position isn’t lost.
?+ When do you use requestAnimationFrame instead?
For work that draws. The browser calls you just before it paints, about 60 times a second, so you never draw more often than people can see.
