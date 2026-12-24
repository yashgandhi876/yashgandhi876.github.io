/* Programs for the step-by-step demos, output puzzles and coding tasks. test/run.mjs runs all of them. */
(root => {
const J = String.raw;

/* ---------- step-by-step programs ----------
   Each step names the line about to be explained and changes some panels; a panel keeps its content until a later step changes it. `out` is added to the output. */
const PROGRAMS = {
hoist: [
 { name: 'function and var', code: J`console.log(tea);
greet();
var tea = 'chai';
function greet() { console.log('hello'); }
console.log(tea);`, steps: [
  { l: 0, mem: { tea: 'undefined', greet: 'the whole function' }, note: 'Before line 1 runs, the engine has already found two names. greet is ready. tea exists, but is still undefined.' },
  { l: 1, out: 'undefined', note: 'No crash, but no chai either. That is what hoisting a var looks like.' },
  { l: 2, out: 'hello', note: 'The function is written below this line, yet it works, because it was ready from the start.' },
  { l: 3, mem: { tea: "'chai'", greet: 'the whole function' }, note: 'Only now does tea get its value.' },
  { l: 4, note: 'Nothing to do here. The function was stored before line 1.' },
  { l: 5, out: 'chai', note: 'Now tea is chai.' } ] },
 { name: 'let', code: J`console.log('start');
console.log(tea);
let tea = 'chai';`, steps: [
  { l: 0, mem: { tea: '🔒 locked' }, note: 'The engine knows the name tea, but it is locked until line 3. This is the temporal dead zone.' },
  { l: 1, out: 'start', note: 'Line 1 doesn’t touch tea, so all is well.' },
  { l: 2, out: "ReferenceError: Cannot access 'tea' before initialization", note: 'Reading a locked name throws. The program stops here, and line 3 never runs. Good: the mistake is loud.' } ] },
 { name: 'function in a variable', code: J`try {
  greet();
} catch (error) {
  console.log(error.message);
}
var greet = () => console.log('hello');
greet();`, steps: [
  { l: 0, mem: { greet: 'undefined' }, note: 'greet is a var that will hold a function later. For now it is undefined.' },
  { l: 2, note: 'Calling undefined as a function throws a TypeError.' },
  { l: 4, out: 'greet is not a function', note: 'Only function declarations are ready early. An arrow function stored in a variable follows the rules of that variable.' },
  { l: 6, mem: { greet: 'the arrow function' }, note: 'Now the variable holds the function.' },
  { l: 7, out: 'hello', note: 'And now the call works.' } ] },
],
stack: [
 { name: 'a bill', code: J`function price(cups) {
  return cups * 20;
}
function bill(cups) {
  const sum = price(cups);
  return sum + 5;
}
console.log(bill(3));`, steps: [
  { l: 8, stack: ['main program'], note: 'The program itself is the bottom plate. To print, it first needs the answer of bill(3).' },
  { l: 4, stack: ['main program', 'bill(cups = 3)'], note: 'A new plate for bill, with its own variable cups.' },
  { l: 5, stack: ['main program', 'bill(cups = 3)', 'price(cups = 3)'], note: 'bill needs price, so another plate goes on top. bill is paused and waits.' },
  { l: 2, note: 'price works out 60 and returns it. Its plate is about to come off.' },
  { l: 5, stack: ['main program', 'bill(cups = 3, sum = 60)'], note: 'Back in bill, exactly where it paused. sum is now 60.' },
  { l: 6, note: 'bill returns 65.' },
  { l: 8, stack: ['main program'], out: '65', note: 'The main program prints 65. The last plate in was the first plate out.' },
  { l: 0, stack: [], note: 'The stack is empty. Now the engine is free for something that was waiting. That is the event loop, later in this guide.' } ] },
 { name: 'recursion', code: J`function sumTo(n) {
  if (n === 1) return 1;
  return n + sumTo(n - 1);
}
console.log(sumTo(3));`, steps: [
  { l: 5, stack: ['main program'], note: 'We want 3 + 2 + 1.' },
  { l: 3, stack: ['main program', 'sumTo(3)'], note: 'sumTo(3) can’t finish yet. It needs sumTo(2).' },
  { l: 3, stack: ['main program', 'sumTo(3)', 'sumTo(2)'], note: 'sumTo(2) needs sumTo(1). Each call has its own n.' },
  { l: 2, stack: ['main program', 'sumTo(3)', 'sumTo(2)', 'sumTo(1)'], note: 'Here is the way out: n is 1, so it simply returns 1. Without this line the pile would grow until it breaks.' },
  { l: 3, stack: ['main program', 'sumTo(3)', 'sumTo(2)'], note: 'sumTo(2) gets 1 and returns 2 + 1 = 3.' },
  { l: 3, stack: ['main program', 'sumTo(3)'], note: 'sumTo(3) gets 3 and returns 3 + 3 = 6.' },
  { l: 5, stack: ['main program'], out: '6', note: 'All the waiting calls have finished, from top to bottom.' } ] },
],
closure: [
 { name: 'with var', code: J`for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`, steps: [
  { l: 1, mem: { 'i (one for all rounds)': '0' }, task: [], note: 'var makes a single i for the whole loop.' },
  { l: 2, task: ['timer 1 → looks at the shared i'], note: 'The arrow function is not run now. It goes into the queue with a link to i, not with the number 0.' },
  { l: 2, mem: { 'i (one for all rounds)': '1' }, task: ['timer 1 → looks at the shared i', 'timer 2 → looks at the shared i'], note: 'Second round. The same i is now 1.' },
  { l: 2, mem: { 'i (one for all rounds)': '2' }, task: ['timer 1 → looks at the shared i', 'timer 2 → looks at the shared i', 'timer 3 → looks at the shared i'], note: 'Third round. All three backpacks hold a link to the same i.' },
  { l: 1, mem: { 'i (one for all rounds)': '3' }, note: 'i becomes 3, the test i < 3 fails, and the loop ends. Only now can the timers run.' },
  { l: 2, task: ['timer 2 → looks at the shared i', 'timer 3 → looks at the shared i'], out: '3', note: 'The first timer opens its backpack and finds i. It is 3 by now.' },
  { l: 2, task: ['timer 3 → looks at the shared i'], out: '3', note: 'The same i, so the same 3.' },
  { l: 2, task: [], out: '3', note: 'And again. 3 3 3.' } ] },
 { name: 'with let', code: J`for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`, steps: [
  { l: 1, mem: { 'i of round 1': '0' }, task: [], note: 'let makes a new i for every round.' },
  { l: 2, task: ['timer 1 → looks at i of round 1'], note: 'This backpack holds a link to the i of round 1.' },
  { l: 2, mem: { 'i of round 1': '0', 'i of round 2': '1' }, task: ['timer 1 → looks at i of round 1', 'timer 2 → looks at i of round 2'], note: 'A second i. The first one is still 0.' },
  { l: 2, mem: { 'i of round 1': '0', 'i of round 2': '1', 'i of round 3': '2' }, task: ['timer 1 → looks at i of round 1', 'timer 2 → looks at i of round 2', 'timer 3 → looks at i of round 3'], note: 'Three rounds, three different variables.' },
  { l: 2, task: ['timer 2 → looks at i of round 2', 'timer 3 → looks at i of round 3'], out: '0', note: 'The first timer finds its own i: 0.' },
  { l: 2, task: ['timer 3 → looks at i of round 3'], out: '1', note: 'The second finds 1.' },
  { l: 2, task: [], out: '2', note: 'The third finds 2. One small word changed everything.' } ] },
],
loop: [
 { name: 'timer and promise', code: J`console.log('start');
setTimeout(() => console.log('timer'), 0);
Promise.resolve()
  .then(() => console.log('promise'));
console.log('end');`, steps: [
  { l: 0, stack: ['main program'], micro: [], task: [], note: 'The main program starts. Both queues are empty.' },
  { l: 1, out: 'start', note: 'Normal code runs at once.' },
  { l: 2, task: ['print timer'], note: 'The browser watches the timer. It is due after 0 ms, so its callback joins the task queue and waits.' },
  { l: 4, micro: ['print promise'], note: 'The promise is already fulfilled, so its callback goes to the microtask queue.' },
  { l: 5, out: 'end', note: 'Still the main program. Nothing from the queues may run before it is finished.' },
  { l: 0, stack: [], note: 'The stack is empty. The rule: first all the microtasks.' },
  { l: 4, stack: ['promise callback'], micro: [], out: 'promise', note: 'The microtask runs.' },
  { l: 2, stack: ['timer callback'], task: [], out: 'timer', note: 'No microtasks are left, so one task may run: the timer.' },
  { l: 0, stack: [], note: 'Everything is empty. The worker waits for the next click or timer.' } ] },
 { name: 'async and await', code: J`async function brew() {
  console.log('boil');
  await null;
  console.log('pour');
}
setTimeout(() => console.log('timer'), 0);
brew();
console.log('wait');`, steps: [
  { l: 0, stack: ['main program'], micro: [], task: [], note: 'The function is only stored. Nothing is printed yet.' },
  { l: 6, task: ['print timer'], note: 'The timer callback joins the task queue.' },
  { l: 2, stack: ['main program', 'brew()'], out: 'boil', note: 'brew runs like any normal function, until its first await.' },
  { l: 3, stack: ['main program'], micro: ['continue brew()'], note: 'await pauses brew. The rest of brew goes to the microtask queue, and the main program goes on.' },
  { l: 8, out: 'wait', note: 'This comes before pour. Many people get this wrong.' },
  { l: 4, stack: ['brew(), continued'], micro: [], out: 'pour', note: 'The main program is done, so the microtask runs: brew continues after its await.' },
  { l: 6, stack: ['timer callback'], task: [], out: 'timer', note: 'Last of all, the timer.' },
  { l: 0, stack: [], note: 'Done. Before the first await: at once. After it: in a microtask.' } ] },
 { name: 'a promise in a timer', code: J`setTimeout(() => {
  console.log('timer 1');
  Promise.resolve().then(() => console.log('promise'));
}, 0);
setTimeout(() => console.log('timer 2'), 0);
console.log('first');`, steps: [
  { l: 0, stack: ['main program'], micro: [], task: [], note: 'Two timers, and a promise hidden inside the first one.' },
  { l: 1, task: ['timer 1'], note: 'The first timer joins the task queue. Its code hasn’t run, so there is no promise yet.' },
  { l: 5, task: ['timer 1', 'timer 2'], note: 'The second timer queues behind it.' },
  { l: 6, out: 'first', note: 'The main program finishes.' },
  { l: 2, stack: ['timer 1 callback'], task: ['timer 2'], out: 'timer 1', note: 'No microtasks, so one task runs.' },
  { l: 3, micro: ['print promise'], note: 'Now the promise callback is created. It goes to the microtask queue.' },
  { l: 3, stack: ['promise callback'], micro: [], out: 'promise', note: 'After every single task, all microtasks run first. So the promise goes ahead of timer 2.' },
  { l: 5, stack: ['timer 2 callback'], task: [], out: 'timer 2', note: 'Then the next task.' },
  { l: 0, stack: [], note: 'One task, all microtasks, one task, all microtasks. That is the whole loop.' } ] },
],
};

/* ---------- output puzzles: the first option is the right one ---------- */
const PUZZLES = [
 { code: J`console.log(1 + '2' + 3);
console.log(1 + 2 + '3');`, options: ['123 | 33', '6 | 6', '123 | 123', '33 | 33'], why: 'The sums run from left to right. As soon as one side is text, + joins. In the second line, 1 + 2 is 3 before any text appears.' },
 { code: J`console.log([] + []);
console.log([] == false);
console.log(!![]);`, options: [' | true | true', '[] | false | true', ' | false | false', '0 | true | false'], why: 'An empty array becomes empty text, so the first line is blank. For ==, both sides become 0. But an array on its own is an object, so it is truthy.' },
 { code: J`console.log(3 > 2 > 1);`, options: ['false', 'true', 'TypeError', 'undefined'], why: '3 > 2 is true. Then true > 1 becomes 1 > 1, which is false. Write a > b && b > c.' },
 { code: J`let a = { n: 1 };
let b = a;
a = { n: 2 };
console.log(a.n, b.n);`, options: ['2 1', '2 2', '1 1', '1 2'], why: 'The third line gives a a new address. b still has the old one. Compare with a.n = 2, which would change the shared object.' },
 { code: J`const list = [1, 2, 3];
list[5] = 6;
console.log(list.length);
console.log(list[4]);`, options: ['6 | undefined', '4 | undefined', '6 | null', '5 | 6'], why: 'length is the highest index plus one. The boxes in between are empty and read as undefined.' },
 { code: J`function test() {
  return
  { ok: true };
}
console.log(test());`, options: ['undefined', '{ ok: true }', 'true', 'SyntaxError'], why: 'JavaScript puts a semicolon after a return that stands alone on its line. Start the object on the same line as return.' },
 { code: J`let x = 1;
{
  console.log(typeof y);
  let x = 2;
}
console.log(x);`, options: ['undefined | 1', 'undefined | 2', 'ReferenceError | 1', 'number | 2'], why: 'y was never declared, and typeof is safe for such names. The inner x lives only in its block, so the outer x is still 1.' },
 { code: J`var a = 1;
function show() {
  console.log(a);
  var a = 2;
}
show();`, options: ['undefined', '1', '2', 'ReferenceError'], why: 'The function has its own var a. It is hoisted to the top of the function as undefined and hides the outer a.' },
 { code: J`const fns = [];
for (let i = 0; i < 3; i++) fns.push(() => i * 10);
console.log(fns.map(f => f()));`, options: ['[0, 10, 20]', '[30, 30, 30]', '[20, 20, 20]', '[10, 20, 30]'], why: 'let makes a new i in each round, and each function keeps its own. With var it would be [30, 30, 30].' },
 { code: J`let n = 1;
const read = () => n;
n = 5;
console.log(read());`, options: ['5', '1', 'undefined', 'ReferenceError'], why: 'A closure keeps the variable, not a copy of its value at that time.' },
 { code: J`const user = {
  name: 'Asha',
  hi: () => typeof this,
  hey() { return typeof this.name; },
};
console.log(user.hi() === user.hey());`, options: ['false', 'true', 'TypeError', 'undefined'], why: 'hey is called on user, so this.name is a string. The arrow doesn’t get user as this; it uses the this from outside, whose type is not "string".' },
 { code: J`class A { hi() { return 'A'; } }
class B extends A { hi() { return super.hi() + 'B'; } }
const b = new B();
delete b.hi;
console.log(b.hi());`, options: ['AB', 'A', 'B', 'TypeError'], why: 'hi lives on B.prototype, not on b itself, so delete finds nothing to remove.' },
 { code: J`function Dog() { this.legs = 4; }
Dog.prototype.legs = 3;
const rex = new Dog();
delete rex.legs;
console.log(rex.legs);`, options: ['3', '4', 'undefined', 'null'], why: 'The own property is deleted, so the lookup goes on to the prototype and finds 3.' },
 { code: J`const a = [3, 1, 2];
const b = a.sort();
console.log(a === b, a[0]);`, options: ['true 1', 'false 3', 'false 1', 'true 3'], why: 'sort changes the array itself and returns the same one. toSorted() would leave a alone.' },
 { code: J`console.log(['1', '2', '3'].map(parseInt));`, options: ['[1, NaN, NaN]', '[1, 2, 3]', '[1, 2, NaN]', '[NaN, NaN, NaN]'], why: 'map passes the value and the index. parseInt reads the index as the number base: base 1 doesn’t exist, and 3 is not a digit in base 2. Use map(Number).' },
 { code: J`const { a = 10, b = 20 } = { a: undefined, b: null };
console.log(a, b);`, options: ['10 null', '10 20', 'undefined null', 'undefined 20'], why: 'Defaults step in only for undefined, not for null.' },
 { code: J`const o = { b: 1, 2: 'two', a: 1, 1: 'one' };
console.log(Object.keys(o).join());`, options: ['1,2,b,a', 'b,2,a,1', '1,2,a,b', 'a,b,1,2'], why: 'Keys that look like whole numbers come first, in number order. The others follow in the order they were added.' },
 { code: J`setTimeout(() => console.log(1), 0);
queueMicrotask(() => console.log(2));
console.log(3);`, options: ['3 | 2 | 1', '3 | 1 | 2', '1 | 2 | 3', '2 | 3 | 1'], why: 'The current code, then microtasks, then timers.' },
 { code: J`new Promise(resolve => {
  console.log(1);
  resolve();
  console.log(2);
}).then(() => console.log(3));
console.log(4);`, options: ['1 | 2 | 4 | 3', '4 | 1 | 2 | 3', '1 | 4 | 2 | 3', '1 | 2 | 3 | 4'], why: 'The function inside new Promise runs at once, and resolve doesn’t stop it. Only the then callback waits.' },
 { code: J`Promise.reject('no')
  .catch(reason => reason + '!')
  .then(value => console.log('then', value))
  .catch(() => console.log('catch'));`, options: ['then no!', 'catch', 'no', 'then no'], why: 'A catch that returns normally repairs the chain, so the next then runs with its value.' },
 { code: J`const wait = ms => new Promise(r => setTimeout(r, ms));
[1, 2].forEach(async n => {
  await wait(10);
  console.log(n);
});
console.log('done');`, options: ['done | 1 | 2', '1 | 2 | done', 'done | 2 | 1', '1 | done | 2'], why: 'forEach doesn’t wait for async functions. Use for…of with await if “done” must come last.' },
 { code: J`async function f() {
  try {
    return 'try';
  } finally {
    console.log('finally');
  }
}
f().then(console.log);
console.log('out');`, options: ['finally | out | try', 'try | finally | out', 'out | finally | try', 'finally | try | out'], why: 'An async function without await runs right through, including finally. Its result arrives in a microtask, after “out”.' },
 { code: J`const p = Promise.resolve(1);
p.then(v => v + 1);
p.then(v => console.log(v));`, options: ['1', '2', 'undefined', '1 | 2'], why: 'then returns a new promise and never changes p. The result of the first then is thrown away.' },
 { code: J`function* count() { yield 1; return 2; yield 3; }
console.log([...count()]);`, options: ['[1]', '[1, 2]', '[1, 2, 3]', '[1, 3]'], why: 'Spread stops when done is true and ignores the value given by return.' },
 { code: J`const text = 'chai';
text[0] = 'C';
text.toUpperCase();
console.log(text);`, options: ['chai', 'Chai', 'CHAI', 'TypeError'], why: 'Strings never change. In sloppy mode the write is ignored (in strict mode it throws), and the result of toUpperCase was not stored.' },
];

/* ---------- coding tasks ---------- */
const TASKS = [
 { title: 'Count the letters', level: 'warm-up', task: 'Write countLetters(text). It returns an object that says how often each letter appears. Ignore spaces, and treat capital and small letters as the same.', hint: 'Go through the text with for…of. If the letter isn’t in the object yet, start at 0.',
  start: J`function countLetters(text) {
  // your code here
}`, sol: J`function countLetters(text) {
  const count = {};
  for (const letter of text.toLowerCase()) {
    if (letter === ' ') continue;
    count[letter] = (count[letter] ?? 0) + 1;
  }
  return count;
}`, tests: J`check('tea', countLetters('tea'), { t: 1, e: 1, a: 1 }); check('repeats, capitals and spaces', countLetters('Aa b'), { a: 2, b: 1 }); check('empty text', countLetters(''), {});` },
 { title: 'Cut into pieces: chunk', level: 'warm-up', task: 'Write chunk(list, size). It cuts a list into smaller lists of that size. The last one may be shorter. Don’t change the original.', hint: 'Use a loop that jumps by size, and slice.',
  start: J`function chunk(list, size) {
  // your code here
}`, sol: J`function chunk(list, size) {
  const pieces = [];
  for (let i = 0; i < list.length; i += size) pieces.push(list.slice(i, i + size));
  return pieces;
}`, tests: J`check('five by two', chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]); const l = [1, 2]; check('bigger than the list', chunk(l, 9), [[1, 2]]); check('the original is unchanged', l, [1, 2]); check('empty list', chunk([], 3), []);` },
 { title: 'Your own map', level: 'warm-up', task: 'Write map(list, fn) without using the built-in map. fn gets the value, the index and the whole list.', hint: 'Make an empty list, loop, and push fn(list[i], i, list).',
  start: J`function map(list, fn) {
  // your code here
}`, sol: J`function map(list, fn) {
  const result = [];
  for (let i = 0; i < list.length; i++) result.push(fn(list[i], i, list));
  return result;
}`, tests: J`check('doubles', map([1, 2, 3], n => n * 2), [2, 4, 6]); check('passes the index', map(['a', 'b'], (x, i) => x + i), ['a0', 'b1']); check('passes the list', map([5, 6], (x, i, all) => all.length), [2, 2]); check('empty list', map([], x => x), []);` },
 { title: 'Your own reduce', level: 'medium', task: 'Write reduce(list, fn, first). If no first value is passed, start with the first item. An empty list without a first value throws a TypeError.', hint: 'Somebody may pass undefined on purpose. Use rest parameters, (list, fn, ...rest), and look at rest.length.',
  start: J`function reduce(list, fn, ...rest) {
  // your code here
}`, sol: J`function reduce(list, fn, ...rest) {
  let i = 0, bag;
  if (rest.length) bag = rest[0];
  else if (list.length) bag = list[i++];
  else throw new TypeError('Reduce of empty array with no initial value');
  for (; i < list.length; i++) bag = fn(bag, list[i], i, list);
  return bag;
}`, tests: J`check('sum', reduce([1, 2, 3], (a, b) => a + b, 10), 16); check('without a first value', reduce([1, 2, 3], (a, b) => a + b), 6); check('empty list with a first value', reduce([], (a, b) => a + b, 7), 7); const seen = []; reduce([4, 5], (a, b, i) => { seen.push(i); return a; }); check('starts at index 1 without a first value', seen, [1]); let name; try { reduce([], () => 1); } catch (e) { name = e.name; } check('empty list without a first value throws', name, 'TypeError'); check('undefined counts as a first value', reduce([1], a => a === undefined, undefined), true);` },
 { title: 'once', level: 'warm-up', task: 'Write once(fn). The function it returns calls fn only the first time. Later calls give back the first result.', hint: 'Keep two variables in the closure: done and result.',
  start: J`function once(fn) {
  // your code here
}`, sol: J`function once(fn) {
  let done = false, result;
  return function (...args) {
    if (!done) {
      done = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}`, tests: J`let n = 0; const f = once((a, b) => { n++; return a + b; }); check('the first call works', f(1, 2), 3); check('the second gives the same result', f(5, 5), 3); check('fn ran one time', n, 1); let m = 0; const g = once(() => { m++; }); g(); g(); check('also when the result is undefined', m, 1);` },
 { title: 'debounce', level: 'medium', task: 'Write debounce(fn, ms). fn runs with the latest arguments, once there has been no call for ms milliseconds.', hint: 'Keep the timer in the closure. Each call clears it and starts a new one.',
  start: J`function debounce(fn, ms) {
  // your code here
}`, sol: J`function debounce(fn, ms) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}`, tests: J`const got = []; const f = debounce(x => got.push(x), 30); f('a'); f('b'); f('c'); check('nothing runs at once', got, []); await wait(90); check('only the last call runs', got, ['c']); f('d'); await wait(90); check('it works again later', got, ['c', 'd']); let who; const o = { n: 7, f: debounce(function () { who = this?.n; }, 5) }; o.f(); await wait(40); check('keeps this', who, 7);` },
 { title: 'throttle', level: 'medium', task: 'Write throttle(fn, ms). The first call runs at once. Calls within the next ms milliseconds are ignored.', hint: 'Remember the time of the last run, starting at minus infinity.',
  start: J`function throttle(fn, ms) {
  // your code here
}`, sol: J`function throttle(fn, ms) {
  let last = -Infinity;
  return function (...args) {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    fn.apply(this, args);
  };
}`, tests: J`const got = []; const f = throttle(x => got.push(x), 60); f(1); check('the first call runs at once', got, [1]); f(2); f(3); check('quick calls are ignored', got, [1]); await wait(120); f(4); check('after the wait it runs again', got, [1, 4]);` },
 { title: 'memoize', level: 'medium', task: 'Write memoize(fn) for a function with any number of simple arguments. The same arguments must not run fn again. memoize(f)(1, "2") and memoize(f)("1", 2) are different calls.', hint: 'Use a Map. JSON.stringify(args) makes a key that keeps text and numbers apart. Ask with has, not with get.',
  start: J`function memoize(fn) {
  // your code here
}`, sol: J`function memoize(fn) {
  const answers = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (!answers.has(key)) answers.set(key, fn.apply(this, args));
    return answers.get(key);
  };
}`, tests: J`let n = 0; const f = memoize((a, b) => { n++; return a + '-' + b; }); check('works', f(1, 2), '1-2'); f(1, 2); check('the same call runs once', n, 1); f(2, 1); check('the order matters', n, 2); f('1', 2); check('text and numbers are different', n, 3); let m = 0; const g = memoize(() => { m++; }); g(); g(); check('remembers undefined too', m, 1);` },
 { title: 'curry', level: 'medium', task: 'Write curry(fn). curry(add3)(1)(2)(3), curry(add3)(1, 2)(3) and curry(add3)(1, 2, 3) all give the same answer.', hint: 'fn.length tells you how many arguments fn wants. If you have enough, call it. If not, return a function that collects more.',
  start: J`function curry(fn) {
  // your code here
}`, sol: J`function curry(fn) {
  return function collect(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => collect.apply(this, [...args, ...more]);
  };
}`, tests: J`const add = curry((a, b, c) => a + b + c); check('one by one', add(1)(2)(3), 6); check('two and one', add(1, 2)(3), 6); check('all at once', add(1, 2, 3), 6); const plus1 = add(1); check('parts can be used again', [plus1(1)(1), plus1(5)(5)], [3, 11]);` },
 { title: 'Your own bind', level: 'medium', task: 'Write bind(fn, me, ...first) without using the built-in bind. It returns a function that always has this = me and puts the first arguments in front.', hint: 'Return a function that uses apply (or call).',
  start: J`function bind(fn, me, ...first) {
  // your code here
}`, sol: J`function bind(fn, me, ...first) {
  return (...rest) => fn.apply(me, [...first, ...rest]);
}`, tests: J`function hi(a, b) { return [this.name, a, b].join(' '); } const me = { name: 'Asha' }; check('sets this', bind(hi, me)(1, 2), 'Asha 1 2'); check('puts arguments in front', bind(hi, me, 'x')('y'), 'Asha x y'); check('can’t be changed by call', bind(hi, me).call({ name: 'Ben' }, 1, 2), 'Asha 1 2');` },
 { title: 'flatten', level: 'medium', task: 'Write flatten(list), which turns nested lists of any depth into one flat list. Don’t use flat().', hint: 'For each item: if it is an array, flatten it and spread the result. Otherwise push it.',
  start: J`function flatten(list) {
  // your code here
}`, sol: J`function flatten(list) {
  const flat = [];
  for (const item of list) {
    if (Array.isArray(item)) flat.push(...flatten(item));
    else flat.push(item);
  }
  return flat;
}`, tests: J`check('deep lists', flatten([1, [2, [3, [4]]], 5]), [1, 2, 3, 4, 5]); check('text and objects stay whole', flatten(['ab', [{ x: 1 }]]), ['ab', { x: 1 }]); check('empty lists vanish', flatten([[], [[]]]), []); const l = [1, [2]]; flatten(l); check('the original is unchanged', l, [1, [2]]);` },
 { title: 'pipe', level: 'warm-up', task: 'Write pipe(...fns). It returns a function that sends a value through all of them, from left to right.', hint: 'This is a reduce: the bag is the value so far.',
  start: J`function pipe(...fns) {
  // your code here
}`, sol: J`function pipe(...fns) {
  return value => fns.reduce((result, fn) => fn(result), value);
}`, tests: J`check('left to right', pipe(n => n + 1, n => n * 10)(2), 30); check('one function', pipe(s => s.trim())(' a '), 'a'); check('no functions: gives back the value', pipe()(7), 7);` },
 { title: 'Deep equal', level: 'hard', task: 'Write deepEqual(a, b) for simple values, lists and plain objects. NaN equals NaN. The order of the keys doesn’t matter. A list never equals an object.', hint: 'Object.is first. Then rule out everything that isn’t two objects. Then compare the number of keys, and each key in turn.',
  start: J`function deepEqual(a, b) {
  // your code here
}`, sol: J`function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(key => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
}`, tests: J`check('nested objects', deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true); check('a small difference', deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }), false); check('the key order doesn’t matter', deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }), true); check('an extra key', deepEqual({ a: 1 }, { a: 1, b: 2 }), false); check('null and an object', deepEqual(null, {}), false); check('a list and an object', deepEqual([], {}), false); check('NaN', deepEqual(NaN, NaN), true); check('undefined is not the same as missing', deepEqual({ a: undefined }, { b: 1 }), false);` },
 { title: 'Deep clone', level: 'hard', task: 'Write deepClone(value) for simple values, lists, plain objects and dates. It must also survive an object that contains itself. Don’t use structuredClone or JSON.', hint: 'Keep a Map from each original to its copy. Put the copy into the Map before you go into its fields.',
  start: J`function deepClone(value, seen = new Map()) {
  // your code here
}`, sol: J`function deepClone(value, seen = new Map()) {
  if (typeof value !== 'object' || value === null) return value;
  if (value instanceof Date) return new Date(value);
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) copy[key] = deepClone(value[key], seen);
  return copy;
}`, tests: J`const a = { n: 1, list: [1, { x: 2 }], none: null }; const b = deepClone(a); check('the same content', b, a); b.list[1].x = 9; check('nothing is shared', a.list[1].x, 2); check('a list stays a list', Array.isArray(deepClone([1])), true); const d = new Date(5), e = deepClone({ d }).d; check('dates are copied', [e instanceof Date, e?.getTime?.(), e !== d], [true, 5, true]); const me = { name: 'x' }; me.self = me; const c = deepClone(me); check('survives a circle', c.self === c && c !== me, true);` },
 { title: 'Your own Promise.all', level: 'hard', task: 'Write all(list) without using Promise.all. It gives the results in the order of the list, accepts plain values, rejects at the first failure, and gives [] for an empty list.', hint: 'Return new Promise. Store each result at its own index and count how many are ready. Wrap items in Promise.resolve.',
  start: J`function all(list) {
  // your code here
}`, sol: J`function all(list) {
  return new Promise((resolve, reject) => {
    const results = [];
    let left = list.length;
    if (left === 0) resolve(results);
    list.forEach((item, i) => {
      Promise.resolve(item).then(value => {
        results[i] = value;
        if (--left === 0) resolve(results);
      }, reject);
    });
  });
}`, tests: J`const p = Promise.race([all([wait(40, 'a'), wait(5, 'b'), 'c']), wait(1000, 'never finished')]); check('keeps the order', await p, ['a', 'b', 'c']); check('empty list', await Promise.race([all([]), wait(300, 'never finished')]), []); let why; try { await Promise.race([all([wait(50), Promise.reject('no')]), wait(300)]); } catch (e) { why = e; } check('rejects at the first failure', why, 'no');` },
 { title: 'Retry with a wait', level: 'hard', task: 'Write async retry(fn, times, ms). Call fn. If it fails, wait ms milliseconds and try again, with at most times tries in all. After the last failure, throw its error, without waiting.', hint: 'Use a loop with try/catch inside. On the last round, throw the error again.',
  start: J`async function retry(fn, times, ms) {
  // your code here
}`, sol: J`async function retry(fn, times, ms) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i >= times) throw error;
      await new Promise(resolve => setTimeout(resolve, ms));
    }
  }
}`, tests: J`let n = 0; check('works at the third try', await retry(async () => { if (++n < 3) throw new Error('no'); return 'yes'; }, 5, 5), 'yes'); check('stops after a success', n, 3); let m = 0, why; try { await retry(async () => { m++; throw new Error('try ' + m); }, 3, 5); } catch (e) { why = e.message; } check('throws the last error', why, 'try 3'); check('tries three times', m, 3); const t = Date.now(); let k = 0; await retry(async () => { if (++k < 3) throw 1; }, 3, 40); check('waits between the tries', Date.now() - t >= 70, true);` },
 { title: 'A pool: only a few at a time', level: 'hard', task: 'Write async pool(jobs, limit). jobs is a list of functions that return promises. Run them all, but never more than limit at the same time. Give back the results in order.', hint: 'Start limit workers. Each one takes the next index in a loop until no jobs are left. Then wait for all the workers.',
  start: J`async function pool(jobs, limit) {
  // your code here
}`, sol: J`async function pool(jobs, limit) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}`, tests: J`let now = 0, most = 0; const job = (ms, v) => async () => { now++; most = Math.max(most, now); await wait(ms); now--; return v; }; const t = Date.now(); check('results in order', await pool([job(60, 'a'), job(10, 'b'), job(30, 'c'), job(10, 'd'), job(40, 'e')], 2), ['a', 'b', 'c', 'd', 'e']); check('two at a time, not more and not fewer', most, 2); check('starts the next one as soon as one is done', Date.now() - t < 135, true); check('no jobs', await pool([], 3), []);` },
 { title: 'Event emitter', level: 'hard', task: 'Write a class Emitter with on(name, fn), off(name, fn), once(name, fn) and emit(name, ...args). on returns a function that removes the listener again.', hint: 'Keep a Map from each name to a list of functions. In emit, loop over a copy, because a listener may remove itself.',
  start: J`class Emitter {
  // your code here
}`, sol: J`class Emitter {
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
}`, tests: J`const e = new Emitter(), got = []; const a = x => got.push('a' + x), b = x => got.push('b' + x); const stop = e.on('hi', a); e.on('hi', b); e.emit('hi', 1); check('calls all listeners in order', got, ['a1', 'b1']); e.off('hi', a); e.emit('hi', 2); check('off removes one', got.slice(2), ['b2']); const c = []; e.once('x', v => c.push(v)); e.on('x', v => c.push('on' + v)); e.emit('x', 1); e.emit('x', 2); check('once runs one time and skips nobody', c, [1, 'on1', 'on2']); const d = []; e.on('y', () => d.push(1))(); e.emit('y'); check('on returns a stop function', d, []); e.emit('nobody'); check('no listeners is fine', true, true);` },
 { title: 'LRU cache', level: 'hard', task: 'Write a class Cache with constructor(limit), get(key) and set(key, value). When it is full, it throws out the entry that hasn’t been used for the longest time. get counts as use. A missing key gives undefined.', hint: 'A Map remembers the order in which keys were added. Delete a key and set it again to move it to the end. The oldest is map.keys().next().value.',
  start: J`class Cache {
  constructor(limit) {
    // your code here
  }
}`, sol: J`class Cache {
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
}`, tests: J`const c = new Cache(2); c.set('a', 1); c.set('b', 2); check('stores', [c.get('a'), c.get('b')], [1, 2]); c.get('a'); c.set('c', 3); check('throws out the one not used for longest', [c.get('a'), c.get('b'), c.get('c')], [1, undefined, 3]); const d = new Cache(2); d.set('a', 1); d.set('b', 2); d.set('a', 9); d.set('c', 3); check('set counts as use, too', [d.get('a'), d.get('b')], [9, undefined]); const f = new Cache(1); f.set('x', 0); check('0 is a real value', f.get('x'), 0);` },
];

root.JSFG = { PROGRAMS, PUZZLES, TASKS };
})(globalThis);
