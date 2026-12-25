= A kitchen with drawers. Each drawer holds things for one job, and it has a label with what you may take out. A **module** is a drawer: one file, with some things outside for others and the rest hidden.
## Two systems
Node has two ways to share code. The old one is **CommonJS** (CJS), the new one **ES modules** (ESM). You will meet both.
```node CommonJS: require and module.exports
const fs = require('node:fs');
fs.writeFileSync('price.js', `
  const tax = 0.05;                      // stays inside
  exports.withTax = p => p * (1 + tax);
  console.log('price.js is loading');
`);

const price = require('./price.js');
const again = require('./price.js');
console.log(price.withTax(100));
console.log('same object?', price === again);
```
“loading” is printed **once**. Node keeps each module in a **cache**, and the second `require` gets the same object. So a module is also a simple way to share one thing, such as a database connection, in the whole app.
```real ES modules: import and export
// file: main.mjs
import { withTax } from './price.mjs';
import shop, * as all from './price.mjs';
console.log(withTax(100));
console.log(shop, Object.keys(all));

// file: price.mjs
const tax = 0.05;
export const withTax = p => p * (1 + tax);
export default 'Tea Shop';
```
| | CommonJS | ES modules |
|---|---|---|
| Words | `require`, `module.exports` | `import`, `export` |
| File is one if | it ends in `.cjs`, or `"type": "commonjs"` | it ends in `.mjs`, or `"type": "module"` |
| Loads | while the program runs, step by step | first finds all imports, then runs |
| `await` at the top | no | yes |
| `__dirname` | yes | `import.meta.dirname` |
| File ending in the path | may be left out | needed: `./price.js` |
New projects use ES modules. Since Node 22, `require` can also load an ES module, as long as it has no `await` at the top.
## What a CommonJS file really is
Node puts your file into a function before it runs it. That is why `module`, `require` and `__dirname` are simply there, and why your variables don't leak out:
```show The hidden wrapper
(function (exports, require, module, __filename, __dirname) {
  // your file
});
```
```node exports is only a short name
console.log(exports === module.exports);

exports.tea = 120;              // fine: adds to the shared object
console.log(module.exports);

exports = { coffee: 250 };      // wrong: only the short name points elsewhere now
console.log(module.exports);
```
! Others get `module.exports`. To hand out one function or class, write `module.exports = …`, never `exports = …`.
## A circle of files
`a` loads `b`, and `b` loads `a`. Node doesn't hang. It gives `b` the **unfinished** `a`.
```real Who gets half a module?
// file: main.cjs
require('./a.cjs');

// file: a.cjs
exports.ready = false;
const b = require('./b.cjs');
console.log('a sees b.ready =', b.ready);
exports.ready = true;

// file: b.cjs
const a = require('./a.cjs');
console.log('b sees a.ready =', a.ready);
exports.ready = true;
```
The cure: move what both need into a third file.
## npm and package.json
```show package.json: the label of your project
{
  "name": "tea-shop",
  "version": "1.4.2",
  "type": "module",
  "scripts": { "start": "node server.js", "test": "node --test" },
  "dependencies": { "express": "^5.3.0" },
  "devDependencies": { "eslint": "~10.1.0" },
  "engines": { "node": ">=24" }
}
```
- `dependencies`: needed to run. `devDependencies`: only needed while you work on it.
- `package-lock.json` writes down the **exact** version of everything. Put it into Git.
- `npm install` may change the lock file. `npm ci` installs exactly what is in it, and is the right one for servers and tests.
**Semantic versioning** has three numbers: `MAJOR.MINOR.PATCH`. A new major may break your code, a minor adds something, a patch repairs something.
@demo semver
! A package runs with all rights of your app. Take few, look at who makes them, run `npm audit`, and be careful with new versions that are only hours old. In September 2025 widely used packages such as `chalk` and `debug` were published with harmful code after the maker's account was taken over.
```task d1 | `counter.js` should hand out `up` and `value`, but nobody outside may change `n` directly. Finish the text of the file. The log must be `2`, then `undefined`.
hint: exports.up = …; exports.value = () => n;
test: eq(logs, ['2', 'undefined'], 'The log'); uses(/exports/, 'Hand the functions out with exports.')
start:
const fs = require('node:fs');
fs.writeFileSync('counter.js', `
  let n = 0;
