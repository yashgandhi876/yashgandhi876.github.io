= A **variable** is a label stuck on a value. `const` means the label can’t be moved. `let` means it can. `var` is the old way, and you should only need to read it, not write it.
## Scope: who can see a name
**Scope** is the area where a name can be seen. Think of rooms in a house: from inside a room you can see into the hall, but from the hall you can’t see into the room.
```js Rooms inside rooms
const hall = 'hall';
{
  const room = 'room';
  console.log(hall, room);
}
console.log(typeof room);   // room can't be seen out here
```
| | `var` | `let` | `const` |
|---|---|---|---|
| Visible in | The whole function | The nearest `{ }` | The nearest `{ }` |
| Before its line | `undefined` | Error | Error |
| Give it a new value | Yes | Yes | No |
| Declare it twice | Yes | No | No |
## Hoisting
Before running a block, the engine first looks for all the names declared in it. That is why a function can be called above the line where you wrote it. People call this **hoisting**, because the names seem to be lifted to the top. Step through it:
@demo hoist
The time between entering the block and reaching the `let` line is the **temporal dead zone**: the name is known, but you may not touch it yet.
## What const protects
```js const locks the label, not the box
const cart = ['tea'];
cart.push('milk');            // fine: same array, new content
console.log(cart);
try { cart = []; } catch (error) { console.log(error.name); }
const fixed = Object.freeze({ price: 20 });
fixed.price = 99;             // ignored without a word (in strict mode: an error)
console.log(fixed.price);
```
> Start with `const`. Change it to `let` only when you need to give the name a new value. Don’t use `var`.
## Practice
```quiz `const list = [1]; list.push(2);` What happens?
* It works: list is now [1, 2] | Right. const only stops you from pointing the name at something else.
- TypeError, because list is const | That error comes from `list = […]`, not from push.
- Nothing, the push is ignored | Only Object.freeze protects the content.
```
```task shadow | The sum that stays zero | easy
This function should add up the prices, but it stops with an error. Repair it.
hint: How many variables are called sum? The word let inside the loop makes a new one.
after: An inner variable with the same name hides the outer one. This is called shadowing.
test: check('three prices', total([20, 35, 15]), 70); check('no prices', total([]), 0)
start:
function total(prices) {
  let sum = 0;
  for (const price of prices) {
    let sum = sum + price;
  }
  return sum;
}
sol:
function total(prices) {
  let sum = 0;
  for (const price of prices) {
    sum = sum + price;
  }
  return sum;
}
```
?* What is the difference between var, let and const?
`var` belongs to the whole function, is `undefined` before its line and can be declared twice. `let` and `const` belong to the nearest block and throw if you use them too early. `const` can’t be given a new value, but the object inside it can still change.
?* What is hoisting?
Before running a block, the engine registers the names declared in it. Function declarations are ready to call. `var` is `undefined` until its line. `let`, `const` and `class` are known but can’t be used yet. No code is really moved.
?* What is the temporal dead zone?
The time between entering a block and reaching the `let` or `const` line. Using the name in that time throws a ReferenceError. It turns a silent mistake into a loud one.
? What is lexical scope?
A function sees the names around the place where it was **written**, not where it is called. The engine looks in the inner scope first, then outwards, until it reaches the global scope.
? Why should you avoid global variables?
Any script can change them, names can clash, tests affect each other, and they are never cleaned from memory. Use modules and pass values in.
