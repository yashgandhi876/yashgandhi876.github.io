= You order at the food court and get a buzzer. You don’t stand still; you find a table and chat. Later the buzzer tells you: your food is ready, or the kitchen ran out.
## Three states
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
```
An error slides down the chain until it meets a `catch`. After the `catch`, the chain is healthy again.
## Waiting for several
Often you wait for several things at once. Choose how:
@demo promises
| Helper | Finishes when | If something fails |
|---|---|---|
| `Promise.all` | All are fulfilled | Rejects at the first failure |
| `Promise.allSettled` | All are finished | Never rejects; tells you about each one |
| `Promise.race` | The first one finishes, well or badly | Rejects if that first one failed |
| `Promise.any` | The first one is fulfilled | Rejects only if all of them fail |
! None of these stop the other work. `Promise.all` stops **waiting**, but the other requests still run. To really cancel, use an `AbortController`.
## Practice
```quiz A then callback throws an error. What happens next?
* The next catch in the chain gets it | Right. All the then callbacks in between are skipped.
- The program stops | Only if nobody in the chain catches it.
- The same promise becomes rejected | A settled promise never changes. The new promise that then returned is rejected.
```
```task timeout | Not longer than this | medium
`withTimeout(promise, ms)` gives the result of the promise. If that takes longer than `ms` milliseconds, it rejects with `new Error('too slow')`.
hint: Promise.race between your promise and one that rejects after ms.
after: The slow work still goes on in the background. To really stop a fetch, use AbortSignal.timeout.
test: check('fast enough', await withTimeout(wait(5, 'tea'), 200), 'tea'); let why; try { await withTimeout(wait(300), 20); } catch (e) { why = e?.message; } check('too slow', why, 'too slow'); let own; try { await withTimeout(Promise.reject(new Error('burnt')), 200); } catch (e) { own = e?.message; } check('passes its own error on', own, 'burnt')
start:
function withTimeout(promise, ms) {
  // your code
}
sol:
function withTimeout(promise, ms) {
  const limit = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('too slow')), ms);
  });
  return Promise.race([promise, limit]);
}
```
```task all | Your own Promise.all | hard
Write `all(list)` without using Promise.all. It gives the results in the order of the list, accepts plain values, rejects at the first failure, and gives [] for an empty list.
hint: Return new Promise. Store each result at its own index and count how many are ready. Wrap items in Promise.resolve.
test: const p = Promise.race([all([wait(40, 'a'), wait(5, 'b'), 'c']), wait(1000, 'never finished')]); check('keeps the order', await p, ['a', 'b', 'c']); check('empty list', await Promise.race([all([]), wait(300, 'never finished')]), []); let why; try { await Promise.race([all([wait(50), Promise.reject('no')]), wait(300)]); } catch (e) { why = e; } check('rejects at the first failure', why, 'no');
start:
function all(list) {
  // your code here
}
sol:
function all(list) {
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
}
```
?* What is a promise? What are its states?
An object for a result that comes later. It is pending, then fulfilled with a value or rejected with a reason. Once settled, it never changes.
?* What is the difference between Promise.all, allSettled, race and any?
`all`: every one must succeed, and it rejects at the first failure. `allSettled`: waits for all and reports each result. `race`: the first to finish, good or bad. `any`: the first success, and it rejects only if all fail.
? Does Promise.all run things in parallel?
It doesn’t start anything. The promises have already started when you create them; `all` only waits. The network work overlaps, but your JavaScript still runs one piece at a time. If one fails, the others are not cancelled.
? What is callback hell, and how do promises help?
Callbacks nested inside callbacks, with error handling repeated at each level. Promises make a flat chain with one `catch`, and `async/await` makes it read from top to bottom.
?+ What is the difference between .then(a, b) and .then(a).catch(b)?
In the first, `b` handles only a failure from before; if `a` itself throws, `b` doesn’t see it. In the second, `b` catches both. The second is what you usually want.
