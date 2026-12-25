= A function is a recipe. You write it once, and use it with different ingredients. The names in the recipe are **parameters**; the real values you pass are **arguments**.
## Three ways to write one
```js Three ways to write one
function add(a, b) { return a + b; }           // declaration: can be called above this line
const times = function (a, b) { return a * b; };   // expression
const half = n => n / 2;                       // arrow: one expression, returned for you
console.log(add(2, 3), times(2, 3), half(9));
```
## Defaults, rest and spread
```js Defaults, rest and spread
function order(tea = 'chai', ...extras) {      // rest: collect what is left
  return `${tea} with ${extras.length} extras: ${extras.join(', ')}`;
}
console.log(order('green', 'honey', 'lemon'));
console.log(order());
const prices = [20, 35, 15];
console.log(Math.max(...prices));   // spread: hand them over one by one
```
## Functions are values
In JavaScript a function is a value, like a number. You can store it, pass it to another function, or return it. A function that takes or returns a function is a **higher-order function**, and the function you pass in is a **callback**.
```js Functions that work with functions
const twice = fn => value => fn(fn(value));
const addTip = bill => bill + 10;
console.log(twice(addTip)(100));
const multiply = a => b => a * b;              // currying: one argument at a time
const double = multiply(2);
console.log([1, 2, 3].map(double));
```
## Pure functions
A **pure function** gives the same answer for the same input and changes nothing outside itself. Pure functions are easy to test and to trust, so keep most of yours pure.
! An arrow that returns an object needs round brackets: `() => ({ ok: true })`. Without them the braces are read as a block, and you get `undefined`.
## Practice
```quiz `[1, 2, 3].map(n => { n * 2 })` gives …
* [undefined, undefined, undefined] | Right. With braces you must write return. Without braces the value is returned for you.
- [2, 4, 6] | That needs `n => n * 2`.
- a SyntaxError | The code is valid; it only gives nothing back.
```
```task discount | A default value | easy
`discount(price, percent)` takes off some percent. If no percent is given, take 10. Round to whole rupees.
hint: Write the default in the brackets: (price, percent = 10).
after: A default is used for a missing argument and for undefined, but not for 0 or null.
test: check('with percent', discount(200, 25), 150); check('without', discount(200), 180); check('0 percent is allowed', discount(200, 0), 200); check('rounded', discount(99), 89)
start:
function discount(price, percent) {
  // your code
}
sol:
function discount(price, percent = 10) {
  return Math.round(price * (100 - percent) / 100);
}
```
```task curry | curry | medium
Write `curry(fn)`. `curry(add3)`(1)(2)(3), `curry(add3)`(1, 2)(3) and `curry(add3)`(1, 2, 3) all give the same answer.
hint: fn.length tells you how many arguments fn wants. If you have enough, call it. If not, return a function that collects more.
test: const add = curry((a, b, c) => a + b + c); check('one by one', add(1)(2)(3), 6); check('two and one', add(1, 2)(3), 6); check('all at once', add(1, 2, 3), 6); const plus1 = add(1); check('parts can be used again', [plus1(1)(1), plus1(5)(5)], [3, 11]);
start:
function curry(fn) {
  // your code here
}
sol:
function curry(fn) {
  return function collect(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => collect.apply(this, [...args, ...more]);
  };
}
```
```task pipe | pipe | easy
Write `pipe(...fns)`. It returns a function that sends a value through all of them, from left to right.
hint: This is a reduce: the bag is the value so far.
test: check('left to right', pipe(n => n + 1, n => n * 10)(2), 30); check('one function', pipe(s => s.trim())(' a '), 'a'); check('no functions: gives back the value', pipe()(7), 7);
start:
function pipe(...fns) {
  // your code here
}
sol:
function pipe(...fns) {
  return value => fns.reduce((result, fn) => fn(result), value);
}
```
? What is the difference between a function declaration and a function expression?
A declaration, `function f() {}`, is ready before the code runs, so you can call it above its line. An expression, `const f = function () {}`, exists only once that line has run.
?* What is a higher-order function?
A function that takes a function, returns one, or both. `map`, `filter`, `setTimeout` and `debounce` are examples.
?* What is a pure function, and why does it matter?
Same input, same output, and no changes outside itself. It is easy to test, safe to remember with `memoize`, and safe to run twice. Real programs need some impure code; keep it at the edges.
? What is currying?
Turning `f(a, b)` into `f(a)(b)`. You can fill in some arguments now and the rest later, for example `const addTax = multiply(1.05)`.
? What is the difference between rest and spread?
They look the same, `...`, but do opposite jobs. Rest collects many values into one array, in parameters or destructuring. Spread hands out the items of a list or the fields of an object.
? What is the arguments object?
An array-like list of everything passed to a normal function. It has no array methods, and arrow functions don’t have it. Use rest parameters instead.
