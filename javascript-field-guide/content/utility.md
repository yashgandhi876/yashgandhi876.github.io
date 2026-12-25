= You don’t draw a new map for every trip. You take the one you have and mark it up. TypeScript can make a new type out of an old one, so a field is described in only one place.
## The ready-made ones
```ts One type, four uses
interface User { id: number; name: string; email: string; password: string }

type PublicUser = Omit<User, 'password'>;                  // everything but the password
type Login = Pick<User, 'email' | 'password'>;             // only these two
type Change = Partial<Omit<User, 'id'>>;                   // any of the rest, all optional
type ByName = Record<string, PublicUser>;                  // an object used as a lookup

const asha: PublicUser = { id: 1, name: 'Asha', email: 'asha@example.com' };
const change: Change = { name: 'Asha R' };
const users: ByName = { asha: { ...asha, ...change } };
console.log(users.asha.name);
const wrong: PublicUser = { ...asha, password: 'secret' };
```
If somebody adds a field to `User`, all four know it.
| Tool | Gives you |
|---|---|
| `Partial<T>`, `Required<T>` | all fields optional, or none |
| `Readonly<T>` | no field can be changed |
| `Pick<T, K>`, `Omit<T, K>` | only these fields, or all but these |
| `Record<K, V>` | an object with keys K and values V |
| `Exclude<U, X>`, `NonNullable<T>` | a union without some members, or without null and undefined |
| `ReturnType<typeof fn>`, `Parameters<typeof fn>` | what a function gives back, or takes |
| `Awaited<P>` | what comes out of a promise |
## Types from values
Often a list or an object exists already. `typeof` takes its type, and `as const` keeps the exact values.
```ts The list is the source
const SIZES = ['small', 'medium', 'large'] as const;
type Size = (typeof SIZES)[number];             // 'small' | 'medium' | 'large'

const PRICE = { small: 15, medium: 20, large: 30 } satisfies Record<Size, number>;
const price = (size: Size) => PRICE[size];
console.log(SIZES.length, price('large'));
price('huge');
```
**satisfies** checks a value against a type but keeps what the compiler knows about the value. If you forget `large` in `PRICE`, you get an error there.
> A union of texts with `as const` does the job of an `enum`, needs no extra code and works everywhere. That is why many teams don’t use `enum` any more.
## Build your own
A **mapped type** walks over the fields of a type. A **conditional type** chooses, like `? :` for types. The ready-made tools are written with these two.
```ts How Partial and friends are made
type MyPartial<T> = { [K in keyof T]?: T[K] };
type Flags<T> = { [K in keyof T]: boolean };
type ItemOf<T> = T extends (infer Item)[] ? Item : never;    // look inside a list

interface Tea { name: string; price: number }
const touched: Flags<Tea> = { name: true, price: false };
const draft: MyPartial<Tea> = { name: 'Chai' };
const item: ItemOf<Tea[]> = { name: 'Green', price: 35 };
console.log(touched, draft, item.name);
```
## Practice
```task patch | A safe update | medium | ts
Finish the types of `update(user, change)`. `change` may have any of the fields except `id`. The result is a full `User`.
hint: change: Partial<Omit<User, 'id'>>
after: The type of a PATCH request usually looks exactly like this.
test: const u: User = { id: 1, name: 'Asha', email: 'a@example.com' }; const v: User = update(u, { name: 'Asha R' }); check('changed', v, { id: 1, name: 'Asha R', email: 'a@example.com' }); check('the old one stays', u.name, 'Asha');
test: () => {
test: // @ts-expect-error
test: update(u, { id: 2 });
test: // @ts-expect-error
test: update(u, { nme: 'x' });
test: };
start:
interface User { id: number; name: string; email: string }

function update(user: User, change: object): User {
  return { ...user, ...change };
}
sol:
interface User { id: number; name: string; email: string }

function update(user: User, change: Partial<Omit<User, 'id'>>): User {
  return { ...user, ...change };
}
```
```task handlers | A handler for each event | hard | ts
`Events` says which data belongs to which event. Write the type `Handlers`: an object that may have, for each event, a function that takes the data of that event.
hint: A mapped type: { [K in keyof Events]?: (data: Events[K]) => void }
after: Add an event to Events, and Handlers and emit know it at once.
test: const got: unknown[] = []; const h: Handlers = { login: data => got.push(data.name), logout: data => got.push(data.after) }; emit(h, 'login', { name: 'Asha' }); emit(h, 'logout', { after: 5 }); emit({}, 'login', { name: 'x' }); check('handlers run', got, ['Asha', 5]);
test: () => {
test: // @ts-expect-error
test: const wrong: Handlers = { login: data => data.after };
test: // @ts-expect-error
test: const unknownEvent: Handlers = { signup: () => {} };
test: };
start:
interface Events { login: { name: string }; logout: { after: number } }

type Handlers = any;

function emit<K extends keyof Events>(handlers: Handlers, name: K, data: Events[K]) {
  handlers[name]?.(data);
}
sol:
interface Events { login: { name: string }; logout: { after: number } }

type Handlers = { [K in keyof Events]?: (data: Events[K]) => void };

function emit<K extends keyof Events>(handlers: Handlers, name: K, data: Events[K]) {
  handlers[name]?.(data);
}
```
```quiz You need the User type without the password, for the page. Best is …
* Omit<User, 'password'> | Right. When User gets a new field, this type gets it too.
- A second interface with the same fields | It works today, and someday the two are different.
- User, and nobody reads the password | Then the compiler lets the password travel to the page.
```
?* Which utility types do you use, and for what?
`Partial` for updates, `Pick` and `Omit` for public versions of a type, `Record` for lookups, `ReturnType` and `Awaited` to reuse what a function gives back. Say one real use from your project.
? enum or a union of texts?
A union such as `'paid' | 'failed'` leaves no code behind and reads well in logs. An `enum` makes a real object when the program runs, and tools that only remove types can’t handle it. Most new code uses unions, or a constant object with `as const`.
? What is the difference between `as` and `satisfies`?
`as` tells the compiler to believe you, even if you are wrong. `satisfies` makes it check, and keeps the exact type of the value. Prefer `satisfies`, or a normal type label.
?+ What are mapped and conditional types?
A mapped type makes a new object type by walking over keys: `{ [K in keyof T]?: T[K] }` is Partial. A conditional type chooses: `T extends string ? A : B`. With `infer` it can pull a type out, for example the item type of a list.
