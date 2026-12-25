Short puzzles, like the ones on real screening tests. Say your answer **and the reason** before you tap. The reason is what gets you the job. Afterwards you can change the code and run it.
= You play the computer: go line by line, keep the values on paper, and write down what is printed.
## Values and objects
```guess Plus from left to right
console.log(1 + '2' + 3);
console.log(1 + 2 + '3');
===
* 123 | 33
- 6 | 6
- 123 | 123
- 33 | 33
> The sums run from left to right. As soon as one side is text, + joins. In the second line, 1 + 2 is 3 before any text appears.
```
```guess Two empty lists
console.log([] + []);
console.log([] == false);
console.log(!![]);
===
*  | true | true
- [] | false | true
-  | false | false
- 0 | true | false
> An empty array becomes empty text, so the first line is blank. For ==, both sides become 0. But an array on its own is an object, so it is truthy.
```
```guess Three numbers in a row
console.log(3 > 2 > 1);
===
* false
- true
- TypeError
- undefined
> 3 > 2 is true. Then true > 1 becomes 1 > 1, which is false. Write a > b && b > c.
```
```guess A new address
let a = { n: 1 };
let b = a;
a = { n: 2 };
console.log(a.n, b.n);
===
* 2 1
- 2 2
- 1 1
- 1 2
> The third line gives a a new address. b still has the old one. Compare with a.n = 2, which would change the shared object.
```
```guess A gap in the list
const list = [1, 2, 3];
list[5] = 6;
console.log(list.length);
console.log(list[4]);
===
* 6 | undefined
- 4 | undefined
- 6 | null
- 5 | 6
> length is the highest index plus one. The boxes in between are empty and read as undefined.
```
```guess A lonely return
function test() {
  return
  { ok: true };
}
console.log(test());
===
* undefined
- { ok: true }
- true
- SyntaxError
> JavaScript puts a semicolon after a return that stands alone on its line. Start the object on the same line as return.
```
```guess typeof a stranger
let x = 1;
{
  console.log(typeof y);
  let x = 2;
}
console.log(x);
===
* undefined | 1
- undefined | 2
- ReferenceError | 1
- number | 2
> y was never declared, and typeof is safe for such names. The inner x lives only in its block, so the outer x is still 1.
```
```guess Sorted twice
const a = [3, 1, 2];
const b = a.sort();
console.log(a === b, a[0]);
===
* true 1
- false 3
- false 1
- true 3
> sort changes the array itself and returns the same one. toSorted() would leave a alone.
```
```guess map meets parseInt
console.log(['1', '2', '3'].map(parseInt));
===
* [1, NaN, NaN]
- [1, 2, 3]
- [1, 2, NaN]
- [NaN, NaN, NaN]
> map passes the value and the index. parseInt reads the index as the number base: base 1 doesn’t exist, and 3 is not a digit in base 2. Use map(Number).
```
```guess Defaults and null
const { a = 10, b = 20 } = { a: undefined, b: null };
console.log(a, b);
===
* 10 null
- 10 20
- undefined null
- undefined 20
> Defaults step in only for undefined, not for null.
```
```guess The order of keys
const o = { b: 1, 2: 'two', a: 1, 1: 'one' };
console.log(Object.keys(o).join());
===
* 1,2,b,a
- b,2,a,1
- 1,2,a,b
- a,b,1,2
> Keys that look like whole numbers come first, in number order. The others follow in the order they were added.
```
```guess Changing text
const text = 'chai';
text[0] = 'C';
text.toUpperCase();
console.log(text);
===
* chai
- Chai
- CHAI
- TypeError
> Strings never change. In sloppy mode the write is ignored (in strict mode it throws), and the result of toUpperCase was not stored.
```
## Scope, this and classes
```guess The hidden var
var a = 1;
function show() {
  console.log(a);
  var a = 2;
}
show();
===
* undefined
- 1
- 2
- ReferenceError
> The function has its own var a. It is hoisted to the top of the function as undefined and hides the outer a.
```
```guess Three small functions
const fns = [];
for (let i = 0; i < 3; i++) fns.push(() => i * 10);
console.log(fns.map(f => f()));
===
* [0, 10, 20]
- [30, 30, 30]
- [20, 20, 20]
- [10, 20, 30]
> let makes a new i in each round, and each function keeps its own. With var it would be [30, 30, 30].
```
```guess Late change
let n = 1;
const read = () => n;
n = 5;
console.log(read());
===
* 5
- 1
- undefined
- ReferenceError
> A closure keeps the variable, not a copy of its value at that time.
```
```guess An arrow in an object
const user = {
  name: 'Asha',
  hi: () => typeof this,
  hey() { return typeof this.name; },
};
console.log(user.hi() === user.hey());
===
* false
- true
- TypeError
- undefined
> hey is called on user, so this.name is a string. The arrow doesn’t get user as this; it uses the this from outside, whose type is not "string".
```
```guess Deleting a method
class A { hi() { return 'A'; } }
class B extends A { hi() { return super.hi() + 'B'; } }
const b = new B();
delete b.hi;
console.log(b.hi());
===
* AB
- A
- B
- TypeError
> hi lives on B.prototype, not on b itself, so delete finds nothing to remove.
```
```guess Own and inherited
function Dog() { this.legs = 4; }
Dog.prototype.legs = 3;
const rex = new Dog();
delete rex.legs;
console.log(rex.legs);
===
* 3
- 4
- undefined
- null
> The own property is deleted, so the lookup goes on to the prototype and finds 3.
```
```guess yield and return
function* count() { yield 1; return 2; yield 3; }
console.log([...count()]);
===
* [1]
- [1, 2]
- [1, 2, 3]
- [1, 3]
> Spread stops when done is true and ignores the value given by return.
```
## What waits, and what doesn’t
```guess Three kinds of now
setTimeout(() => console.log(1), 0);
queueMicrotask(() => console.log(2));
console.log(3);
===
* 3 | 2 | 1
- 3 | 1 | 2
- 1 | 2 | 3
- 2 | 3 | 1
> The current code, then microtasks, then timers.
```
```guess Inside new Promise
new Promise(resolve => {
  console.log(1);
  resolve();
  console.log(2);
}).then(() => console.log(3));
console.log(4);
===
* 1 | 2 | 4 | 3
- 4 | 1 | 2 | 3
- 1 | 4 | 2 | 3
- 1 | 2 | 3 | 4
> The function inside new Promise runs at once, and resolve doesn’t stop it. Only the then callback waits.
```
```guess A repaired chain
Promise.reject('no')
  .catch(reason => reason + '!')
  .then(value => console.log('then', value))
  .catch(() => console.log('catch'));
===
* then no!
- catch
- no
- then no
> A catch that returns normally repairs the chain, so the next then runs with its value.
```
```guess forEach and await
const wait = ms => new Promise(r => setTimeout(r, ms));
[1, 2].forEach(async n => {
  await wait(10);
  console.log(n);
});
console.log('done');
===
* done | 1 | 2
- 1 | 2 | done
- done | 2 | 1
- 1 | done | 2
> forEach doesn’t wait for async functions. Use for…of with await if “done” must come last.
```
```guess return and finally
async function f() {
  try {
    return 'try';
  } finally {
    console.log('finally');
  }
}
f().then(console.log);
console.log('out');
===
* finally | out | try
- try | finally | out
- out | finally | try
- finally | try | out
> An async function without await runs right through, including finally. Its result arrives in a microtask, after “out”.
```
```guess then without a chain
const p = Promise.resolve(1);
p.then(v => v + 1);
p.then(v => console.log(v));
===
* 1
- 2
- undefined
- 1 | 2
> then returns a new promise and never changes p. The result of the first then is thrown away.
```
?* How do you answer “what does this print”?
Go line by line and say what you see: which names exist, what each one points to, what runs now and what waits in a queue. If you aren’t sure, say the rule you are using. A clear way of thinking counts more than the last line.
?+ Why do interviewers like these puzzles?
Each one tests a single rule: coercion, scope, `this`, references or the event loop. When you miss one, find the rule behind it and read that chapter again, rather than learning the puzzle by heart.
