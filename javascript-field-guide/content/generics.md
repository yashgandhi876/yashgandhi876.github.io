= A generic is a blank in a form. The machine that packs things doesn’t care what you put in. But the label on the parcel should say what is inside, so the blank is filled in when you use it.
## The problem
A function that takes the first item of a list works for every list. With `any`, the compiler forgets what comes out. With a **type parameter**, it remembers.
```ts any forgets, T remembers
function firstAny(list: any[]): any { return list[0]; }
function first<T>(list: T[]): T | undefined { return list[0]; }

console.log(firstAny([60, 90]).toUpperCase === undefined);  // any: no warning at all
const price = first([60, 90]);          // T is number
const tea = first(['chai', 'green']);   // T is string
console.log(price?.toFixed(2), tea?.toUpperCase());
price?.toUpperCase();
```
@demo blank
You rarely write `first<number>(…)`. The compiler fills in `T` from the arguments.
## Limits with extends
Inside the function you know nothing about `T`, so you can’t use any of its fields. `extends` sets a limit: “any type, as long as it has this”.
```ts Anything with a price
function cheapest<T extends { price: number }>(list: T[]): T | undefined {
  return list.toSorted((a, b) => a.price - b.price)[0];
}
const tea = cheapest([{ name: 'Chai', price: 20 }, { name: 'Green', price: 35 }]);
console.log(tea?.name);          // the result still knows its name
cheapest([{ name: 'Water' }]);
```
> Why not simply `list: { price: number }[]`? Because then the result would only be known to have a price, and `name` would be lost.
## keyof: only names that exist
`keyof T` is a union of the field names of `T`. `T[K]` is the type of that field.
```ts A safe way to read a field
function pluck<T, K extends keyof T>(list: T[], key: K): T[K][] {
  return list.map(item => item[key]);
}
const teas = [{ name: 'Chai', price: 20 }, { name: 'Green', price: 35 }];
const prices = pluck(teas, 'price');       // number[]
console.log(prices, pluck(teas, 'name'));
pluck(teas, 'colour');
```
Types can have blanks too. You use such types all the time: `Array<T>`, `Promise<T>`, `Map<K, V>`.
```ts Your own generic type
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function parse(text: string): Result<number> {
  const n = Number(text);
  return Number.isNaN(n) ? { ok: false, error: `${text} is not a number` } : { ok: true, data: n };
}
for (const text of ['12', 'tea']) {
  const r = parse(text);
  console.log(r.ok ? r.data * 2 : r.error);
}
```
## Practice
```task last | The last item | easy | ts
Write `last(list)`. The result must keep the type of the items, and it may be `undefined` for an empty list.
hint: function last<T>(list: T[]): T | undefined. list.at(-1) does the work.
after: If T is used only once in a function, you probably don’t need it. Here it links the input to the output.
test: check('numbers', last([1, 2, 3]), 3); check('empty', last([]), undefined); const n: number | undefined = last([1]); const s: string | undefined = last(['a']);
test: () => {
test: // @ts-expect-error
test: last([1])?.toUpperCase();
test: };
start:
function last(list) {
  // your code
}
sol:
function last<T>(list: T[]): T | undefined {
  return list.at(-1);
}
```
```task groupby | Group with types | hard | ts
Write `groupBy(list, keyOf)`. It gives a `Map` from each key to the items with that key. The compiler must know the type of the keys and of the items.
hint: Two blanks: groupBy<T, K>(list: T[], keyOf: (item: T) => K): Map<K, T[]>.
after: Both blanks are filled in from the call. Nobody has to write them.
test: const g = groupBy([1, 2, 3], n => n % 2 === 0 ? 'even' : 'odd'); check('groups', [...g], [['odd', [1, 3]], ['even', [2]]]); const m: Map<number, string[]> = groupBy(['a', 'bb', 'c'], s => s.length); check('by length', m.get(1), ['a', 'c']);
test: () => {
test: // @ts-expect-error
test: groupBy([1], n => n.toUpperCase());
test: };
start:
function groupBy(list, keyOf) {
  // your code
}
sol:
function groupBy<T, K>(list: T[], keyOf: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of list) {
    const key = keyOf(item), group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}
```
```quiz Why `first<T>(list: T[]): T` and not `first(list: any[]): any`?
* The result keeps its type, so later mistakes are found | Right. any would switch off checking for everything that uses the result.
- It runs faster | Types are gone when the program runs.
- any doesn’t allow lists of objects | any allows everything. That is the problem.
```
?* What are generics?
Types with a blank that is filled in when you use them. `function first<T>(list: T[]): T | undefined` works for every list and keeps the type of its items.
?* What does extends mean in a generic?
A limit. `<T extends { price: number }>` accepts any type that has a numeric price, and lets you use `price` inside. `<K extends keyof T>` accepts only names of fields that exist in `T`.
? What does keyof do?
It makes a union of the field names of a type. `keyof { name: string; price: number }` is `'name' | 'price'`. With `T[K]` you get the type of a field.
?+ Can a type parameter have a default?
Yes: `type Box<T = string>`. It is used when nobody gives a type and the compiler can’t find it from the arguments. React’s component types and many libraries do this.
