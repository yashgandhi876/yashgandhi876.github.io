= A module is a file with its own scope. It shows only what it exports.
## import and export
```page Two files
// price.js
export const TAX = 0.05;
export function withTax(net) { return net * (1 + TAX); }
export default class Till {}

// shop.js
import Till, { withTax, TAX as tax } from './price.js';
const { drawChart } = await import('./chart.js');   // load it only when it is needed
```
## Two kinds of modules
| | ES modules | CommonJS |
|---|---|---|
| Looks like | `import` / `export` | `require()` / `module.exports` |
| Used in | Browsers and modern Node | Older Node code |
| Loaded | Imports are known before the code runs | While the code runs, line by line |
| You get | A live link to the exported variable | The value of `module.exports` |
| Top-level `await` | Yes | No |
## Tree shaking
Because ES imports are known in advance, tools can leave out exports that nobody uses. That is called **tree shaking**, and it makes files smaller. A module runs only once, however many files import it.
```js A module in the old days
const cart = (() => {
  const items = [];                  // private: nobody outside sees it
  return { add: item => items.push(item), size: () => items.length };
})();
cart.add('tea');
console.log(cart.size(), cart.items);
```
Before modules, people used a function that runs at once and gives back only what may be seen. You still find this in older code.
## Practice
```quiz Two files import the same module. How often does its code run?
* Once | Right. Both get the same live values, so a module can hold shared state.
- Twice | The second import gets what is already loaded.
- Each time you use something from it | Imports are links, not calls.
```
```task store | A small module | medium
Write `makeStore(first)` in that old style. It gives back an object with `get()`, `set(value)` and `listen(fn)`. `fn` is called with the new value after every `set`. Nothing else may be visible.
hint: Keep value and a Set of listeners in the function. Return an object with three small functions.
after: This is the heart of Redux and other state libraries.
test: const s = makeStore(1), got = []; s.listen(v => got.push(v)); s.set(2); s.set(3); check('get', s.get(), 3); check('listeners', got, [2, 3]); check('nothing else is visible', Object.keys(s).sort(), ['get', 'listen', 'set'])
start:
function makeStore(first) {
  // your code
}
sol:
function makeStore(first) {
  let value = first;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      value = next;
      for (const fn of listeners) fn(value);
    },
    listen: fn => { listeners.add(fn); },
  };
}
```
?* What is the difference between ES modules and CommonJS?
ES modules use `import` and `export`, are known before the code runs, give live links and allow tree shaking. CommonJS uses `require` and `module.exports` and loads files while the code runs. New code should use ES modules.
? What is tree shaking?
A build step that leaves out exports nobody imports. It works because ES imports are fixed before the code runs. Modules that do something just by being imported can get in its way.
?+ What is a circular import?
File A imports B, and B imports A. One of them runs first and sees names of the other that aren’t ready yet, which gives a ReferenceError if it uses them at once. Move the shared part into a third file.
?+ Default export or named export?
Named exports keep the same name everywhere, so editors and searches find them, and typos are errors. A default export can get a new name in each file. Many teams use only named exports.
