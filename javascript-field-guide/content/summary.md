Read this the evening before.
## Values
- Primitives: string, number, boolean, undefined, null, bigint, symbol. Everything else is an object.
- `===` compares, `==` converts first. The only good `==` is `x == null`.
- Falsy: `false 0 -0 0n '' null undefined NaN`. All else is truthy, also `[]`, `{}` and `'0'`.
- `||` replaces every falsy value, `??` only null and undefined, `?.` stops at a missing value.
- Money: whole paise, because 0.1 + 0.2 is not 0.3.
## Names and functions
| | `var` | `let`, `const` |
|---|---|---|
| Lives in | the function | the block |
| Before its line | `undefined` | error (temporal dead zone) |
| In a loop with timers | one for all rounds | a new one each round |
- **Closure:** a function with the variables around the place where it was written. It keeps the variable, not a copy.
- **Hoisting:** names are known before the code runs. Function declarations are ready; `let` and `const` are locked.
- **this:** `new` gives the new object. Then `call`, `apply`, `bind`. Then the object before the dot. Otherwise undefined. Arrows take it from outside.
- `call` runs now with single arguments, `apply` with an array, `bind` gives a new function.
## Data
- Copying an object copies the address. `{ ...a }` copies one level, `structuredClone(a)` all of them.
- These change the list: `push pop shift unshift splice sort reverse fill`. These don’t: `map filter slice concat toSorted toReversed toSpliced with`.
- `sort()` compares as text. For numbers: `sort((a, b) => a - b)`.
- Map: any key, known size, in the order you added. Set: no doubles. WeakMap: lets its keys go.
- A missing property is looked up along the prototype chain. `new` makes an object, links it, runs the constructor and returns the object.
## Waiting
| Helper | Ends when |
|---|---|
| `Promise.all` | all succeed, or the first fails |
| `Promise.allSettled` | all are finished |
| `Promise.race` | the first is finished, good or bad |
| `Promise.any` | the first succeeds |
- **Event loop:** current code, then all microtasks (promises, after `await`), then painting, then one task (timer, click).
- `await` one by one adds the times up. `Promise.all` takes as long as the slowest.
- `forEach` doesn’t wait. Use `for…of`, or `Promise.all` with `map`.
## In the browser
- An event goes down (capturing) and up again (bubbling). Delegation: one listener on the parent, `event.target.closest(…)`.
- Debounce waits for quiet. Throttle runs at most once per period.
- `fetch` doesn’t reject on 404 or 500. Check `response.ok`.
- CORS is a permission from the server. XSS: use `textContent`, never `innerHTML` with a stranger’s text.
- `defer` runs in order after the page is read. `async` runs as soon as it arrives.
## TypeScript
- Types are checked before the code runs and are gone afterwards. Check data from outside yourself.
- `any` looks away, `unknown` wants a check first, `never` can’t happen.
- `interface` for objects, `type` also for unions. Only the shape counts.
- A tag field makes a union easy to narrow: `{ ok: true, data } | { ok: false, error }`.
- Generic: a blank that remembers the type. `extends` sets a limit, `keyof` gives the field names.
- `Partial Required Readonly Pick Omit Record Exclude ReturnType Awaited`.
- `as` silences the compiler, `satisfies` lets it check. Keep `strict` on.
## Write these without looking
```js debounce and memoize
const debounce = (fn, ms) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
};
const memoize = fn => {
  const seen = new Map();
  return x => { if (!seen.has(x)) seen.set(x, fn(x)); return seen.get(x); };
};
const say = debounce(text => console.log(text), 20);
say('t'); say('tea');
const square = memoize(n => { console.log('working'); return n * n; });
console.log(square(4), square(4));
```
```ts One type guard, one generic
type Tea = { name: string };
const isTea = (x: unknown): x is Tea => typeof x === 'object' && x !== null && 'name' in x && typeof x.name === 'string';
const first = <T>(list: T[]): T | undefined => list[0];
console.log(isTea({ name: 'Chai' }), first(['a', 'b'])?.toUpperCase());
```
