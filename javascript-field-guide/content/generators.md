`for…of` works on anything that follows a small agreement: it has a `Symbol.iterator` method, which gives an object with `next()`, which returns `{ value, done }`. That is an **iterator**.
= A **generator** is the easy way to make one. It is a function with a pause button: it stops at every `yield` and continues when you ask for more.
## Pause and go on
@demo gen
## Lazy lists
```js Lazy lists
function* ids(start = 1) {
  while (true) yield start++;              // endless, but it only works when asked
}
console.log(ids().filter(n => n % 2 === 0).take(3).toArray());
const week = { from: 1, to: 3, *[Symbol.iterator]() { for (let d = this.from; d <= this.to; d++) yield d; } };
console.log([...week]);
```
Use them for very long or endless lists, and for data that comes in pages. With `async function*` and `for await…of` you can wait between the items.
## Symbol and Proxy
**Symbols** are names that can’t clash. **Proxy** puts a guard in front of an object, who sees every read and write:
```js A guard in front of an object
const guarded = new Proxy({ price: 20 }, {
  get: (target, key) => key in target ? target[key] : `no ${String(key)} here`,
  set(target, key, value) {
    if (key === 'price' && value < 0) throw new RangeError('price below zero');
    return Reflect.set(target, key, value);
  },
});
console.log(guarded.price, guarded.colour);
try { guarded.price = -5; } catch (error) { console.log(error.message); }
```
## Practice
```quiz You call a generator function. What runs?
* Nothing yet: you get an iterator | Right. The body starts at the first next().
- The body until the first yield | Only when you ask for the first value.
- The whole body | Then endless generators would be impossible.
```
```task range | A lazy range | easy
Write the generator `range(from, to, step = 1)`. It gives `from`, then `from + step`, and so on, as long as the value is not above `to`.
hint: function* and a for loop with yield inside.
after: range(1, 1e9) costs nothing until somebody asks for the values.
test: check('one by one', [...range(1, 4)], [1, 2, 3, 4]); check('with a step', [...range(0, 10, 4)], [0, 4, 8]); check('nothing', [...range(5, 1)], []); const r = range(1, 1e12); check('lazy', [r.next().value, r.next().value], [1, 2])
start:
function* range(from, to, step = 1) {
  // your code
}
sol:
function* range(from, to, step = 1) {
  for (let n = from; n <= to; n += step) yield n;
}
```
```task iterable | Make it work with for…of | medium
Write a class `Playlist` with `add(song)`. It must work with `for…of` and with spread, and give the songs in order, also when you loop twice.
hint: *[Symbol.iterator]() { yield* this.songs; }
after: yield* hands on everything from another iterable.
test: const p = new Playlist(); p.add('a'); p.add('b'); check('spread', [...p], ['a', 'b']); const got = []; for (const s of p) got.push(s); check('again', got, ['a', 'b'])
start:
class Playlist {
  songs = [];
  add(song) { this.songs.push(song); }
  // your code
}
sol:
class Playlist {
  songs = [];
  add(song) { this.songs.push(song); }
  *[Symbol.iterator]() { yield* this.songs; }
}
```
? What is a Symbol for?
A value that is always unique, used as an object key that can’t clash with other names. JavaScript itself uses some, such as `Symbol.iterator`, to let your objects work with `for…of`.
?* What are iterators and generators?
An iterator has a `next()` method that returns `{ value, done }`. A generator, `function*`, is the easy way to write one: it pauses at each `yield`. Use them for lazy or endless lists. `for…of` and spread use them behind the scenes.
? What is a Proxy used for?
It stands in front of an object and sees each read, write or delete. Uses: checking values, logging, and noticing changes; Vue’s reactivity is built on it.
