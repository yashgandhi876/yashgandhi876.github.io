= Types are the rules inside your house. At the front door somebody still has to look at who comes in. Data from a server, a form or a file has no types until you check it.
## Check at the door
```ts A cast is a promise, a check is proof
interface Rate { code: string; value: number }
const text = '{"code": "USD", "value": "84.5"}';          // value is text here!

const hoped = JSON.parse(text) as Rate;                   // the compiler believes you
console.log(typeof hoped.value);

function toRate(x: unknown): Rate {
  if (typeof x === 'object' && x !== null && 'code' in x && 'value' in x
    && typeof x.code === 'string' && typeof x.value === 'number') return { code: x.code, value: x.value };
  throw new TypeError('This is not a rate');
}
try { toRate(JSON.parse(text)); } catch (error) { console.log(String(error)); }
```
For bigger shapes, a library such as **Zod** or Valibot lets you describe the data once and gives you both the check and the type.
! `as` and `!` (the “not null, I promise” mark) switch the compiler off for that spot. Each one is a place where a real error can hide. Look for them in a review.
## Functions that wait, and functions with this
```ts Types for async code and callbacks
interface Tea { name: string; price: number }
type Load = (name: string) => Promise<Tea>;

const load: Load = async name => ({ name, price: 20 });
async function total(names: string[], load: Load): Promise<number> {
  const teas = await Promise.all(names.map(load));       // Tea[]
  return teas.reduce((sum, tea) => sum + tea.price, 0);
}
console.log(await total(['Chai', 'Green'], load));
const forgot: number = total(['Chai'], load);
```
The last line shows a very common mistake: the `await` is missing.
In a class, `private`, `protected` and `readonly` are checked by the compiler only. A `#name` field is really private, also while the program runs.
## The settings that matter
| In `tsconfig.json` | What it does |
|---|---|
| `strict` | Turns on all the important checks. Never switch it off in new code. |
| `noUncheckedIndexedAccess` | `list[0]` may be undefined, and you must handle it |
| `target`, `lib` | Which JavaScript comes out, and which built-in features you may use |
| `module`, `moduleResolution` | How imports are written and found |
| `noEmit` | Only check. Another tool, such as Vite, makes the JavaScript. |
| `skipLibCheck` | Don’t check the type files of libraries: faster |
Files that end in `.d.ts` contain only types. They describe JavaScript that was written without them. Many come from packages such as `@types/node`.
Node.js can run a `.ts` file directly. It only removes the types and doesn’t check them, so you still run `tsc --noEmit` before you publish.
## Moving an old project
1. Allow both: `allowJs`, so that `.js` and `.ts` files live side by side.
2. Rename one file at a time, starting with small helpers that others use.
3. Use `unknown` where you don’t know the type yet, and write down each `any` that you leave.
4. Turn on `strict` early. Later it hurts more.
## Practice
```task checked | From text to a safe list | hard | ts
`readTeas(text)` reads JSON. If it is a list, give back only the entries that are a `Tea`. For anything else, also for broken JSON, give an empty list. Don’t use `any` or `as`.
hint: JSON.parse gives any, so put it into a variable of type unknown. Then Array.isArray, then filter with a type guard.
after: filter with a guard changes the type: from unknown[] to Tea[].
test: check('keeps the good ones', readTeas('[{"name":"Chai","price":20},{"name":5},null]'), [{ name: 'Chai', price: 20 }]); check('not a list', readTeas('{"name":"Chai"}'), []); check('broken', readTeas('[{'), []); const teas: Tea[] = readTeas('[]');
start:
interface Tea { name: string; price: number }

function readTeas(text: string): Tea[] {
  return JSON.parse(text);
}
sol:
interface Tea { name: string; price: number }

const isTea = (x: unknown): x is Tea => typeof x === 'object' && x !== null
  && 'name' in x && typeof x.name === 'string'
  && 'price' in x && typeof x.price === 'number';

function readTeas(text: string): Tea[] {
  try {
    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? data.filter(isTea) : [];
  } catch {
    return [];
  }
}
```
```quiz `const user = (await response.json()) as User;` What is wrong?
* Nothing checks that the data really is a User | Right. If the server changes, the error shows up somewhere far away.
- as is not allowed here | It compiles. That is why it is dangerous.
- json() gives a User already | It gives any.
```
?* How do you type data from an API?
Treat it as `unknown` and check it once, where it comes in: with a type guard, or with a schema library that gives you the type too. Inside the program you can then trust the types.
?* What does strict do in tsconfig?
It turns on a group of checks. The most important are `strictNullChecks` (missing values must be handled) and `noImplicitAny` (no parameter without a type). It has been the default since TypeScript 6.
? What is a .d.ts file?
A file with only types, no code. It describes a JavaScript library to the compiler. Libraries ship their own, or you install them from `@types/…`.
? How would you move a JavaScript project to TypeScript?
Step by step. Allow JavaScript files, rename small helper files first, add types where modules meet, and turn on `strict` early. Keep shipping in between. Don’t stop everything for a big rewrite.
? What is the difference between private and #private?
`private` is a rule of the compiler and is gone when the program runs. `#name` is part of JavaScript, so nobody outside the class can read it, ever.
?+ How do you type a React component?
As a function whose props have a type: `function Tea({ name, price }: { name: string; price: number })`. State usually needs nothing: `useState(0)` is a number. Give a type when the first value doesn’t say enough: `useState<Tea | null>(null)`.
