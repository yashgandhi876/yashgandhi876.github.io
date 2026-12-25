= JavaScript tries to be helpful. When two types don’t match, it converts one of them. This is called **coercion**, and it causes many surprises.
## When types meet
```js Plus joins text, the others count
console.log('5' + 3);   // one side is text, so + joins
console.log('5' - 3);   // minus only knows numbers
console.log('5' * '2');
console.log(true + 1);
console.log(Number(''), Number(' 12 '), Number('12px'));
console.log(parseInt('12px', 10));
```
## == and ===
`===` asks: same type and same value? `==` converts first and asks afterwards. Play with both:
@demo equal
> Use `===` always. The one handy exception is `value == null`, which is true for `null` and `undefined` and nothing else.
## True, false and “or else”
In an `if`, every value counts as true or false. Only these are **falsy**: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else is **truthy**, even `[]`, `{}` and `'0'`.
```js Three ways to say “or else”
const settings = { volume: 0, title: '' };
console.log(settings.volume || 50);   // || throws away 0, which is wrong here
console.log(settings.volume ?? 50);   // ?? only replaces null and undefined
console.log(settings.owner?.name);   // ?. stops instead of crashing
console.log(settings.title && 'has a title');   // the empty text itself: && gives back the first falsy value
```
~ `==` compares after converting types, `===` compares without converting. I use `===`, and `??` instead of `||` when 0 or empty text is a valid value.
## Practice
```quiz Which of these is truthy?
* '0' | Right. It is text with one character, so it isn’t empty.
- 0 | The number zero is falsy.
- '' | Empty text is falsy.
- NaN | NaN is falsy.
```
```task volume | A safe default | easy
Repair `volumeOf(settings)`. It should give the volume, or 50 if none was set. A volume of 0 is allowed, and `settings` may be missing.
hint: || throws 0 away. Which operator replaces only null and undefined? And ?. helps when settings is missing.
after: `??` asks “is there a value?”, `||` asks “is the value truthy?”.
test: check('a normal value', volumeOf({ volume: 30 }), 30); check('0 is allowed', volumeOf({ volume: 0 }), 0); check('not set', volumeOf({}), 50); check('no settings at all', volumeOf(undefined), 50)
start:
function volumeOf(settings) {
  return settings.volume || 50;
}
sol:
function volumeOf(settings) {
  return settings?.volume ?? 50;
}
```
```task number | Is it a real number? | medium
A form gives you text. `readNumber(text)` gives the number, or `null` if the text isn’t one. Empty text and `'12px'` are not numbers.
hint: Number('') is 0, so rule out empty text first. Then look for NaN with Number.isNaN.
after: Convert at the edge of your program, once, and work with real numbers inside.
test: check('a number', readNumber(' 12.5 '), 12.5); check('zero', readNumber('0'), 0); check('empty', readNumber('  '), null); check('12px', readNumber('12px'), null)
start:
function readNumber(text) {
  // your code
}
sol:
function readNumber(text) {
  if (text.trim() === '') return null;
  const n = Number(text);
  return Number.isNaN(n) ? null : n;
}
```
?* What is the difference between == and ===?
`===` checks type and value. `==` first converts the types, which gives surprises such as `0 == ''` being true. Use `===`. The usual exception is `x == null`, which means null or undefined.
? What is type coercion?
JavaScript changing a value’s type for you. `'5' + 3` is `'53'` because `+` joins when one side is text, but `'5' - 3` is 2. Convert on purpose with `Number()`, `String()` and `Boolean()` so that readers can see it.
?* Which values are falsy?
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined` and `NaN`. Everything else is truthy, including `[]`, `{}` and `'0'`.
? What is the difference between || and ???
`||` takes the right side for any falsy value, so it also replaces `0` and `''`. `??` takes the right side only for `null` and `undefined`. Use `??` for defaults.
? What does optional chaining do?
`user?.address?.city` stops and gives `undefined` if something before `?.` is null or undefined, instead of throwing. It also works for calls, `save?.()`, and keys, `list?.[0]`. Don’t use it to hide values that should always be there.
?+ Why is [] == ![] true?
`![]` is `false`, because an array is truthy. Then `==` turns both sides into numbers: `[]` becomes `''` and then 0, and `false` becomes 0. Nobody writes this on purpose; the interviewer wants to hear the steps.
