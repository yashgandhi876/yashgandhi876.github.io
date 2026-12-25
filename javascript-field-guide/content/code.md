Interviewers often ask you to rebuild a tool you use every day. Write each one here and run the tests. Your code is saved in this browser.
= Building a small copy of a tool shows that you know how it works, not only how to call it.
You have already met `map`, `reduce`, `debounce`, `curry`, `bind`, a deep copy, `Promise.all` and an event emitter in their chapters. Here are the others that come up again and again. For lists, trees and graphs, see [Coding Problems](../coding-field-guide/).
## Tools to build
> While you code, talk. Say what you understood, name one strange case (empty list, no arguments, an error), write the simple version, then improve it.

```task get | Read a deep value | medium
`get(object, path, other)` reads a value such as `get(user, 'address.city')`. If something on the way is missing, give back `other`.
hint: path.split('.') and walk down with a loop. Stop when the current value is null or undefined.
after: Today you write user?.address?.city. The task is still asked, because the path may come as text.
test: const u = { address: { city: 'Pune', zip: null }, n: 0 }; check('deep', get(u, 'address.city'), 'Pune'); check('missing', get(u, 'work.city', 'none'), 'none'); check('0 is a value', get(u, 'n', 5), 0); check('one more after null', get(u, 'address.zip.first', '-'), '-')
start:
function get(object, path, other) {
  // your code
}
sol:
function get(object, path, other) {
  let value = object;
  for (const key of path.split('.')) {
    if (value === null || value === undefined) return other;
    value = value[key];
  }
  return value === undefined ? other : value;
}
```
```task flatobject | Flatten an object | medium
`flat({ a: 1, b: { c: 2 } })` gives `{ 'a': 1, 'b.c': 2 }`. Lists stay as they are.
hint: A helper that knows the path so far. If the value is a plain object, go into it; otherwise write it down.
after: Recursion with “the path so far” as an extra argument comes back in many tree tasks.
test: check('nested', flat({ a: 1, b: { c: 2, d: { e: 3 } } }), { a: 1, 'b.c': 2, 'b.d.e': 3 }); check('lists stay', flat({ x: { y: [1, 2] } }), { 'x.y': [1, 2] }); check('null', flat({ x: null }), { x: null })
start:
function flat(object) {
  // your code
}
sol:
function flat(object, path = '', result = {}) {
  for (const [key, value] of Object.entries(object)) {
    const name = path ? `${path}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) flat(value, name, result);
    else result[name] = value;
  }
  return result;
}
```
```task mynew | Your own new | medium
Write `create(Type, ...args)` that does what `new Type(...args)` does, for an old-style constructor function. Don’t use `new`.
hint: Object.create(Type.prototype), then Type.apply(object, args). If the constructor returned an object of its own, give that back.
after: Four steps: make, link, run, return.
test: function Cup(size) { this.size = size; } Cup.prototype.fill = function () { return 'filled ' + this.size; }; const c = create(Cup, 300); check('fields', c.size, 300); check('methods', c.fill(), 'filled 300'); check('instanceof', c instanceof Cup, true); function Odd() { return { own: true }; } check('own object wins', create(Odd), { own: true })
start:
function create(Type, ...args) {
  // your code
}
sol:
function create(Type, ...args) {
  const object = Object.create(Type.prototype);
  const result = Type.apply(object, args);
  return result !== null && typeof result === 'object' ? result : object;
}
```
```task promisify | From callback to promise | medium
Old functions take a callback as the last argument: `(error, result) => …`. `promisify(fn)` gives a function that returns a promise instead.
hint: Return (...args) => new Promise((resolve, reject) => fn(...args, (error, result) => …)).
after: Node.js has this as util.promisify.
test: const add = (a, b, done) => setTimeout(() => a < 0 ? done(new Error('below zero')) : done(null, a + b), 5); const p = promisify(add); check('result', await p(1, 2), 3); let why; try { await p(-1, 2); } catch (e) { why = e.message; } check('error', why, 'below zero')
start:
function promisify(fn) {
  // your code
}
sol:
function promisify(fn) {
  return (...args) => new Promise((resolve, reject) => {
    fn(...args, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}
```
```task template | A small template | medium
`fill(text, data)` replaces `{{name}}` with the value from `data`. Spaces inside the braces are allowed. Names that don’t exist become empty.
hint: text.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, name) => …)
after: replace with a function gives you each match and each group in round brackets.
test: check('one', fill('Hi {{name}}!', { name: 'Asha' }), 'Hi Asha!'); check('spaces and two', fill('{{ a }}+{{b}}', { a: 1, b: 0 }), '1+0'); check('missing', fill('[{{x}}]', {}), '[]')
start:
function fill(text, data) {
  // your code
}
sol:
function fill(text, data) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, name) => String(data[name] ?? ''));
}
```
```task differ | What is different? | medium
`changes(before, after)` gives a list of the names of all fields that were added, removed or changed, in alphabetical order. Compare the values with `Object.is`.
hint: Collect the keys of both objects in a Set. Keep a key if it is missing in one of them or the values differ.
after: React does something similar with props to decide whether to draw again.
test: check('all kinds', changes({ a: 1, b: 2, c: 3 }, { b: 2, c: 4, d: 5 }), ['a', 'c', 'd']); check('the same', changes({ x: NaN }, { x: NaN }), []); check('undefined is not missing', changes({}, { y: undefined }), ['y'])
start:
function changes(before, after) {
  // your code
}
sol:
function changes(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter(key => !Object.hasOwn(before, key) || !Object.hasOwn(after, key) || !Object.is(before[key], after[key])).sort();
}
```
```task settled | Your own allSettled | hard
Write `settled(list)` without `Promise.allSettled`. For each promise give `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }`, in order.
hint: Turn each promise into one that never fails, with then(value => …, reason => …). Then use Promise.all.
after: Changing the problem into one that you have already solved is a good move in an interview.
test: check('both kinds', await settled([wait(10, 'a'), Promise.reject('no'), 3]), [{ status: 'fulfilled', value: 'a' }, { status: 'rejected', reason: 'no' }, { status: 'fulfilled', value: 3 }]); check('empty', await settled([]), [])
start:
function settled(list) {
  // your code
}
sol:
function settled(list) {
  return Promise.all(list.map(item => Promise.resolve(item).then(
    value => ({ status: 'fulfilled', value }),
    reason => ({ status: 'rejected', reason }),
  )));
}
```
```task json | Your own JSON.stringify | hard
Write `toJson(value)` for text without special characters, numbers, booleans, null, lists and plain objects. Leave out fields that are `undefined`. In a list, `undefined` becomes `null`.
hint: One rule per kind of value, and recursion for lists and objects. Text and keys get double quotes.
after: Say what you leave out: dates, toJSON, escaping of quotes, circles.
test: const v = { a: 1, b: 'tea', c: [true, null, undefined], d: undefined, e: { f: [] } }; check('all kinds', toJson(v), JSON.stringify(v)); check('text', toJson('x'), '"x"'); check('a list', toJson([1, [2]]), '[1,[2]]')
start:
function toJson(value) {
  // your code
}
sol:
function toJson(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) return `[${value.map(toJson).join(',')}]`;
  const fields = Object.entries(value).filter(([, v]) => v !== undefined);
  return `{${fields.map(([k, v]) => `"${k}":${toJson(v)}`).join(',')}}`;
}
```
? Tell me about a hard bug you fixed.
Use four steps: what users saw, how you made it happen again, how you found the cause, and what you changed so that it can’t return. For example: “The search showed old results. I slowed the network in DevTools, saw two answers arrive in the wrong order, and aborted the older request. Then I added a test.” Use your own true story.
? How do you keep JavaScript code easy to change?
Small modules with one job, pure functions where possible, clear names, few shared variables, tests for the important rules, and types with TypeScript or JSDoc. Explain with one example from your own project.
? You don’t know the answer. What do you say?
Say what you do know, then how you would find out: “I haven’t used WeakRef. I know a WeakMap doesn’t keep its keys alive, so I expect something similar. I would check MDN and try it in the console.” Honest and curious beats a guess that sounds sure.
