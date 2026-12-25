= A primitive is like a number written on paper: copy it, and you have two separate papers. An object is like a house. A variable holds only its **address**. Copy the variable, and you have two notes with the same address, not two houses.
## Two names, one object
```js Same address, same house
const a = { city: 'Pune' };
const b = a;
b.city = 'Goa';
console.log(a.city);   // one house, two notes
console.log({ x: 1 } === { x: 1 });   // two houses that look alike
function move(person) { person.city = 'Delhi'; person = { city: 'Nowhere' }; }
move(a);
console.log(a.city);   // the function got a copy of the address
```
## Shallow and deep copies
A **shallow copy** makes a new outer object, but objects inside it are still shared. A **deep copy** copies everything.
@demo copy
| Way to copy | Depth | Mind this |
|---|---|---|
| `{ ...user }`, `[...list]` | Shallow | Inner objects are shared |
| `structuredClone(user)` | Deep | Handles dates, maps and loops. Fails on functions, and loses the class |
| `JSON.parse(JSON.stringify(user))` | Deep | Dates become text; `undefined` and functions disappear |
## Taking apart, putting together
```js Taking objects apart and putting them together
const user = { name: 'Asha', address: { city: 'Pune' }, role: 'admin' };
const { name, address: { city }, phone = 'none', ...rest } = user;   // destructuring
console.log(name, city, phone, rest);
const key = 'role';
console.log(user[key], Object.keys(user));
console.log({ ...user, role: 'guest' }.role);   // the later one wins
console.log('role' in user, Object.hasOwn(user, 'toString'));
delete user.role;
console.log(user.role);
```
## Getters and hidden settings
```js Getters, setters and hidden settings
const bill = {
  net: 100,
  get total() { return this.net * 1.05; },          // read it like a property
  set total(value) { this.net = value / 1.05; },
};
bill.total = 210;
console.log(bill.net, bill.total);
Object.defineProperty(bill, 'id', { value: 7, enumerable: false, writable: false });
console.log(bill.id, Object.keys(bill));
```
## Practice
```quiz `const copy = { ...user }; copy.address.city = 'Goa';` Does user change?
* Yes, user.address.city is Goa too | Right. Spread copies one level. The address is shared.
- No, copy is a new object | The outer object is new, but not the address inside.
- It throws an error | Nothing is frozen here.
```
```task move | Change without changing | easy
`moveTo(user, city)` gives back a new user with the new city. The old user, and its address, must stay as they were.
hint: Spread the user, and inside it spread the address: { ...user, address: { ...user.address, city } }.
after: React and Redux need exactly this: copy each level on the way to the change.
test: const u = { name: 'Asha', address: { city: 'Pune', zip: '411' } }; const v = moveTo(u, 'Goa'); check('the new one', v, { name: 'Asha', address: { city: 'Goa', zip: '411' } }); check('the old one', u.address.city, 'Pune')
start:
function moveTo(user, city) {
  user.address.city = city;
  return user;
}
sol:
function moveTo(user, city) {
  return { ...user, address: { ...user.address, city } };
}
```
```task equal | Deep equal | hard
Write `deepEqual(a, b)` for simple values, lists and plain objects. NaN equals NaN. The order of the keys doesn’t matter. A list never equals an object.
hint: Object.is first. Then rule out everything that isn’t two objects. Then compare the number of keys, and each key in turn.
test: check('nested objects', deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true); check('a small difference', deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }), false); check('the key order doesn’t matter', deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }), true); check('an extra key', deepEqual({ a: 1 }, { a: 1, b: 2 }), false); check('null and an object', deepEqual(null, {}), false); check('a list and an object', deepEqual([], {}), false); check('NaN', deepEqual(NaN, NaN), true); check('undefined is not the same as missing', deepEqual({ a: undefined }, { b: 1 }), false);
start:
function deepEqual(a, b) {
  // your code here
}
sol:
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(key => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
}
```
```task clone | Deep clone | hard
Write `deepClone(value)` for simple values, lists, plain objects and dates. It must also survive an object that contains itself. Don’t use structuredClone or JSON.
hint: Keep a Map from each original to its copy. Put the copy into the Map before you go into its fields.
test: const a = { n: 1, list: [1, { x: 2 }], none: null }; const b = deepClone(a); check('the same content', b, a); b.list[1].x = 9; check('nothing is shared', a.list[1].x, 2); check('a list stays a list', Array.isArray(deepClone([1])), true); const d = new Date(5), e = deepClone({ d }).d; check('dates are copied', [e instanceof Date, e?.getTime?.(), e !== d], [true, 5, true]); const me = { name: 'x' }; me.self = me; const c = deepClone(me); check('survives a circle', c.self === c && c !== me, true);
start:
function deepClone(value, seen = new Map()) {
  // your code here
}
sol:
function deepClone(value, seen = new Map()) {
  if (typeof value !== 'object' || value === null) return value;
  if (value instanceof Date) return new Date(value);
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) copy[key] = deepClone(value[key], seen);
  return copy;
}
```
?* What is the difference between a shallow and a deep copy?
A shallow copy, `{ ...obj }`, makes a new outer object but shares the inner ones. A deep copy, `structuredClone(obj)`, copies every level. `structuredClone` can’t copy functions, and objects of your own classes lose their class.
?* Is JavaScript pass-by-value or pass-by-reference?
Always by value, but for an object that value is its address. So a function can change your object, but giving its parameter a new object doesn’t affect yours.
? What is the difference between Object.freeze and const?
`const` protects the name: you can’t point it at something else. `Object.freeze` protects the object: you can’t add, change or remove its fields. Freeze is shallow, so inner objects can still change. `Object.seal` allows changes but no new or removed fields.
? How do you compare two objects?
`===` only tells you whether they are the same object. To compare the content, check the keys and values one by one, going into inner objects. `JSON.stringify` works only when the key order is the same and there are no dates, functions or undefined.
? How do you check whether an object has a key?
`Object.hasOwn(obj, 'key')` for its own keys. `'key' in obj` also looks up the prototype chain. `obj.key !== undefined` is wrong when the value itself is undefined.
? What are getters, setters and property descriptors?
A getter and a setter are functions that you use like a property. A descriptor holds a property’s hidden settings: `writable`, `enumerable` (does it show up in loops) and `configurable` (may it be removed or redefined).
