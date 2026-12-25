/* The programs of the step-by-step demos. test/run.mjs runs all of them. */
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

root.JSFG = { PROGRAMS };
})(globalThis);
