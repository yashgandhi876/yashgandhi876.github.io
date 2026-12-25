= Errors are normal. What matters is that they are loud, clear and caught in the right place.
## Throw and catch
```js Throw, catch and add a cause
class StockError extends Error {
  constructor(item, options) { super(`Out of ${item}`, options); this.name = 'StockError'; this.item = item; }
}
function take(item) { throw new StockError(item, { cause: 'delivery is late' }); }
try {
  take('milk');
} catch (error) {
  if (!(error instanceof StockError)) throw error;   // not mine: let it go on
  console.log(error.name, error.message, error.cause);
}
```
## Read the message
| Error | Usually means |
|---|---|
| `TypeError: Cannot read properties of undefined` | Something before the dot is `undefined`. Look at the step before. |
| `ReferenceError: x is not defined` | A typing mistake, or the name is in another scope |
| `SyntaxError` | The code can’t be read: a missing bracket or comma |
| `RangeError: Maximum call stack size exceeded` | A function calls itself without end |
## Find the bug
**How to debug, calmly:** make it happen again. Read the whole message. Find the first line of your own code in the stack. Put a **breakpoint** there (click the line number in the Sources tab, or write `debugger;`). Look at the values, and compare them with what you expected. Change one thing at a time.
- `console.table(list)` shows a list as a table.
- `console.time('x')` and `console.timeEnd('x')` measure how long something takes.
- The Network tab shows what was really sent and received.
## Strict mode
**Strict mode** turns silent mistakes into errors, such as writing to a name that was never declared. Write `'use strict'` at the top of a file. Modules and classes are always strict.
## Practice
```quiz `try { setTimeout(() => { throw new Error('x'); }, 0); } catch { … }` Does catch get the error?
* No | Right. The timer runs later, when the try block has long been left. Put the try inside the callback.
- Yes | Only errors that happen while the block runs, or that you await in it.
- Only in strict mode | Strict mode doesn’t change this.
```
```task age | Say no clearly | easy
`readAge(text)` gives the age as a number. If the text isn’t a whole number, throw a `TypeError`. If it is below 0 or above 130, throw a `RangeError`.
hint: Number(text), then Number.isInteger. Empty text becomes 0, so rule it out.
after: Fail early and with a clear name. The caller can then decide what to do.
test: const name = t => { try { return readAge(t); } catch (e) { return e.name; } }; check('fine', name('42'), 42); check('zero', name('0'), 0); check('words', name('old'), 'TypeError'); check('empty', name(''), 'TypeError'); check('half', name('4.5'), 'TypeError'); check('too old', name('131'), 'RangeError'); check('below zero', name('-1'), 'RangeError')
start:
function readAge(text) {
  // your code
}
sol:
function readAge(text) {
  const age = Number(text);
  if (text.trim() === '' || !Number.isInteger(age)) throw new TypeError('Age must be a whole number');
  if (age < 0 || age > 130) throw new RangeError('Age must be from 0 to 130');
  return age;
}
```
? What is strict mode?
A stricter set of rules, switched on with `'use strict'` and always on in modules and classes. Writing to an undeclared name throws, `this` in a plain call is undefined, and changes to frozen objects throw instead of failing silently.
?* What is the difference between throwing an error and returning null?
An exception can’t be ignored by accident, and it can say what went wrong. Return `null` or `undefined` when “nothing found” is a normal answer, and throw when something is wrong.
?+ When should you catch an error?
Where you can do something useful: try again, show a message, use another value. If you can’t, let it pass. An empty catch block hides bugs. At the top of the program, catch what is left, log it, and tell the user.