`);

const counter = require('./counter.js');
counter.up();
require('./counter.js').up();
console.log(counter.value());
console.log(counter.n);
sol:
const fs = require('node:fs');
fs.writeFileSync('counter.js', `
  let n = 0;
  exports.up = () => { n++; };
  exports.value = () => n;
`);

const counter = require('./counter.js');
counter.up();
require('./counter.js').up();
console.log(counter.value());
console.log(counter.n);
```
```task d2 | Write `fits(version, range)` for ranges with `^` and `~` and versions from 1.0.0 on. `^1.4.2` allows 1.x.x from 1.4.2 up. `~1.4.2` allows 1.4.x from 1.4.2 up.
hint: Split at the dots and make numbers. For ^ the major must be equal, for ~ also the minor. Then compare from left to right.
test: const f = value('fits'); eq([f('1.4.2', '^1.4.2'), f('1.9.0', '^1.4.2'), f('2.0.0', '^1.4.2'), f('1.4.1', '^1.4.2')], [true, true, false, false], 'With ^1.4.2: 1.4.2, 1.9.0, 2.0.0, 1.4.1')
test: const f = value('fits'); eq([f('1.4.9', '~1.4.2'), f('1.5.0', '~1.4.2'), f('1.4.1', '~1.4.2'), f('1.10.0', '^1.4.2')], [true, false, false, true], 'With ~1.4.2: 1.4.9, 1.5.0, 1.4.1. And 1.10.0 with ^1.4.2')
start:
function fits(version, range) {

}
sol:
function fits(version, range) {
  const v = version.split('.').map(Number);
  const r = range.slice(1).split('.').map(Number);
  if (v[0] !== r[0]) return false;
  if (range[0] === '~' && v[1] !== r[1]) return false;
  if (v[1] !== r[1]) return v[1] > r[1];
  return v[2] >= r[2];
}
```
```quiz Two files both do require('./db.js'). How often does the code in db.js run?
* Once | The second one gets the object from the cache.
- Twice | Only if you delete it from require.cache.
- Never, until a function is called | The file runs at the first require.
```
?* What is the difference between `require` and `import`?
`require` belongs to CommonJS, runs at the place where it stands, and gives you an object. `import` belongs to ES modules, is found before the code runs, gives live connections to the exports, and allows `await` at the top.
?* What is the difference between `module.exports` and `exports`?
`exports` is a short name for the same object at the start. What counts is `module.exports`. If you give `exports` a new value, nobody outside sees it.
?* What is `package-lock.json` for?
It holds the exact version of each package, also of those your packages need. So everybody, and the server, gets the same. `npm ci` uses only this file.
? What do `^` and `~` mean?
`^1.4.2` allows everything below 2.0.0. `~1.4.2` allows only 1.4.x. With `0.x` versions, `^` is stricter: `^0.4.2` stays below 0.5.0.
? What is the difference between dependencies and devDependencies?
The first are needed when the app runs, the second only while developing, such as a linter. On the server you leave them out with `npm ci --omit=dev`.
? What happens if two modules load each other?
The second one gets the first one half finished. With functions that run later it often works, with values at the start it doesn't. Better: take the shared part out.
? Why write `node:fs` and not only `fs`?
`node:` says clearly that you mean the built-in module, not a package with the same name. Some new ones, such as `node:test`, only work with it.
?+ What is `npx` for?
It runs the program of a package without installing it for good.
?+ Where does Node look for `require('express')`?
In the folder `node_modules` beside the file, then in the folder above, and so on up to the root.
