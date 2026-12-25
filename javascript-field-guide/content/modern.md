= The language gets an update every June, named after the year. These are the ones worth using. Your browser may need to be up to date for some of them.
## Use these today
```js Already everywhere, or nearly
const scores = [30, 10, 20];
console.log(scores.toSorted((a, b) => a - b), scores);
console.log(scores.at(-1), scores.with(0, 99));
console.log(scores.findLast(n => n > 15));
const { promise, resolve } = Promise.withResolvers();
resolve('ready');
console.log(await promise);
let title = null;
title ??= 'Untitled';                                      // set it only if it is null or undefined
console.log(title, 1_000_000);
```
## What came when
| Year | New | What it gives you |
|---|---|---|
| ES2023 | `toSorted`, `toReversed`, `with`, `findLast` | Changes to a list without touching the original |
| ES2024 | `Object.groupBy`, `Promise.withResolvers` | Grouping in one line; a promise with its buttons outside |
| ES2025 | Set methods, iterator helpers, `Promise.try`, `RegExp.escape` | `union`, `intersection`; `filter` and `take` on lazy lists |
| ES2026 | `Map.getOrInsert`, `Array.fromAsync`, `Error.isError`, `Math.sumPrecise`, `Iterator.concat` | “Get it, or put this in”; exact adding of decimals |
| Accepted for ES2027 | `Temporal`, `using` | Dates that make sense; cleaning up by itself |
## Dates
**Temporal** replaces the old `Date`, which counts months from 0 and can be changed by accident. `Temporal.PlainDate.from('2026-12-25').add({ days: 7 })` says what it means. Check that your browsers support it before you rely on it.
**What about TypeScript?** It is JavaScript with labels for types, checked before the code runs. The labels are removed, and what runs is JavaScript. It has its own part in this guide, starting with [what TypeScript adds](types.html).
## Practice
```quiz What does `a ??= 5` do?
* Sets a to 5 only if it is null or undefined | Right. 0 and '' stay.
- Sets a to 5 if it is falsy | That is `a ||= 5`.
- Always sets a to 5 | That is `a = 5`.
```
```task podium | The best three | easy
`podium(players)` gives the names of the three players with the most points, best first. The list you got must stay as it was.
hint: toSorted((a, b) => b.points - a.points), then slice, then map.
after: Before ES2023 you wrote [...players].sort(…).
test: const list = [{ name: 'A', points: 5 }, { name: 'B', points: 9 }, { name: 'C', points: 7 }, { name: 'D', points: 1 }]; check('best three', podium(list), ['B', 'C', 'A']); check('unchanged', list[0].name, 'A'); check('only one', podium([{ name: 'X', points: 1 }]), ['X'])
start:
function podium(players) {
  // your code
}
sol:
function podium(players) {
  return players.toSorted((a, b) => b.points - a.points).slice(0, 3).map(p => p.name);
}
```
? What is a polyfill?
Code that adds a missing standard feature to an older browser, for example `Array.prototype.at`. It is different from transpiling, which rewrites newer syntax into older syntax.
? What are your favourite newer features?
Pick two you have really used. For example, `toSorted` because it doesn’t change the original, `Object.groupBy` instead of a long reduce, or `structuredClone` instead of the JSON trick. Say what problem each one solved.
