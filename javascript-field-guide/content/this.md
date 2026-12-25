= `this` is like the word “me”. When I say “me”, it means me. When you say it, it means you. The word is the same, but it depends on **who is speaking**. In JavaScript, it depends on **how the function is called**, not on where it was written.
## Who is calling?
@demo this
Check these four in order. The first one that fits wins:
1. Called with `new`? Then `this` is the brand-new object.
2. Called with `call`, `apply` or `bind`? Then it is the object you passed in.
3. Called as `object.method()`? Then it is the object before the dot.
4. A plain call, `method()`? Then it is `undefined` in strict mode, and the global object otherwise.
## Arrow functions
**Arrow functions skip all four.** They have no `this` of their own and use the one from the code around them. That makes them right for callbacks and wrong for object methods.
```js The lost this, and two repairs
const cafe = {
  shop: 'Tea House',
  greet() { return `Welcome to ${this?.shop}`; },
  later() { return [1].map(() => this.shop); },   // the arrow uses the this of later()
};
const loose = cafe.greet;                   // only the function, without its object
console.log(cafe.greet());
console.log(loose());
console.log(loose.call(cafe));
console.log(cafe.greet.bind(cafe)());
console.log(cafe.later());
```
## call, apply and bind
| | Runs now? | How you pass arguments |
|---|---|---|
| `fn.call(me, 1, 2)` | Yes | One by one |
| `fn.apply(me, [1, 2])` | Yes | In an array |
| `fn.bind(me, 1)` | No, it returns a new function | One by one, now or later |
## Practice
```quiz `button.onclick = cart.save;` Inside save, this is …
* the button | Right. The browser calls it as button.onclick(). Write `() => cart.save()` instead.
- cart | Only if it is called as cart.save().
- undefined | It is called on an object: the button.
```
```task lost | Repair the lost this | easy
`addAll` stops with a TypeError. Change as little as possible.
hint: A normal function inside forEach is a plain call, so its this is undefined. Which kind of function has no this of its own?
after: Other ways: for…of, or list.forEach(this.add, this).
test: const c = new Cart(); c.add('tea'); c.addAll(['milk', 'sugar']); check('all items', c.items, ['tea', 'milk', 'sugar'])
start:
class Cart {
  items = [];
  add(item) { this.items.push(item); }
  addAll(list) {
    list.forEach(function (item) { this.add(item); });
  }
}
sol:
class Cart {
  items = [];
  add(item) { this.items.push(item); }
  addAll(list) {
    list.forEach(item => this.add(item));
  }
}
```
```task bind | Your own bind | medium
Write `bind(fn, me, ...first)` without using the built-in bind. It returns a function that always has this = me and puts the first arguments in front.
hint: Return a function that uses apply (or call).
test: function hi(a, b) { return [this.name, a, b].join(' '); } const me = { name: 'Asha' }; check('sets this', bind(hi, me)(1, 2), 'Asha 1 2'); check('puts arguments in front', bind(hi, me, 'x')('y'), 'Asha x y'); check('can’t be changed by call', bind(hi, me).call({ name: 'Ben' }, 1, 2), 'Asha 1 2');
start:
function bind(fn, me, ...first) {
  // your code here
}
sol:
function bind(fn, me, ...first) {
  return (...rest) => fn.apply(me, [...first, ...rest]);
}
```
?* How is the value of this decided?
By how the function is called. With `new`: the new object. With `call`, `apply` or `bind`: the object you pass. As `obj.fn()`: `obj`. A plain call: `undefined` in strict mode, otherwise the global object. Arrow functions have no `this` of their own and take it from the code around them.
?* How are arrow functions different from normal ones?
No own `this`, `arguments` or `prototype`, and you can’t call them with `new`. They are good for callbacks. Don’t use them as object methods or for `addEventListener` handlers that need `this`.
?* What do call, apply and bind do?
All set `this`. `call` runs the function now with arguments one by one. `apply` runs it now with an array of arguments. `bind` doesn’t run it; it returns a new function whose `this` is fixed.
