## Eight types
Every value has a **type**. Seven types are simple values, called **primitives**. Everything else is an **object**, and that includes arrays and functions.
| Type | Example | Use it for |
|---|---|---|
| string | `'tea'` | Text |
| number | `42`, `3.5` | All ordinary numbers, with or without decimals |
| boolean | `true` | Yes or no |
| undefined | `undefined` | Nothing was set yet |
| null | `null` | Empty on purpose |
| bigint | `10n` | Whole numbers of any size |
| symbol | `Symbol('id')` | A name that can never clash with another |
| object | `{ }`, `[ ]`, `() => 1` | Everything else |
```js Ask a value for its type
console.log(typeof 'tea');
console.log(typeof 42);
console.log(typeof undefined);
console.log(typeof null);   // a very old bug that can never be fixed
console.log(typeof [1, 2]);
console.log(Array.isArray([1]));   // the right way to spot an array
console.log(typeof console.log);
```
= **Undefined or null?** Imagine a form. `undefined` is a box nobody has filled in. `null` is a box where somebody wrote “none”.
## Numbers
Numbers are stored in binary, and some decimals don’t fit exactly, just as 1/3 doesn’t fit in 0.333.
```js Numbers have limits
console.log(0.1 + 0.2);
console.log(0.1 + 0.2 === 0.3);
console.log((0.1 + 0.2).toFixed(2));   // this is text now
console.log(Number.MAX_SAFE_INTEGER);
console.log(1 / 0, -1 / 0);
console.log(Number('abc'), typeof NaN);   // NaN means "not a valid number"
```
! For money, count the smallest unit: 1999 paise, not 19.99 rupees. Whole numbers are exact.
## Text
Strings can’t be changed. Every method gives you a new string.
```js Working with text
const name = '  Masala Chai ';
console.log(name.trim().toUpperCase());
console.log(name.trim().slice(0, 6));
console.log(name.includes('Chai'));
console.log('a-b-c'.split('-'));
console.log('7'.padStart(3, '0'), 'ab'.at(-1));
```
## Practice
```quiz What does typeof null give?
* 'object' | Right. It is a bug from 1995 that would break too many pages if it were fixed. Test with `value === null`.
- 'null' | That would make sense, but it isn’t so.
- 'undefined' | undefined is a type of its own.
```
```task paise | Rupees to paise | easy
`toPaise(text)` turns an amount in rupees, such as `'19.99'`, into whole paise.
hint: Number(text) * 100 is not always whole: 19.99 * 100 is 1998.9999999999998. Math.round repairs it.
after: Store money as a whole number of the smallest unit, and format it only when you show it.
test: check('19.99', toPaise('19.99'), 1999); check('whole rupees', toPaise('5'), 500); check('spaces around it', toPaise(' 0.07 '), 7)
start:
function toPaise(text) {
  // '19.99' gives 1999
}
sol:
function toPaise(text) {
  return Math.round(Number(text) * 100);
}
```
```task initials | First letters | easy
`initials(name)` gives the first letter of each word, in capitals. There may be extra spaces.
hint: trim, then split(/\s+/). Then take the first letter of each word and join them.
after: The pattern \s+ means “one or more spaces”.
test: check('two words', initials('asha rao'), 'AR'); check('extra spaces', initials('  mary  ann lee '), 'MAL'); check('one word', initials('Ben'), 'B')
start:
function initials(name) {
  // 'asha rao' gives 'AR'
}
sol:
function initials(name) {
  return name.trim().split(/\s+/).map(word => word[0].toUpperCase()).join('');
}
```
?* What data types does JavaScript have?
Seven primitives: string, number, boolean, undefined, null, bigint and symbol. Everything else is an object, including arrays, functions and dates. Primitives are compared by value, objects by address.
?* What is the difference between null, undefined and undeclared?
`undefined`: the variable exists but has no value yet. `null`: somebody set it to “empty” on purpose. Undeclared: the name doesn’t exist, and reading it throws a ReferenceError. `typeof` on an undeclared name is safe and gives `'undefined'`.
?* Why is 0.1 + 0.2 not equal to 0.3?
Numbers are stored in binary with 64 bits, and 0.1 and 0.2 don’t fit exactly. The tiny errors add up to 0.30000000000000004. For money, count paise or cents as whole numbers. For other cases, check that the difference is very small.
? How do you check for NaN?
`Number.isNaN(x)`. NaN is the only value that is not equal to itself, so `x === NaN` is always false. The older `isNaN(x)` converts first, so `isNaN('abc')` is true even though it is only text.
? How do you check that something is an array?
`Array.isArray(x)`. `typeof []` gives `'object'`, and `instanceof Array` can fail for arrays that come from another frame.
? What are template literals and tagged templates?
Text in backticks, with `${ }` for values and real line breaks. A tag is a function placed in front, which receives the text parts and the values separately. Libraries use it for CSS or for safe SQL.
? When do you need BigInt?
For whole numbers above `Number.MAX_SAFE_INTEGER` (about 9 quadrillion), for example large database ids. You can’t mix BigInt and number in one sum, and `JSON.stringify` can’t write it.
