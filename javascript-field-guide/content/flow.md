= You choose with `if`, or with `? :` for a short choice between two values. You repeat with a loop.
## Loops
```js The loops worth knowing
const teas = ['Chai', 'Green', 'Black'];
for (const tea of teas) console.log(tea);
for (const [i, tea] of teas.entries()) {
  if (i === 1) continue;                           // skip this one
  console.log(i, tea);
}
const price = { chai: 20, green: 35 };
for (const [name, cost] of Object.entries(price)) console.log(name, cost);
```
| Loop | Gives you | Good for |
|---|---|---|
| `for (const x of list)` | The values | Arrays, strings, maps, sets |
| `for (const k in object)` | The keys, as text, including inherited ones | Rarely. Prefer `Object.keys` |
| `list.forEach(fn)` | The values | Short side effects. You can’t stop it early or `await` in it |
| `while (test)` | Nothing | When you don’t know how many rounds you need |
## Choosing
```js switch and a short choice
function size(cups) {
  switch (true) {
    case cups > 10: return 'party';
    case cups > 1:  return 'family';
    default:        return 'just me';
  }
}
console.log(size(12), size(3), size(1));
const open = true;
console.log(open ? 'Come in' : 'Closed');
```
! Without `return` or `break`, a `switch` falls through into the next case.
## Practice
```quiz You want to stop a loop as soon as you found something. Which one can’t do that?
* list.forEach(…) | Right. A return inside only ends that one call. Use for…of, find or some.
- for (const x of list) | break ends it.
- while (test) | break ends it, or the test becomes false.
```
```task fizz | FizzBuzz | easy
`fizz(n)` gives a list for the numbers 1 to n. Multiples of 3 become `'Fizz'`, multiples of 5 `'Buzz'`, and multiples of both `'FizzBuzz'`.
hint: Test for 15 first, or build the word: start with '' and add to it.
after: The order of the tests matters. The special case has to come first.
test: check('up to 5', fizz(5), [1, 2, 'Fizz', 4, 'Buzz']); check('15 is both', fizz(15)[14], 'FizzBuzz'); check('0 gives an empty list', fizz(0), [])
start:
function fizz(n) {
  // your code
}
sol:
function fizz(n) {
  const list = [];
  for (let i = 1; i <= n; i++) {
    const word = (i % 3 ? '' : 'Fizz') + (i % 5 ? '' : 'Buzz');
    list.push(word || i);
  }
  return list;
}
```
```task longest | The longest word | easy
`longest(text)` gives the longest word. If two are equally long, the first one wins. Empty text gives `''`.
hint: Remember the best word so far, and replace it only if the new one is longer.
after: “Remember the best so far” is the pattern behind many tasks.
test: check('normal', longest('a cup of tea'), 'cup'); check('longest later', longest('hot masala chai'), 'masala'); check('empty', longest(''), '')
start:
function longest(text) {
  // your code
}
sol:
function longest(text) {
  let best = '';
  for (const word of text.split(' ')) {
    if (word.length > best.length) best = word;
  }
  return best;
}
```
? What is the difference between for…in and for…of?
`for…of` gives the **values** of anything iterable, such as an array. `for…in` gives the **keys** of an object as text, including inherited ones. Don’t use `for…in` on arrays.
?* What is the difference between break, continue and return in a loop?
`break` ends the loop. `continue` ends only this round and starts the next. `return` ends the whole function, and the loop with it.
?+ When is a switch better than several ifs?
When you compare one value with many fixed ones. For a simple lookup, an object or a Map is often shorter than both. Remember that `switch` compares with `===`.
