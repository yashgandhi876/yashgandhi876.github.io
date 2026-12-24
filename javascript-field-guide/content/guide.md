@part Start
@chapter start | What JavaScript is | The language that makes pages do things
Think of a shop. **HTML** is the building: walls, doors, shelves. **CSS** is the paint. **JavaScript** is the shopkeeper: it answers when somebody rings the bell, counts the money and changes the sign on the door.
A program called an **engine** reads your code and runs it. Chrome and Node.js use an engine called V8, Firefox uses SpiderMonkey, and Safari uses JavaScriptCore.
The language is the same everywhere, but what surrounds it is not:
| Where it runs | What you get there |
|---|---|
| Browser | The page (`document`), clicks, `fetch`, `localStorage` |
| Node.js | Files, network servers, the computer itself |
Almost every code box here has a **Run** button. Press **Edit** to change the code first. Breaking it is the best way to learn, and nothing you do here can harm your computer.
```js Your first program
const shop = 'Tea House';
const cups = 3;
console.log(shop);                          // Tea House
console.log(`${cups} cups cost ₹${cups * 20}`);   // 3 cups cost ₹60
```
`console.log` prints a value so that you can see it. In a browser, press F12 and open the **Console** to see the same thing on any website.
> A comment after `//` is for people. The engine skips it. In this guide, comments show what each line prints.
@chapter values | Values and types | Seven simple kinds, and objects
Every value has a **type**. Seven types are simple values, called **primitives**. Everything else is an **object**, and that includes arrays and functions.
| Type | Example | Use it for |
|---|---|---|
| string | `'tea'` | Text |
| number | `42`, `3.5` | All ordinary numbers, with or without decimals |
| boolean | `true` | Yes or no |
| undefined | `undefined` | Nothing was set yet |
| null | `null` | Empty on purpose |
| bigint | `10n` | Whole numbers of any size |
| symbol | `Symbol('id')` | A name that can never clash with another |
| object | `{ }`, `[ ]`, `() => 1` | Everything else |
```js Ask a value for its type
console.log(typeof 'tea');        // string
console.log(typeof 42);           // number
console.log(typeof undefined);    // undefined
console.log(typeof null);         // object  (a very old bug that can never be fixed)
console.log(typeof [1, 2]);       // object
console.log(Array.isArray([1]));  // true  (the right way to spot an array)
console.log(typeof console.log);  // function
```
**Undefined or null?** Imagine a form. `undefined` is a box nobody has filled in. `null` is a box where somebody wrote “none”.
Numbers are stored in binary, and some decimals don’t fit exactly, just as 1/3 doesn’t fit in 0.333.
```js Numbers have limits
console.log(0.1 + 0.2);                     // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3);             // false
console.log((0.1 + 0.2).toFixed(2));        // 0.30  (this is text now)
console.log(Number.MAX_SAFE_INTEGER);       // 9007199254740991
console.log(1 / 0, -1 / 0);                 // Infinity -Infinity
console.log(Number('abc'), typeof NaN);     // NaN number  (NaN means "not a valid number")
```
! For money, count the smallest unit: 1999 paise, not 19.99 rupees. Whole numbers are exact.
Strings can’t be changed. Every method gives you a new string.
```js Working with text
const name = '  Masala Chai ';
console.log(name.trim().toUpperCase());         // MASALA CHAI
console.log(name.trim().slice(0, 6));           // Masala
console.log(name.includes('Chai'));             // true
console.log('a-b-c'.split('-'));                // ['a', 'b', 'c']
console.log('7'.padStart(3, '0'), 'ab'.at(-1)); // 007 b
```
@chapter equal | Comparing and converting | Why '5' + 3 is 53
JavaScript tries to be helpful. When two types don’t match, it converts one of them. This is called **coercion**, and it causes many surprises.
```js Plus joins text, the others count
console.log('5' + 3);        // 53  (one side is text, so + joins)
console.log('5' - 3);        // 2  (minus only knows numbers)
console.log('5' * '2');      // 10
console.log(true + 1);       // 2
console.log(Number(''), Number(' 12 '), Number('12px'));   // 0 12 NaN
console.log(parseInt('12px', 10));                         // 12
```
`===` asks: same type and same value? `==` converts first and asks afterwards. Play with both:
@demo equal
> Use `===` always. The one handy exception is `value == null`, which is true for `null` and `undefined` and nothing else.
In an `if`, every value counts as true or false. Only these are **falsy**: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else is **truthy**, even `[]`, `{}` and `'0'`.
```js Three ways to say “or else”
const settings = { volume: 0, title: '' };
console.log(settings.volume || 50);      // 50  (|| throws away 0, which is wrong here)
console.log(settings.volume ?? 50);      // 0  (?? only replaces null and undefined)
console.log(settings.owner?.name);       // undefined  (?. stops instead of crashing)
console.log(settings.title && 'has a title');   // (the empty text itself: && gives back the first falsy value)
```
~ `==` compares after converting types, `===` compares without converting. I use `===`, and `??` instead of `||` when 0 or empty text is a valid value.
@part Names and functions
@chapter variables | Variables and scope | let, const, var and hoisting
A **variable** is a label stuck on a value. `const` means the label can’t be moved. `let` means it can. `var` is the old way, and you should only need to read it, not write it.
**Scope** is the area where a name can be seen. Think of rooms in a house: from inside a room you can see into the hall, but from the hall you can’t see into the room.
```js Rooms inside rooms
const hall = 'hall';
{
  const room = 'room';
  console.log(hall, room);     // hall room
}
console.log(typeof room);      // undefined  (room can't be seen out here)
```
| | `var` | `let` | `const` |
|---|---|---|---|
| Visible in | The whole function | The nearest `{ }` | The nearest `{ }` |
| Before its line | `undefined` | Error | Error |
| Give it a new value | Yes | Yes | No |
| Declare it twice | Yes | No | No |
Before running a block, the engine first looks for all the names declared in it. That is why a function can be called above the line where you wrote it. People call this **hoisting**, because the names seem to be lifted to the top. Step through it:
@demo hoist
The time between entering the block and reaching the `let` line is the **temporal dead zone**: the name is known, but you may not touch it yet.
```js const locks the label, not the box
const cart = ['tea'];
cart.push('milk');            // fine: same array, new content
console.log(cart);            // ['tea', 'milk']
try { cart = []; } catch (error) { console.log(error.name); }   // TypeError
const fixed = Object.freeze({ price: 20 });
fixed.price = 99;             // ignored without a word (in strict mode: an error)
console.log(fixed.price);     // 20
```
> Start with `const`. Change it to `let` only when you need to give the name a new value. Don’t use `var`.
@chapter flow | Choices and loops | if, switch, for
You choose with `if`, or with `? :` for a short choice between two values. You repeat with a loop.
```js The loops worth knowing
const teas = ['Chai', 'Green', 'Black'];
for (const tea of teas) console.log(tea);          // Chai | Green | Black
for (const [i, tea] of teas.entries()) {
  if (i === 1) continue;                           // skip this one
  console.log(i, tea);                             // 0 Chai | 2 Black
}
const price = { chai: 20, green: 35 };
for (const [name, cost] of Object.entries(price)) console.log(name, cost);   // chai 20 | green 35
```
| Loop | Gives you | Good for |
|---|---|---|
| `for (const x of list)` | The values | Arrays, strings, maps, sets |
| `for (const k in object)` | The keys, as text, including inherited ones | Rarely. Prefer `Object.keys` |
| `list.forEach(fn)` | The values | Short side effects. You can’t stop it early or `await` in it |
| `while (test)` | Nothing | When you don’t know how many rounds you need |
```js switch and a short choice
function size(cups) {
  switch (true) {
    case cups > 10: return 'party';
    case cups > 1:  return 'family';
    default:        return 'just me';
  }
}
console.log(size(12), size(3), size(1));     // party family just me
const open = true;
console.log(open ? 'Come in' : 'Closed');    // Come in
```
! Without `return` or `break`, a `switch` falls through into the next case.
@chapter functions | Functions | A recipe you can use again
A function is a recipe. You write it once, and use it with different ingredients. The names in the recipe are **parameters**; the real values you pass are **arguments**.
```js Three ways to write one
function add(a, b) { return a + b; }           // declaration: can be called above this line
const times = function (a, b) { return a * b; };   // expression
const half = n => n / 2;                       // arrow: one expression, returned for you
console.log(add(2, 3), times(2, 3), half(9));  // 5 6 4.5
```
```js Defaults, rest and spread
function order(tea = 'chai', ...extras) {      // rest: collect what is left
  return `${tea} with ${extras.length} extras: ${extras.join(', ')}`;
}
console.log(order('green', 'honey', 'lemon')); // green with 2 extras: honey, lemon
console.log(order());                          // chai with 0 extras:
const prices = [20, 35, 15];
console.log(Math.max(...prices));              // 35  (spread: hand them over one by one)
```
In JavaScript a function is a value, like a number. You can store it, pass it to another function, or return it. A function that takes or returns a function is a **higher-order function**, and the function you pass in is a **callback**.
```js Functions that work with functions
const twice = fn => value => fn(fn(value));
const addTip = bill => bill + 10;
console.log(twice(addTip)(100));               // 120
const multiply = a => b => a * b;              // currying: one argument at a time
const double = multiply(2);
console.log([1, 2, 3].map(double));            // [2, 4, 6]
```
A **pure function** gives the same answer for the same input and changes nothing outside itself. Pure functions are easy to test and to trust, so keep most of yours pure.
! An arrow that returns an object needs round brackets: `() => ({ ok: true })`. Without them the braces are read as a block, and you get `undefined`.
@chapter stack | How code runs | The call stack
The engine has one worker and one pile of plates. Each time you call a function, a plate goes on the pile. When the function returns, its plate comes off, and the worker continues with the plate below. That pile is the **call stack**.
@demo stack
Each plate holds the function’s own variables and its `this`. The proper name for a plate is **execution context**.
If a function calls itself and never stops, the pile gets too high:
```js Too many plates
function forever() { return forever(); }
try { forever(); } catch (error) { console.log(error.name); }   // RangeError
function countDown(n) {
  if (n === 0) return 'done';                  // recursion needs a way out
  return countDown(n - 1);
}
console.log(countDown(3));                     // done
```
> When you read an error, the lines below the message are the call stack at that moment. The top line is where it broke. Find the first line that is your own code.
@chapter closures | Closures | A function with a backpack
When a function is created, it packs a backpack with links to the variables around it. It carries that backpack wherever it goes, even after the outer function has finished. The function together with its backpack is a **closure**.
```js A private counter
function makeCounter() {
  let count = 0;                        // nobody outside can touch this
  return {
    add: () => ++count,
    read: () => count,
  };
}
const visits = makeCounter();
const orders = makeCounter();           // a second, separate backpack
visits.add();
visits.add();
orders.add();
console.log(visits.read(), orders.read());   // 2 1
```
The backpack holds the **variable itself**, not a photo of its value. That explains the most famous interview question of all. Step through both versions:
@demo closure
Closures are everywhere: event handlers, `debounce`, private data, functions that remember earlier results, and React hooks.
```js once: run a function a single time
function once(fn) {
  let done = false, result;
  return (...args) => {
    if (!done) { done = true; result = fn(...args); }
    return result;
  };
}
const pay = once(amount => { console.log('charging', amount); return 'paid'; });   // charging 60
console.log(pay(60), pay(60));   // paid paid
```
! While a closure is alive, everything in its backpack stays in memory. A forgotten event listener that holds a large array is a classic memory leak.
~ A closure is a function plus the variables around it at the place where it was created. I use it to keep state private, for example the timer inside a debounce function.
@chapter this | The word this | It depends on who is calling
`this` is like the word “me”. When I say “me”, it means me. When you say it, it means you. The word is the same, but it depends on **who is speaking**. In JavaScript, it depends on **how the function is called**, not on where it was written.
@demo this
Check these four in order. The first one that fits wins:
1. Called with `new`? Then `this` is the brand-new object.
2. Called with `call`, `apply` or `bind`? Then it is the object you passed in.
3. Called as `object.method()`? Then it is the object before the dot.
4. A plain call, `method()`? Then it is `undefined` in strict mode, and the global object otherwise.
**Arrow functions skip all four.** They have no `this` of their own and use the one from the code around them. That makes them right for callbacks and wrong for object methods.
```js The lost this, and two repairs
const cafe = {
  shop: 'Tea House',
  greet() { return `Welcome to ${this?.shop}`; },
  later() { return [1].map(() => this.shop); },   // the arrow uses the this of later()
};
const loose = cafe.greet;                   // only the function, without its object
console.log(cafe.greet());                  // Welcome to Tea House
console.log(loose());                       // Welcome to undefined
console.log(loose.call(cafe));              // Welcome to Tea House
console.log(cafe.greet.bind(cafe)());       // Welcome to Tea House
console.log(cafe.later());                  // ['Tea House']
```
| | Runs now? | How you pass arguments |
|---|---|---|
| `fn.call(me, 1, 2)` | Yes | One by one |
| `fn.apply(me, [1, 2])` | Yes | In an array |
| `fn.bind(me, 1)` | No, it returns a new function | One by one, now or later |
@part Data
@chapter objects | Objects and copies | Two names, one box
A primitive is like a number written on paper: copy it, and you have two separate papers. An object is like a house. A variable holds only its **address**. Copy the variable, and you have two notes with the same address, not two houses.
```js Same address, same house
const a = { city: 'Pune' };
const b = a;
b.city = 'Goa';
console.log(a.city);                        // Goa  (one house, two notes)
console.log({ x: 1 } === { x: 1 });         // false  (two houses that look alike)
function move(person) { person.city = 'Delhi'; person = { city: 'Nowhere' }; }
move(a);
console.log(a.city);                        // Delhi  (the function got a copy of the address)
```
A **shallow copy** makes a new outer object, but objects inside it are still shared. A **deep copy** copies everything.
@demo copy
| Way to copy | Depth | Mind this |
|---|---|---|
| `{ ...user }`, `[...list]` | Shallow | Inner objects are shared |
| `structuredClone(user)` | Deep | Handles dates, maps and loops. Fails on functions, and loses the class |
| `JSON.parse(JSON.stringify(user))` | Deep | Dates become text; `undefined` and functions disappear |
```js Taking objects apart and putting them together
const user = { name: 'Asha', address: { city: 'Pune' }, role: 'admin' };
const { name, address: { city }, phone = 'none', ...rest } = user;   // destructuring
console.log(name, city, phone, rest);       // Asha Pune none { role: 'admin' }
const key = 'role';
console.log(user[key], Object.keys(user));  // admin ['name', 'address', 'role']
console.log({ ...user, role: 'guest' }.role);   // guest  (the later one wins)
console.log('role' in user, Object.hasOwn(user, 'toString'));   // true false
delete user.role;
console.log(user.role);                     // undefined
```
```js Getters, setters and hidden settings
const bill = {
  net: 100,
  get total() { return this.net * 1.05; },          // read it like a property
  set total(value) { this.net = value / 1.05; },
};
bill.total = 210;
console.log(bill.net, bill.total);                  // 200 210
Object.defineProperty(bill, 'id', { value: 7, enumerable: false, writable: false });
console.log(bill.id, Object.keys(bill));            // 7 ['net', 'total']
```
@chapter arrays | Arrays | A list and its tools
An array is a row of numbered boxes, starting at 0. Learn which tools **change** the row and which give you a **new** one. That difference causes many bugs.
@demo arrays
| Changes the original | Gives you something new |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `concat`, `[...list, x]`, `slice` |
| `sort`, `reverse` | `toSorted`, `toReversed` |
| `splice`, `fill`, `list[i] = x` | `toSpliced`, `with(i, x)`, `map`, `filter` |
```js A real chain, step by step
const orders = [
  { id: 1, city: 'Pune', total: 250 },
  { id: 2, city: 'Delhi', total: 900 },
  { id: 3, city: 'Pune', total: 150 },
];
const pune = orders.filter(o => o.city === 'Pune').map(o => o.total);
console.log(pune);                                     // [250, 150]
console.log(pune.reduce((sum, n) => sum + n, 0));      // 400
console.log(orders.find(o => o.total > 500).id);       // 2
console.log(orders.some(o => o.total > 800), orders.every(o => o.total > 200));   // true false
const byCity = Object.groupBy(orders, o => o.city);
console.log(Object.keys(byCity), byCity.Pune.length);  // ['Pune', 'Delhi'] 2
```
**reduce** sounds hard but isn’t. It walks along the list with a bag. At each item, your function decides what the bag looks like next. The last bag is the answer.
```js sort compares as text by default
console.log([10, 9, 1].sort());                        // [1, 10, 9]
console.log([10, 9, 1].sort((a, b) => a - b));         // [1, 9, 10]  (negative: a first)
console.log(['é', 'z', 'a'].sort((a, b) => a.localeCompare(b)));   // ['a', 'é', 'z']
console.log([1, [2, [3]]].flat(Infinity), [...new Set([1, 1, 2])]);   // [1, 2, 3] [1, 2]
```
! `map` always gives back a list of the same length. If you don’t use its result, use `for…of` or `forEach`.
@chapter maps | Map, Set and JSON | Other boxes for data
A **Map** is like an object, but any value can be a key. A **Set** is a list without doubles.
```js Map and Set
const stock = new Map([['chai', 12]]);
stock.set('green', 4).set('chai', 11);
console.log(stock.get('chai'), stock.size, stock.has('black'));   // 11 2 false
const seen = new Set(['a', 'b', 'a']);
console.log(seen.size, [...seen]);                      // 2 ['a', 'b']
console.log(new Set([1, 2, 3]).intersection(new Set([2, 3, 4])));   // Set(2) {2, 3}
```
| | Object | Map |
|---|---|---|
| Keys | Text and symbols | Anything, even objects |
| Order | Number-like keys first, then as added | As added |
| Size | `Object.keys(o).length` | `map.size` |
| JSON | Works directly | Must be converted |
| Good for | A thing with known fields | A lookup table that grows and shrinks |
A **WeakMap** holds its keys loosely: when nothing else uses the key object, the entry can disappear by itself. It suits extra notes about objects you don’t own, such as page elements. You can’t loop over it or ask its size.
**JSON** is a way to write data as text, so that it can travel over a network or be saved.
```js To text and back
const data = { tea: 'chai', price: 20, note: undefined, at: new Date(0) };
const text = JSON.stringify(data);
console.log(text);                       // {"tea":"chai","price":20,"at":"1970-01-01T00:00:00.000Z"}
console.log(typeof JSON.parse(text).at); // string  (the date is only text now)
try { JSON.parse('{tea: 1}'); } catch (error) { console.log(error.name); }   // SyntaxError
```
@chapter classes | Prototypes and classes | Ask the parent
Imagine a child who is asked for a recipe. If they don’t know it, they ask a parent. If the parent doesn’t know, they ask a grandparent. If nobody knows, the answer is `undefined`.
Objects work like that. Each object has a link to another object, its **prototype**. When a property is missing, the engine follows the link. All the links together are the **prototype chain**.
@demo proto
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
console.log(cup.label(), cup.profit, Drink.count);           // Assam: ₹40 (black) 25 1
console.log(cup instanceof Drink, Object.hasOwn(cup, 'label'));   // true false
console.log(typeof Tea);                                     // function
```
**What does `new` do?** Four small steps: make an empty object, link it to `Tea.prototype`, run the constructor with `this` set to that object, and return the object.
```js The old way does the same
function Cup(size) { this.size = size; }
Cup.prototype.fill = function () { return `filled ${this.size} ml`; };
const mug = new Cup(300);
console.log(mug.fill());                                     // filled 300 ml
console.log(Object.getPrototypeOf(mug) === Cup.prototype);   // true
const child = Object.create({ hello: 'from the parent' });   // choose the parent yourself
console.log(child.hello);                                    // from the parent
```
> `Cup.prototype` is the parent that new cups will get. `Object.getPrototypeOf(mug)` is the parent this mug has. Many people mix these up.
Long family trees are hard to change. If a thing **has** something, put it in a field. Use `extends` only when a thing truly **is** a kind of the other.
@part Waiting
@chapter promises | Promises | A buzzer from the food court
You order at the food court and get a buzzer. You don’t stand still; you find a table and chat. Later the buzzer tells you: your food is ready, or the kitchen ran out.
A **promise** is that buzzer. It is **pending**, and then either **fulfilled** with a value or **rejected** with a reason. After that it never changes again.
Before promises, people put callbacks inside callbacks inside callbacks. That was hard to read, and each level had to handle its own errors.
```js Make one, use one
const wait = (ms, value) => new Promise(resolve => setTimeout(resolve, ms, value));
wait(50, 'chai')
  .then(tea => tea.toUpperCase())        // the returned value goes to the next then
  .then(tea => { throw new Error(`no more ${tea}`); })
  .catch(error => { console.log(error.message); return 'water'; })
  .then(drink => console.log('drinking', drink))
  .finally(() => console.log('washing up'));
