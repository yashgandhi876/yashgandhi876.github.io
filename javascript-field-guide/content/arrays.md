= An array is a row of numbered boxes, starting at 0. Learn which tools **change** the row and which give you a **new** one. That difference causes many bugs.
## Change it, or make a new one
@demo arrays
| Changes the original | Gives you something new |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `concat`, `[...list, x]`, `slice` |
| `sort`, `reverse` | `toSorted`, `toReversed` |
| `splice`, `fill`, `list[i] = x` | `toSpliced`, `with(i, x)`, `map`, `filter` |
## filter, map, reduce
```js A real chain, step by step
const orders = [
  { id: 1, city: 'Pune', total: 250 },
  { id: 2, city: 'Delhi', total: 900 },
  { id: 3, city: 'Pune', total: 150 },
];
const pune = orders.filter(o => o.city === 'Pune').map(o => o.total);
console.log(pune);
console.log(pune.reduce((sum, n) => sum + n, 0));
console.log(orders.find(o => o.total > 500).id);
console.log(orders.some(o => o.total > 800), orders.every(o => o.total > 200));
const byCity = Object.groupBy(orders, o => o.city);
console.log(Object.keys(byCity), byCity.Pune.length);
```
**reduce** sounds hard but isn’t. It walks along the list with a bag. At each item, your function decides what the bag looks like next. The last bag is the answer.
## Sorting and flattening
```js sort compares as text by default
console.log([10, 9, 1].sort());
console.log([10, 9, 1].sort((a, b) => a - b));   // negative: a first
console.log(['é', 'z', 'a'].sort((a, b) => a.localeCompare(b)));
console.log([1, [2, [3]]].flat(Infinity), [...new Set([1, 1, 2])]);
```
! `map` always gives back a list of the same length. If you don’t use its result, use `for…of` or `forEach`.
## Practice
```quiz Which one changes the list itself?
* list.sort() | Right. toSorted() gives a new list.
- list.map(fn) | map always gives a new list.
- list.slice(0, 2) | slice copies. splice is the one that cuts.
- list.filter(fn) | filter gives a new list.
```
```task totals | Totals per city | medium
`totals(orders)` adds up the totals for each city and gives an object, such as `{ Pune: 400, Delhi: 900 }`.
hint: Use reduce with {} as the first bag. bag[city] = (bag[city] ?? 0) + total.
after: This is one of the most common tasks in frontend interviews. A plain for…of loop is just as good.
test: check('two cities', totals([{ city: 'Pune', total: 250 }, { city: 'Delhi', total: 900 }, { city: 'Pune', total: 150 }]), { Pune: 400, Delhi: 900 }); check('no orders', totals([]), {})
start:
function totals(orders) {
  // your code
}
sol:
function totals(orders) {
  return orders.reduce((bag, { city, total }) => {
    bag[city] = (bag[city] ?? 0) + total;
    return bag;
  }, {});
}
```
```task chunk | Cut into pieces: chunk | easy
Write `chunk(list, size)`. It cuts a list into smaller lists of that size. The last one may be shorter. Don’t change the original.
hint: Use a loop that jumps by size, and slice.
test: check('five by two', chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]); const l = [1, 2]; check('bigger than the list', chunk(l, 9), [[1, 2]]); check('the original is unchanged', l, [1, 2]); check('empty list', chunk([], 3), []);
start:
function chunk(list, size) {
  // your code here
}
sol:
function chunk(list, size) {
  const pieces = [];
  for (let i = 0; i < list.length; i += size) pieces.push(list.slice(i, i + size));
  return pieces;
}
```
```task map | Your own map | easy
Write `map(list, fn)` without using the built-in map. fn gets the value, the index and the whole list.
hint: Make an empty list, loop, and push fn(list[i], i, list).
test: check('doubles', map([1, 2, 3], n => n * 2), [2, 4, 6]); check('passes the index', map(['a', 'b'], (x, i) => x + i), ['a0', 'b1']); check('passes the list', map([5, 6], (x, i, all) => all.length), [2, 2]); check('empty list', map([], x => x), []);
start:
function map(list, fn) {
  // your code here
}
sol:
function map(list, fn) {
  const result = [];
  for (let i = 0; i < list.length; i++) result.push(fn(list[i], i, list));
  return result;
}
```
```task reduce | Your own reduce | medium
Write `reduce(list, fn, first)`. If no first value is passed, start with the first item. An empty list without a first value throws a TypeError.
hint: Somebody may pass undefined on purpose. Use rest parameters, (list, fn, ...rest), and look at rest.length.
test: check('sum', reduce([1, 2, 3], (a, b) => a + b, 10), 16); check('without a first value', reduce([1, 2, 3], (a, b) => a + b), 6); check('empty list with a first value', reduce([], (a, b) => a + b, 7), 7); const seen = []; reduce([4, 5], (a, b, i) => { seen.push(i); return a; }); check('starts at index 1 without a first value', seen, [1]); let name; try { reduce([], () => 1); } catch (e) { name = e.name; } check('empty list without a first value throws', name, 'TypeError'); check('undefined counts as a first value', reduce([1], a => a === undefined, undefined), true);
start:
function reduce(list, fn, ...rest) {
  // your code here
}
sol:
function reduce(list, fn, ...rest) {
  let i = 0, bag;
  if (rest.length) bag = rest[0];
  else if (list.length) bag = list[i++];
  else throw new TypeError('Reduce of empty array with no initial value');
  for (; i < list.length; i++) bag = fn(bag, list[i], i, list);
  return bag;
}
```
?* What is the difference between map, filter, reduce and forEach?
`map` changes each item and returns a list of the same length. `filter` keeps some items. `reduce` boils the list down to one result. `forEach` returns nothing and is only for side effects.
? What is the difference between slice and splice?
`slice(start, end)` returns a copy of a part and leaves the original alone. `splice(start, count, ...items)` cuts items out of the original, can put others in, and returns what was removed. `toSpliced` does the same on a copy.
? Why does [10, 9, 1].sort() give [1, 10, 9]?
Without a function, `sort` compares items as text, and `'10'` comes before `'9'`. Use `sort((a, b) => a - b)` for numbers. It also changes the original; `toSorted` doesn’t.
? How do you remove duplicates from an array?
`[...new Set(list)]` for simple values. For objects, use a Map with the id as key: `[...new Map(list.map(x => [x.id, x])).values()]`. That keeps the last one for each id.
