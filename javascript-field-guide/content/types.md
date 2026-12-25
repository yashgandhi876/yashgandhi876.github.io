= JavaScript finds a mistake when it falls over it, perhaps next month, on a customer’s phone. TypeScript reads your code first, like a spell checker, and underlines the mistake while you type.
You write JavaScript and add labels that say what each thing is. The compiler checks that everything fits. Then the labels are taken away, and what runs is plain JavaScript.
The boxes in these chapters use the **real TypeScript compiler**. It loads the first time you press Run (about 1 MB).
## The compiler finds it first
```ts Two mistakes before the program runs
const price: number = 20;
const total = price * 3;
console.log(total.toUpperCase());

function label(name: string, cups: number) {
  return `${name}: ${cups}`;
}
label('Asha');
```
The error messages come first, then the program runs anyway and fails at the first mistake. In a real project you stop at the messages.
> Types help people too. A reader sees at once what a function wants and gives back, and the editor can suggest the right names.
## You write less than you think
TypeScript works out most types alone. This is called **inference**. Write types where something enters a function, and let the compiler find the rest.
```ts What the compiler knows by itself
const shop = 'Tea House';                    // the type is 'Tea House': a const can't change
let cups = 3;                                // number
const teas = ['Chai', 'Green'];              // string[]
const lengths = teas.map(tea => tea.length); // number[]
cups = 'three';
console.log(shop, cups, lengths);
```
| You write | It means |
|---|---|
| `string`, `number`, `boolean` | the simple types, always in small letters |
| `string[]` or `Array<string>` | a list of text |
| `[string, number]` | a tuple: exactly two places, each with its own type |
| `(n: number) => string` | a function |
| `void` | the function gives back nothing that you should use |
| `name?: string` | may be missing |
## any, unknown and never
| Type | What may go in | What you may do with it |
|---|---|---|
| `any` | everything | everything: the compiler looks away |
| `unknown` | everything | nothing, until you have checked what it is |
| `never` | nothing | it can’t happen |
`any` is a parcel with a note “trust me”. `unknown` is a closed parcel: look inside first.
```ts any hides the mistake, unknown shows it
const loose: any = JSON.parse('{"price": 20}');
console.log(loose.prise);              // a typing mistake, and nobody complains

const careful: unknown = JSON.parse('{"price": 20}');
console.log(careful.price);
```
! One `any` spreads: everything you take out of it is `any` too. Turn on `strict`, which also refuses parameters without a type. Since TypeScript 6 it is on by default.
## Practice
```task firsttypes | Add the types | easy | ts
Add types so that the compiler is happy: `items` is a list of text, `price` is a number, and `currency` is text that may be left out.
hint: items: string[], price: number, currency = '₹'. A default value makes the parameter optional and gives it its type.
after: You didn’t have to write the type of the result. The compiler found string by itself.
test: check('works', bill(['chai', 'green'], 20), '2 × ₹20 = ₹40'); check('another currency', bill(['chai'], 2, '$'), '1 × $2 = $2'); const text: string = bill([], 1);
test: () => {
test: // @ts-expect-error
test: bill('chai', 20);
test: // @ts-expect-error
test: bill(['chai'], '20');
test: };
start:
function bill(items, price, currency = '₹') {
  return `${items.length} × ${currency}${price} = ${currency}${items.length * price}`;
}
sol:
function bill(items: string[], price: number, currency = '₹') {
  return `${items.length} × ${currency}${price} = ${currency}${items.length * price}`;
}
```
```quiz An API sends a price as text, but your type says number. When does TypeScript notice?
* Never: the types are gone when the program runs | Right. Data from outside needs a check in your code.
- When the answer arrives | No types exist at that time.
- When you compile | The compiler can’t see what a server will send.
```
?* What is TypeScript, and why use it?
JavaScript with types that are checked before the code runs. It catches typing mistakes and wrong arguments early, makes big changes safer, and lets the editor help you. The price is a build step and some time to learn it.
?* What is the difference between any, unknown and never?
`any` switches checking off. `unknown` accepts everything, but you must narrow it before you use it. `never` has no values: a function that always throws, or a case that is already ruled out.
?* Does TypeScript check types while the program runs?
No. The types are removed. Check data from outside with your own guard or with a library such as Zod.
? What is type inference?
The compiler works out a type from the value: `let n = 3` is a number. Write types for parameters and for things that others use; leave the rest to inference.
?+ Why did TypeScript get a new compiler?
TypeScript 7 (2026) is a rewrite in Go. It runs as a native program and uses several cores, so big projects are checked many times faster. The language stayed the same; version 6 was the last one written in TypeScript itself.
