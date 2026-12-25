= The engine has one worker and one pile of plates. Each time you call a function, a plate goes on the pile. When the function returns, its plate comes off, and the worker continues with the plate below. That pile is the **call stack**.
## The pile of plates
@demo stack
Each plate holds the function’s own variables and its `this`. The proper name for a plate is **execution context**.
## Recursion
If a function calls itself and never stops, the pile gets too high:
```js Too many plates
function forever() { return forever(); }
try { forever(); } catch (error) { console.log(error.name); }
function countDown(n) {
  if (n === 0) return 'done';                  // recursion needs a way out
  return countDown(n - 1);
}
console.log(countDown(3));
```
> When you read an error, the lines below the message are the call stack at that moment. The top line is where it broke. Find the first line that is your own code.
## Practice
```quiz A function returns. What happens to its plate on the call stack?
* It is taken off, and the caller goes on | Right. Last in, first out.
- It moves to the bottom | Only the top of the pile ever changes.
- It stays until the program ends | Then even a short loop would fill the stack.
```
```task depth | How deep is the list? | medium
`depth(list)` tells how many levels of lists there are. `[]` and `[1, 2]` have depth 1, `[1, [2, [3]]]` has depth 3.
hint: The depth is 1 plus the biggest depth of the lists inside. A thing that isn’t a list has depth 0.
after: Say the rule in one sentence first. Then the recursion almost writes itself.
test: check('flat', depth([1, 2]), 1); check('empty', depth([]), 1); check('nested', depth([1, [2, [3]]]), 3); check('the deepest counts', depth([[1], [[2]], 3]), 3)
start:
function depth(list) {
  // your code
}
sol:
function depth(list) {
  if (!Array.isArray(list)) return 0;
  return 1 + Math.max(0, ...list.map(depth));
}
```
```task flatten | flatten | medium
Write `flatten(list)`, which turns nested lists of any depth into one flat list. Don’t use `flat()`.
hint: For each item: if it is an array, flatten it and spread the result. Otherwise push it.
test: check('deep lists', flatten([1, [2, [3, [4]]], 5]), [1, 2, 3, 4, 5]); check('text and objects stay whole', flatten(['ab', [{ x: 1 }]]), ['ab', { x: 1 }]); check('empty lists vanish', flatten([[], [[]]]), []); const l = [1, [2]]; flatten(l); check('the original is unchanged', l, [1, [2]]);
start:
function flatten(list) {
  // your code here
}
sol:
function flatten(list) {
  const flat = [];
  for (const item of list) {
    if (Array.isArray(item)) flat.push(...flatten(item));
    else flat.push(item);
  }
  return flat;
}
```
? What are the risks of recursion?
Without a way out it overflows the call stack, and even a correct one can fail at a depth of around ten thousand calls. Most engines don’t optimise tail calls, so use a loop or your own stack for very deep data.
? Is JavaScript compiled or interpreted?
Both. Engines first turn the code into bytecode and run it at once. Parts that run often are then compiled to fast machine code while the program runs. This is called just-in-time compilation.
?* What is the call stack?
The list of functions that are running at this moment, with the newest on top. A call puts a frame on it, a return takes it off. JavaScript has one per thread, so a function that takes long blocks everything else.
?+ What is an execution context?
What the engine keeps for a running function: its variables, its link to the outer scope and its `this`. There is one for the whole script and a new one for each call.