// Prints: no more CHAI | drinking water | washing up
```
An error slides down the chain until it meets a `catch`. After the `catch`, the chain is healthy again.
Often you wait for several things at once. Choose how:
@demo promises
| Helper | Finishes when | If something fails |
|---|---|---|
| `Promise.all` | All are fulfilled | Rejects at the first failure |
| `Promise.allSettled` | All are finished | Never rejects; tells you about each one |
| `Promise.race` | The first one finishes, well or badly | Rejects if that first one failed |
| `Promise.any` | The first one is fulfilled | Rejects only if all of them fail |
! None of these stop the other work. `Promise.all` stops **waiting**, but the other requests still run. To really cancel, use an `AbortController`.
@chapter async | async and await | Waiting that reads like a list
`async` and `await` are a nicer way to use promises. `await` means “pause **this function** until the buzzer goes”. The rest of the program carries on.
```js Errors work the normal way
const wait = (ms, value) => new Promise(resolve => setTimeout(resolve, ms, value));
async function brew(kind) {
  await wait(20);
  if (kind === 'coffee') throw new Error('We only sell tea');
  return `${kind} is ready`;             // an async function always returns a promise
}
async function serve(kind) {
  try {
    console.log(await brew(kind));
  } catch (error) {
    console.log('Sorry:', error.message);
  } finally {
    console.log('next!');
  }
}
await serve('chai');
await serve('coffee');
// Prints: chai is ready | next! | Sorry: We only sell tea | next!
```
**One after the other, or together?** If the second task doesn’t need the first one’s answer, start them together. Move the sliders:
@demo serial
```js The slow loop and the fast one
const wait = (ms, value) => new Promise(resolve => setTimeout(resolve, ms, value));
const load = id => wait(60, `item ${id}`);
let start = Date.now();
for (const id of [1, 2, 3]) await load(id);                // one after the other
console.log('slow took over 150 ms:', Date.now() - start > 150);
start = Date.now();
const items = await Promise.all([1, 2, 3].map(load));      // all together
console.log('fast took under 150 ms:', Date.now() - start < 150);
console.log(items);
// Prints: slow took over 150 ms: true | fast took under 150 ms: true | ['item 1', 'item 2', 'item 3']
```
! `forEach(async …)` does not wait for anything. Use `for…of` with `await`, or `Promise.all` with `map`.
! `return brew()` inside `try` won’t be caught there. Write `return await brew()` if this function should handle the error.
@chapter loop | The event loop | One worker, two queues
Now the big one. JavaScript has **one worker**, but the page still feels alive while it waits. How?
Slow work, such as timers and downloads, is done by the browser, not by your worker. When it is ready, a small job is put in a **queue**. The worker always follows the same rule:
1. Finish the current code until the call stack is empty.
2. Do **all** the **microtasks**: promise callbacks, the code after an `await`, `queueMicrotask`.
3. The browser may now paint the screen.
4. Do **one task**: a timer, a click, a message. Then go back to 2.
Think of a doctor. The patient in the room comes first. Then all the quick questions from people already seen (microtasks). Only then the next patient from the waiting room (a task).
@demo loop
```js Say the order before you press Run
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C')).then(() => console.log('D'));
(async () => {
  console.log('E');            // runs at once: async code is normal code until the first await
  await null;
  console.log('F');
})();
console.log('G');
// Prints: A | E | G | C | F | D | B
```
> `setTimeout(fn, 0)` doesn’t mean “now”. It means “as soon as the current code and every microtask are finished”.
A long loop blocks everything: no clicks, no timers, no painting. Split the work into parts, or give it to a **Web Worker**, which is a second worker with its own memory. This page’s Run button uses one, so your endless loop can’t freeze the page.
Node.js has the same idea with a few more queues. `process.nextTick` callbacks usually run before promise callbacks, and `setImmediate` runs right after the phase that handles files and network. The [Full-Stack Field Guide](https://yashgandhi.app/full-stack-field-guide/#node) has a lab for that.
~ JavaScript runs one thing at a time. When the stack is empty, it runs all the microtasks, such as promise callbacks, then one task, such as a timer, and repeats. So a resolved promise always runs before a zero timeout.
@part In the browser
@chapter dom | The page and its events | Bubbles in a glass
The browser turns HTML into a tree of objects called the **DOM**. JavaScript can read and change that tree, and listen for events.
```page Find, change, create
const list = document.querySelector('#menu');
const item = document.createElement('li');
item.textContent = 'Lemon tea';        // safe: always plain text
item.classList.add('new');
item.dataset.id = '7';                 // becomes data-id="7"
list.append(item);
document.querySelectorAll('.old').forEach(node => node.remove());
```
When you click a button, the event travels **down** from the page to the button (**capturing**), and then back **up** (**bubbling**), like a bubble rising in a glass. Every element on the way can hear it.
@demo bubble
**Delegation** uses this: put one listener on the parent instead of one on every child. It also works for children you add later.
```page One listener for the whole list
list.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');   // what was really clicked
  if (!button) return;
  removeFromCart(button.dataset.id);
});
form.addEventListener('submit', event => {
  event.preventDefault();              // don't reload the page
  save(new FormData(form));
});
```
| | What it does |
|---|---|
| `event.target` | The element that was really clicked |
| `event.currentTarget` | The element whose listener is running now |
| `event.preventDefault()` | Stops the browser’s own action, such as following a link |
| `event.stopPropagation()` | Stops the event from travelling further |
**How should you load a script?** A plain `<script>` stops the page from being read while it loads and runs. `async` downloads beside the page and runs as soon as it arrives, in any order. `defer` downloads beside the page and runs in order after the page has been read. `type="module"` acts like `defer`. Use `defer` or `module` by default.
@chapter calm | Debounce and throttle | Calming a nervous button
Some events fire dozens of times a second: typing, scrolling, resizing. You don’t want a search request for every letter.
**Debounce** is a lift door. Each new person makes it wait again, and it closes when nobody has come for a while. **Throttle** is a bus: it leaves every ten minutes, however many people are waiting.
@demo calm
```js Debounce in six lines
function debounce(fn, ms) {
  let timer;                                   // lives in the closure
  return function (...args) {
    clearTimeout(timer);                       // somebody came: wait again
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
const search = debounce(text => console.log('searching for', text), 50);
search('c'); search('ch'); search('chai');
// Prints: searching for chai
```
| | Runs | Use it for |
|---|---|---|
| Debounce | Once, after things go quiet | Search box, autosave, window resize |
| Throttle | At most once per period | Scroll position, dragging, games |
@chapter fetch | Fetching and storing data | Talking to a server
```page A careful request
async function getOrders(signal) {
  const response = await fetch('/api/orders', { signal });
  if (!response.ok) throw new Error(`Server said ${response.status}`);   // fetch won't do this for you
  return response.json();
}
const stop = new AbortController();
button.onclick = () => stop.abort();           // the user changed their mind
try {
  show(await getOrders(AbortSignal.any([stop.signal, AbortSignal.timeout(5000)])));
} catch (error) {
  if (error.name !== 'AbortError') showError(error);
}
```
! `fetch` only rejects when the network fails. A 404 or a 500 still counts as a success, so check `response.ok` yourself.
| | Size | Lives until | Sent to the server? |
|---|---|---|---|
| Cookie | About 4 KB | The date you set | Yes, with matching requests |
| `localStorage` | About 5 MB | Somebody clears it | No |
| `sessionStorage` | About 5 MB | The tab closes | No |
| IndexedDB | Large | Somebody clears it | No |
Web storage keeps only text, so use `JSON.stringify` and `JSON.parse`. Any script on the page can read it, so never put secrets there. The [JWT Field Guide](https://yashgandhi.app/jwt-field-guide/#store) explains where login tokens should live.
**Same-origin policy:** by default a page may only read answers from its own address (same protocol, host and port). **CORS** is how another server says “this page may read my answers”. The server sets it, not your code.
**XSS** is when an attacker’s text runs as code in your page. The usual cause is this:
```page Never put a stranger’s text into innerHTML
box.innerHTML = comment;       // dangerous: <img src=x onerror="steal()"> would run
box.textContent = comment;     // safe: shown as plain letters
```
@part Growing up
@chapter errors | Errors and debugging | Falling well
Errors are normal. What matters is that they are loud, clear and caught in the right place.
```js Throw, catch and add a cause
class StockError extends Error {
  constructor(item, options) { super(`Out of ${item}`, options); this.name = 'StockError'; this.item = item; }
}
function take(item) { throw new StockError(item, { cause: 'delivery is late' }); }
try {
  take('milk');
} catch (error) {
  if (!(error instanceof StockError)) throw error;   // not mine: let it go on
  console.log(error.name, error.message, error.cause);   // StockError Out of milk delivery is late
}
```
| Error | Usually means |
|---|---|
| `TypeError: Cannot read properties of undefined` | Something before the dot is `undefined`. Look at the step before. |
| `ReferenceError: x is not defined` | A typing mistake, or the name is in another scope |
| `SyntaxError` | The code can’t be read: a missing bracket or comma |
| `RangeError: Maximum call stack size exceeded` | A function calls itself without end |
**How to debug, calmly:** make it happen again. Read the whole message. Find the first line of your own code in the stack. Put a **breakpoint** there (click the line number in the Sources tab, or write `debugger;`). Look at the values, and compare them with what you expected. Change one thing at a time.
- `console.table(list)` shows a list as a table.
- `console.time('x')` and `console.timeEnd('x')` measure how long something takes.
- The Network tab shows what was really sent and received.
**Strict mode** turns silent mistakes into errors, such as writing to a name that was never declared. Write `'use strict'` at the top of a file. Modules and classes are always strict.
@chapter modules | Modules | One file, one job
A module is a file with its own scope. It shows only what it exports.
```page Two files
// price.js
export const TAX = 0.05;
export function withTax(net) { return net * (1 + TAX); }
export default class Till {}

// shop.js
import Till, { withTax, TAX as tax } from './price.js';
const { drawChart } = await import('./chart.js');   // load it only when it is needed
```
| | ES modules | CommonJS |
|---|---|---|
| Looks like | `import` / `export` | `require()` / `module.exports` |
| Used in | Browsers and modern Node | Older Node code |
| Loaded | Imports are known before the code runs | While the code runs, line by line |
| You get | A live link to the exported variable | The value of `module.exports` |
| Top-level `await` | Yes | No |
Because ES imports are known in advance, tools can leave out exports that nobody uses. That is called **tree shaking**, and it makes files smaller. A module runs only once, however many files import it.
@chapter generators | Iterators and generators | One at a time, please
`for…of` works on anything that follows a small agreement: it has a `Symbol.iterator` method, which gives an object with `next()`, which returns `{ value, done }`. That is an **iterator**.
A **generator** is the easy way to make one. It is a function with a pause button: it stops at every `yield` and continues when you ask for more.
@demo gen
```js Lazy lists
function* ids(start = 1) {
  while (true) yield start++;              // endless, but it only works when asked
}
console.log(ids().filter(n => n % 2 === 0).take(3).toArray());   // [2, 4, 6]
const week = { from: 1, to: 3, *[Symbol.iterator]() { for (let d = this.from; d <= this.to; d++) yield d; } };
console.log([...week]);                    // [1, 2, 3]
```
Use them for very long or endless lists, and for data that comes in pages. With `async function*` and `for await…of` you can wait between the items.
**Symbols** are names that can’t clash. **Proxy** puts a guard in front of an object, who sees every read and write:
```js A guard in front of an object
const guarded = new Proxy({ price: 20 }, {
  get: (target, key) => key in target ? target[key] : `no ${String(key)} here`,
  set(target, key, value) {
    if (key === 'price' && value < 0) throw new RangeError('price below zero');
    return Reflect.set(target, key, value);
  },
});
console.log(guarded.price, guarded.colour);                              // 20 no colour here
try { guarded.price = -5; } catch (error) { console.log(error.message); }   // price below zero
```
@chapter memory | Memory and speed | Cleaning up after yourself
You never free memory by hand. The **garbage collector** starts from the things your program can still reach, such as global names and running functions, and follows every link. What it can’t reach is thrown away.
So a **memory leak** is something you no longer need but can still reach. The usual suspects:
- Timers from `setInterval` that nobody stops.
- Event listeners on `window` or `document` that stay after their part of the page is gone.
- A cache that only grows. Give it a limit, or use a `WeakMap`.
- Removed page elements that an array or a closure still holds.
```js Remembering answers: memoize
function memoize(fn) {
  const answers = new Map();
  return key => {
    if (!answers.has(key)) answers.set(key, fn(key));
    return answers.get(key);
  };
}
const square = memoize(n => { console.log('working…'); return n * n; });
console.log(square(9));
console.log(square(9));
// Prints: working… | 81 | 81
```
**Speed, in the right order:** measure first, with the Performance tab. Then do less work: fewer requests, smaller files, load parts when they are needed. Then avoid blocking the worker for more than about 50 ms at a time. Clever tricks inside a loop come last.
| Big O | In plain words | Example |
|---|---|---|
| O(1) | The same time, however long the list | `map.get(key)` |
| O(n) | Twice the list, twice the time | `list.includes(x)`, one loop |
| O(n log n) | A bit more than that | `sort` |
| O(n²) | Twice the list, four times the time | A loop in a loop. Try a `Map` or a `Set` |
@chapter modern | Newer JavaScript | What to use today
The language gets an update every June, named after the year. These are the ones worth using. Your browser may need to be up to date for some of them.
```js Already everywhere, or nearly
const scores = [30, 10, 20];
console.log(scores.toSorted((a, b) => a - b), scores);     // [10, 20, 30] [30, 10, 20]
console.log(scores.at(-1), scores.with(0, 99));            // 20 [99, 10, 20]
console.log(scores.findLast(n => n > 15));                 // 20
const { promise, resolve } = Promise.withResolvers();
resolve('ready');
console.log(await promise);                                // ready
let title = null;
title ??= 'Untitled';                                      // set it only if it is null or undefined
console.log(title, 1_000_000);                             // Untitled 1000000
```
| Year | New | What it gives you |
|---|---|---|
| ES2023 | `toSorted`, `toReversed`, `with`, `findLast` | Changes to a list without touching the original |
| ES2024 | `Object.groupBy`, `Promise.withResolvers` | Grouping in one line; a promise with its buttons outside |
| ES2025 | Set methods, iterator helpers, `Promise.try`, `RegExp.escape` | `union`, `intersection`; `filter` and `take` on lazy lists |
| ES2026 | `Map.getOrInsert`, `Array.fromAsync`, `Error.isError`, `Math.sumPrecise`, `Iterator.concat` | “Get it, or put this in”; exact adding of decimals |
| Accepted for ES2027 | `Temporal`, `using` | Dates that make sense; cleaning up by itself |
**Temporal** replaces the old `Date`, which counts months from 0 and can be changed by accident. `Temporal.PlainDate.from('2026-12-25').add({ days: 7 })` says what it means. Check that your browsers support it before you rely on it.
**What about TypeScript?** It is JavaScript with labels for types, checked before the code runs. The labels are removed, and what runs is JavaScript. Learn JavaScript first; the [Full-Stack Field Guide](https://yashgandhi.app/full-stack-field-guide/#ts) covers TypeScript next.
@part Practise
@chapter predict | What does it print? | The interviewer’s favourite game
Short puzzles, like the ones on real screening tests. Say your answer **and the reason** before you tap. The reason is what gets you the job.
@demo predict
@chapter code | Write it yourself | The classic coding tasks
Interviewers often ask you to rebuild a tool you use every day. Write each one here and run the tests. Your code is saved in this browser.
@demo code
> While you code, talk. Say what you understood, name one strange case (empty list, no arguments, an error), write the simple version, then improve it.
