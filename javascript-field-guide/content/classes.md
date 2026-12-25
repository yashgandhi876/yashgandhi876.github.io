= Imagine a child who is asked for a recipe. If they don’t know it, they ask a parent. If the parent doesn’t know, they ask a grandparent. If nobody knows, the answer is `undefined`.
## The prototype chain
Objects work like that. Each object has a link to another object, its **prototype**. When a property is missing, the engine follows the link. All the links together are the **prototype chain**.
@demo proto
## Classes
A `class` is a tidy way to build that chain. Methods live once on the prototype and are shared by all the objects.
```js A class with everything
class Drink {
  static count = 0;                          // belongs to the class itself
  #cost;                                     // private: only code in this class can see it
  constructor(name, price, cost) {
    this.name = name;
    this.price = price;
    this.#cost = cost;
    Drink.count++;
  }
  get profit() { return this.price - this.#cost; }
  label() { return `${this.name}: ₹${this.price}`; }
}
class Tea extends Drink {
  constructor(name, price, cost, leaf) { super(name, price, cost); this.leaf = leaf; }   // super first
  label() { return `${super.label()} (${this.leaf})`; }
}
const cup = new Tea('Assam', 40, 15, 'black');
console.log(cup.label(), cup.profit, Drink.count);
console.log(cup instanceof Drink, Object.hasOwn(cup, 'label'));
console.log(typeof Tea);
```
## What new does
**What does `new` do?** Four small steps: make an empty object, link it to `Tea.prototype`, run the constructor with `this` set to that object, and return the object.
```js The old way does the same
function Cup(size) { this.size = size; }
Cup.prototype.fill = function () { return `filled ${this.size} ml`; };
const mug = new Cup(300);
console.log(mug.fill());
console.log(Object.getPrototypeOf(mug) === Cup.prototype);
const child = Object.create({ hello: 'from the parent' });   // choose the parent yourself
console.log(child.hello);
```
> `Cup.prototype` is the parent that new cups will get. `Object.getPrototypeOf(mug)` is the parent this mug has. Many people mix these up.
## Has or is?
Long family trees are hard to change. If a thing **has** something, put it in a field. Use `extends` only when a thing truly **is** a kind of the other.
## Practice
```quiz You make 1,000 Tea objects. How often does the method label exist in memory?
* Once, on Tea.prototype | Right. Each object only has a link to it.
- 1,000 times | That happens with arrow functions as fields: `label = () => …`.
- Never, it is copied when called | It exists once and is found through the chain.
```
```task wallet | A wallet that can’t be cheated | medium
Write `Wallet`. `add(amount)` ignores amounts that aren’t positive. `pay(amount)` gives `true` and takes the money, or `false` if there isn’t enough. `balance` can be read but not set from outside.
hint: Keep the money in a private field #money and add a getter: get balance() { return this.#money; }.
after: Nobody can write wallet.#money outside the class: that is a SyntaxError.
test: const w = new Wallet(); w.add(100); w.add(-50); check('adds', w.balance, 100); check('pays', [w.pay(30), w.balance], [true, 70]); check('not enough', [w.pay(71), w.balance], [false, 70]); try { w.balance = 1000; } catch {} check('can’t be set', w.balance, 70)
start:
class Wallet {
  // your code
}
sol:
class Wallet {
  #money = 0;
  get balance() { return this.#money; }
  add(amount) {
    if (amount > 0) this.#money += amount;
  }
  pay(amount) {
    if (amount > this.#money) return false;
    this.#money -= amount;
    return true;
  }
}
```
```task emitter | Event emitter | hard
Write a class Emitter with `on(name, fn)`, `off(name, fn)`, `once(name, fn)` and `emit(name, ...args)`. on returns a function that removes the listener again.
hint: Keep a Map from each name to a list of functions. In emit, loop over a copy, because a listener may remove itself.
test: const e = new Emitter(), got = []; const a = x => got.push('a' + x), b = x => got.push('b' + x); const stop = e.on('hi', a); e.on('hi', b); e.emit('hi', 1); check('calls all listeners in order', got, ['a1', 'b1']); e.off('hi', a); e.emit('hi', 2); check('off removes one', got.slice(2), ['b2']); const c = []; e.once('x', v => c.push(v)); e.on('x', v => c.push('on' + v)); e.emit('x', 1); e.emit('x', 2); check('once runs one time and skips nobody', c, [1, 'on1', 'on2']); const d = []; e.on('y', () => d.push(1))(); e.emit('y'); check('on returns a stop function', d, []); e.emit('nobody'); check('no listeners is fine', true, true);
start:
class Emitter {
  // your code here
}
sol:
class Emitter {
  #listeners = new Map();
  on(name, fn) {
    if (!this.#listeners.has(name)) this.#listeners.set(name, []);
    this.#listeners.get(name).push(fn);
    return () => this.off(name, fn);
  }
  off(name, fn) {
    const list = this.#listeners.get(name) ?? [];
    this.#listeners.set(name, list.filter(f => f !== fn));
  }
  once(name, fn) {
    const stop = this.on(name, (...args) => { stop(); fn(...args); });
    return stop;
  }
  emit(name, ...args) {
    for (const fn of [...(this.#listeners.get(name) ?? [])]) fn(...args);
  }
}
```
?* How does prototypal inheritance work?
Every object has a link to another object, its prototype. When a property is missing, the engine looks there, and then at the prototype of the prototype, until it reaches `null`. Shared methods live once on the prototype.
?* What is the difference between prototype and __proto__?
`prototype` is a property of a constructor function: the parent its future objects will get. `__proto__` is an old way to reach the parent an object has now. Use `Object.getPrototypeOf(obj)` instead.
?* What does the new keyword do?
Creates an empty object, links it to the function’s `prototype`, runs the function with `this` set to it, and returns it. If the function returns an object of its own, you get that one instead.
? Are classes just syntactic sugar?
Mostly. They use the same prototypes. But classes also add things of their own: private `#fields`, they must be called with `new`, their code is always strict, and they can’t be used before their line.
? How do you make private data?
With `#name` fields in a class, which nothing outside can read, or with a closure. A leading underscore, `_name`, is only a polite request.
? What are static members for?
They belong to the class, not to each object. Use them for helpers such as `Date.now()`, for factory methods, or for constants.
? How does instanceof work?
It checks whether the constructor’s `prototype` is somewhere in the object’s prototype chain. It can fail for objects from another frame, because that frame has its own `Array` and `Object`.
? Composition or inheritance?
Prefer composition: build a thing from small parts it **has**. Inheritance ties classes closely together, so a change in the parent can break every child. Use it when a thing truly **is** a kind of the other, such as a custom Error.
? Why is it bad to extend built-in prototypes?
Your `Array.prototype.last` could clash with another library or with a future version of the language, and it can appear in `for…in` loops. Write a small function instead. A polyfill for a missing standard feature is the usual exception.
