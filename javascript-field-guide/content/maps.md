= A **Map** is like an object, but any value can be a key. A **Set** is a list without doubles.
## Map and Set
```js Map and Set
const stock = new Map([['chai', 12]]);
stock.set('green', 4).set('chai', 11);
console.log(stock.get('chai'), stock.size, stock.has('black'));
const seen = new Set(['a', 'b', 'a']);
console.log(seen.size, [...seen]);
console.log(new Set([1, 2, 3]).intersection(new Set([2, 3, 4])));
```
| | Object | Map |
|---|---|---|
| Keys | Text and symbols | Anything, even objects |
| Order | Number-like keys first, then as added | As added |
| Size | `Object.keys(o).length` | `map.size` |
| JSON | Works directly | Must be converted |
| Good for | A thing with known fields | A lookup table that grows and shrinks |
## WeakMap
A **WeakMap** holds its keys loosely: when nothing else uses the key object, the entry can disappear by itself. It suits extra notes about objects you don’t own, such as page elements. You can’t loop over it or ask its size.
## JSON
**JSON** is a way to write data as text, so that it can travel over a network or be saved.
```js To text and back
const data = { tea: 'chai', price: 20, note: undefined, at: new Date(0) };
const text = JSON.stringify(data);
console.log(text);
console.log(typeof JSON.parse(text).at);   // the date is only text now
try { JSON.parse('{tea: 1}'); } catch (error) { console.log(error.name); }
```
## Practice
```quiz You use an object as the key in a plain object: `prices[tea] = 20`. What is the real key?
* The text '[object Object]' | Right. All objects would share that one key. A Map keeps the object itself.
- The object tea | Only a Map or WeakMap can do that.
- The name 'tea' | JavaScript doesn’t know the name of your variable here.
```
```task repeat | The first repeat | easy
`firstRepeat(list)` gives the first value that comes a second time, or `undefined`.
hint: Walk through the list with a Set of what you have seen. Ask has before you add.
after: With includes this would be O(n²). The Set makes it O(n).
test: check('numbers', firstRepeat([3, 1, 4, 1, 3]), 1); check('no repeat', firstRepeat([1, 2]), undefined); check('text and number differ', firstRepeat([1, '1', 1]), 1)
start:
function firstRepeat(list) {
  // your code
}
sol:
function firstRepeat(list) {
  const seen = new Set();
  for (const value of list) {
    if (seen.has(value)) return value;
    seen.add(value);
  }
  return undefined;
}
```
```task letters | Count the letters | easy
Write `countLetters(text)`. It returns an object that says how often each letter appears. Ignore spaces, and treat capital and small letters as the same.
hint: Go through the text with for…of. If the letter isn’t in the object yet, start at 0.
test: check('tea', countLetters('tea'), { t: 1, e: 1, a: 1 }); check('repeats, capitals and spaces', countLetters('Aa b'), { a: 2, b: 1 }); check('empty text', countLetters(''), {});
start:
function countLetters(text) {
  // your code here
}
sol:
function countLetters(text) {
  const count = {};
  for (const letter of text.toLowerCase()) {
    if (letter === ' ') continue;
    count[letter] = (count[letter] ?? 0) + 1;
  }
  return count;
}
```
```task lru | LRU cache | hard
Write a class Cache with `constructor(limit)`, `get(key)` and `set(key, value)`. When it is full, it throws out the entry that hasn’t been used for the longest time. get counts as use. A missing key gives undefined.
hint: A Map remembers the order in which keys were added. Delete a key and set it again to move it to the end. The oldest is map.keys().next().value.
test: const c = new Cache(2); c.set('a', 1); c.set('b', 2); check('stores', [c.get('a'), c.get('b')], [1, 2]); c.get('a'); c.set('c', 3); check('throws out the one not used for longest', [c.get('a'), c.get('b'), c.get('c')], [1, undefined, 3]); const d = new Cache(2); d.set('a', 1); d.set('b', 2); d.set('a', 9); d.set('c', 3); check('set counts as use, too', [d.get('a'), d.get('b')], [9, undefined]); const f = new Cache(1); f.set('x', 0); check('0 is a real value', f.get('x'), 0);
start:
class Cache {
  constructor(limit) {
    // your code here
  }
}
sol:
class Cache {
  #map = new Map();
  constructor(limit) { this.limit = limit; }
  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value);
    return value;
  }
  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.limit) this.#map.delete(this.#map.keys().next().value);
  }
}
```
?* When do you choose a Map over an object?
When keys are not just text, when entries come and go often, when you need the size or a sure order, or when keys come from users. An object is better for a thing with known fields and for JSON.
? What are WeakMap and WeakSet?
Collections that don’t keep their keys alive. If nothing else uses a key object, the garbage collector may remove it with its entry. You can’t loop over them. Use them for private notes about objects that belong to someone else.
? What gets lost with JSON.stringify?
Undefined, functions and symbols are left out of objects and become `null` in arrays. Dates become text, `NaN` and `Infinity` become `null`, a Map becomes `{}`. BigInt and circular links throw an error.
