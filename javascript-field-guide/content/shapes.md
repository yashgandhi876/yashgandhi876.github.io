= A type is a list of requirements, like a job advert. TypeScript doesn’t ask where somebody comes from. Whoever can do everything on the list gets the job.
## Describe an object
```ts interface and type
interface Order {
  readonly id: number;                       // can't be changed later
  total: number;
  status: 'created' | 'paid' | 'failed';     // only these three
  note?: string;                             // may be missing
}
type Priced = { total: number };             // the other way to write a shape

const addTax = (thing: Priced) => thing.total * 1.05;
const order: Order = { id: 1, total: 200, status: 'paid' };
console.log(addTax(order));                  // an Order has a total, so it fits
order.id = 2;
order.status = 'payed';
```
An `Order` fits where a `Priced` is wanted, although nobody said that they are related. Only the shape counts. This is called **structural typing**.
| | `interface` | `type` |
|---|---|---|
| Shape of an object | yes | yes |
| Unions, tuples, other names | no | yes |
| Build on another | `extends` | `&` |
| Declare it twice | the parts are merged | error |
> Many teams use `interface` for objects and `type` for the rest. Both are fine. Choose one habit.
! A fresh object is checked more strictly: `addTax({ total: 1, colour: 'red' })` is an error, because the extra field is probably a typing mistake.
## Unions and narrowing
`A | B` means one or the other. You may only use what both have, until you check which one it is. After a check, the compiler knows more. This is **narrowing**.
@demo narrow
```ts The compiler follows your if
function size(value: string | string[] | null) {
  if (value === null) return 0;
  if (typeof value === 'string') return value.trim().length;   // here: string
  return value.length;                                         // here: string[]
}
console.log(size(' tea '), size(['a', 'b']), size(null));
```
## A tag that tells them apart
Give each member of a union a field with a fixed value. One look at the tag, and the compiler knows the rest. This is a **discriminated union**, and it is the most useful idea in TypeScript.
```ts Loading, success, failure
type State =
  | { status: 'loading' }
  | { status: 'done'; teas: string[] }
  | { status: 'failed'; reason: string };

function show(state: State): string {
  switch (state.status) {
    case 'loading': return 'Please wait';
    case 'done': return state.teas.join(', ');     // teas exists only here
    case 'failed': return `Sorry: ${state.reason}`;
  }
}
console.log(show({ status: 'done', teas: ['Chai', 'Green'] }));
console.log(show({ status: 'failed', reason: 'offline' }));
```
A state such as “loading and failed at the same time” can’t even be written down.
Add a last case that accepts only `never`, and the compiler reminds you when somebody adds a new member:
```ts Nothing forgotten
type Payment = { kind: 'cash' } | { kind: 'card'; last4: string } | { kind: 'upi'; id: string };
function text(p: Payment): string {
  if (p.kind === 'cash') return 'Cash';
  if (p.kind === 'card') return `Card ${p.last4}`;
  const rest: never = p;                          // upi is still possible here
  return rest;
}
console.log(text({ kind: 'cash' }));
```
## Practice
```task area | Two shapes | medium | ts
Write the type `Shape`: either a circle, `{ kind: 'circle', radius }`, or a box, `{ kind: 'box', width, height }`. Then finish `area`. Use 3 for pi, to keep it simple.
hint: type Shape = { kind: 'circle'; radius: number } | { kind: 'box'; … }. In area, look at shape.kind first.
after: Because of the tag, a circle with a width is refused before the program runs.
test: check('circle', area({ kind: 'circle', radius: 2 }), 12); check('box', area({ kind: 'box', width: 2, height: 5 }), 10);
test: () => {
test: // @ts-expect-error
test: area({ kind: 'circle', width: 2 });
test: // @ts-expect-error
test: area({ kind: 'star', radius: 2 });
test: };
start:
type Shape = any;

function area(shape: Shape): number {
  // your code
}
sol:
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'box'; width: number; height: number };

function area(shape: Shape): number {
  if (shape.kind === 'circle') return 3 * shape.radius ** 2;
  return shape.width * shape.height;
}
```
```task guard | Your own check | medium | ts
Write a **type guard** `isTea(x)`: true if `x` is an object with a `name` that is text and a `price` that is a number. After the check, the compiler must know that it is a `Tea`.
hint: The result type is `x is Tea`. Check typeof x === 'object' && x !== null, then 'name' in x && typeof x.name === 'string', and the same for price.
after: This is how data from outside becomes safe. `as Tea` would only silence the compiler.
test: check('good', isTea({ name: 'Chai', price: 20 }), true); check('price is text', isTea({ name: 'Chai', price: '20' }), false); check('null', isTea(null), false); check('text', isTea('tea'), false);
test: const data: unknown = { name: 'Chai', price: 20 }; if (isTea(data)) { const price: number = data.price; }
start:
interface Tea { name: string; price: number }

function isTea(x: unknown) {
  return false;
}
sol:
interface Tea { name: string; price: number }

function isTea(x: unknown): x is Tea {
  return typeof x === 'object' && x !== null
    && 'name' in x && typeof x.name === 'string'
    && 'price' in x && typeof x.price === 'number';
}
```
```quiz A value has the type `string | number`. What may you call on it at once?
* value.toString() | Right. Both have it. For anything else, check first.
- value.toUpperCase() | Only text has that.
- value.toFixed(2) | Only numbers have that.
```
?* What is the difference between interface and type?
Both describe the shape of an object. An `interface` can be extended and is merged if you declare it twice. A `type` can also name unions, tuples and types made from others. Many teams use `interface` for objects and `type` for everything else.
?* What are union and intersection types?
`A | B` is one or the other, so you may use only what both share until you narrow. `A & B` is both at once, so it has everything from both.
?* What is a discriminated union?
A union whose members share a tag field with a fixed value, such as `status: 'done'`. Checking the tag tells the compiler which one it is. It suits loading states, API results and Redux actions.
?* What is a type guard?
A check that narrows a type: `typeof`, `instanceof`, `in`, comparing a tag, or your own function that returns `x is Tea`.
? What does structural typing mean?
Types fit if the shapes fit. The name and the class don’t matter. In Java or C#, you must say `implements`; in TypeScript, having the right fields is enough.
? What does strictNullChecks do?
`null` and `undefined` no longer fit into every type. If something can be missing, the type says so, and you must handle it with `?.`, `??` or an `if`. It is part of `strict`.
?+ How do you make sure that a switch covers every case?
Give the function a result type, so that a missing case is an error. Or put the value into a variable of type `never` in the last branch: that only compiles when nothing is left.
