= Before the café opens, someone tastes the soup, tries each key, and once a week plays a guest from the door to the bill. Many quick checks of small things, some of the parts together, few of the whole.
## Built in
Since Node 20 you don't need a package. `node --test` finds files such as `price.test.js` and runs them.
```node test and assert
import { test } from 'node:test';
import assert from 'node:assert/strict';

const total = (list) => list.reduce((s, x) => s + x.price * x.cups, 0);

test('adds price times cups', () => {
  assert.equal(total([{ price: 120, cups: 2 }, { price: 80, cups: 1 }]), 320);
});
test('an empty order costs nothing', () => {
  assert.equal(total([]), 0);
});
test('this one is wrong on purpose', () => {
  assert.equal(total([{ price: 10, cups: 1 }]), 11);
});
```
Take `node:assert/strict`. In the older form `assert.equal(1, '1')` is fine. Jest and Vitest do the same work with other words (`expect(x).toBe(y)`).
| You check | With |
|---|---|
| a simple value | `assert.equal(a, b)` |
| objects and lists | `assert.deepEqual(a, b)` |
| that a function throws | `assert.throws(() => f(), /sold out/)` |
| that a promise fails | `await assert.rejects(f(), /sold out/)` |
@fig pyramid
## Stand-ins
A test of your order rule should not send a real mail. Give the function a **mock**: it does nothing, but remembers its calls.
```node The mail is not sent, but counted
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

async function order(tea, sendMail) {
  if (!tea) throw new Error('which tea?');
  await sendMail('shop@example.com', `1 × ${tea}`);
  return 'ordered';
}

test('sends one mail', async () => {
  const sendMail = mock.fn(async () => {});
  assert.equal(await order('Masala', sendMail), 'ordered');
  assert.equal(sendMail.mock.callCount(), 1);
  assert.equal(sendMail.mock.calls[0].arguments[1], '1 × Masala');
});
test('sends nothing without a tea', async () => {
  const sendMail = mock.fn();
  await assert.rejects(order('', sendMail), /which tea/);
  assert.equal(sendMail.mock.callCount(), 0);
});
```
This is only this easy because `sendMail` comes from outside. Code that is hard to test often does too much in one place.
! Don't replace everything. A test in which all parts are stand-ins only proves that the stand-ins work.
## Test the whole door
The most useful tests of an API go through HTTP: start the app, ask, and look at the answer. For this keep **app** and **listen** apart: `app.js` exports the app, `server.js` starts it.
```node A test through the front door
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

function makeApp(teas) {
  const app = express();
  app.get('/teas/:id', (req, res) => {
    const tea = teas[req.params.id];
    tea ? res.json(tea) : res.status(404).json({ error: 'no such tea' });
  });
  return app;
}

let server, url;
before(() => new Promise(ok => {
  server = makeApp({ 1: { name: 'Masala' } }).listen(0, ok);     // 0: any free port
}));
before(() => { url = `http://localhost:${server.address().port}`; });
after(() => server.close());

test('gives a tea', async () => {
  const res = await fetch(url + '/teas/1');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { name: 'Masala' });
});
test('says 404', async () => {
  assert.equal((await fetch(url + '/teas/2')).status, 404);
});
```
The package `supertest` saves the start and stop: `await request(app).get('/teas/1').expect(200)`.
**And the database?** Best use a real one, in a container, that starts empty for the tests. A stand-in doesn't know your SQL mistakes. Clean up between the tests, so that each one can run alone.
## What makes a good test
- It checks **what** comes out, not **how** it was done.
- Its name says what is promised: “says 404 for an unknown tea”.
- It fails if you break the code. Try it once.
- It doesn't depend on others, on the time of day, or on the network.
```task t1 | Write tests for `discount(price, code)`. Good tests pass here, and at least one fails when the function has a bug. We try three bugs.
hint: The rules: TEA10 takes 10% off, an unknown code changes nothing, a price below 0 throws.
test: const r = await results(); ok(r.length >= 3, `You have ${r.length} so far. Write at least three tests.`); ok(r.every(t => t.ok), 'A test fails although the function is right.')
test: ok(await withBug('price * 0.9', 'price * 0.8'), 'The discount was 20%, and no test noticed.'); ok(await withBug('return price;', 'return 0;'), 'With an unknown code the price was 0, and no test noticed.'); ok(await withBug('price < 0', 'price < -1000'), 'A price of -5 was accepted, and no test noticed.')
start:
import { test } from 'node:test';
import assert from 'node:assert/strict';

function discount(price, code) {
  if (price < 0) throw new RangeError('price below 0');
  if (code === 'TEA10') return price * 0.9;
  return price;
}

test('works', () => {
  discount(100, 'TEA10');
});
sol:
import { test } from 'node:test';
import assert from 'node:assert/strict';

function discount(price, code) {
  if (price < 0) throw new RangeError('price below 0');
  if (code === 'TEA10') return price * 0.9;
  return price;
}

test('TEA10 takes 10 percent off', () => {
  assert.equal(discount(100, 'TEA10'), 90);
});
test('an unknown code changes nothing', () => {
  assert.equal(discount(100, 'COFFEE'), 100);
});
test('a price below 0 throws', () => {
  assert.throws(() => discount(-5, 'TEA10'), RangeError);
});
```
```task t2 | `isOpen` can only be tested between 9 and 17 o'clock. Change it so that a test can give the time: `isOpen(new Date(2026, 0, 5, 10))`. Without a value it still uses now.
hint: A parameter with a default value: (now = new Date()).
test: const f = value('isOpen'); eq([f(new Date(2026, 0, 5, 10)), f(new Date(2026, 0, 5, 9)), f(new Date(2026, 0, 5, 8, 59)), f(new Date(2026, 0, 5, 17))], [true, true, false, false], 'At 10:00, 9:00, 8:59 and 17:00'); const h = new Date().getHours(); eq(f(), h >= 9 && h < 17, 'Without a value')
start:
function isOpen() {
  const hour = new Date().getHours();
  return hour >= 9 && hour < 17;
}
sol:
function isOpen(now = new Date()) {
  const hour = now.getHours();
  return hour >= 9 && hour < 17;
}
```
```quiz test('fails', () => { assert.rejects(order('')); }); What is wrong here?
* The await (or return) is missing | The test is over before the promise is. It is green, whatever happens.
- rejects only works with functions | It takes a promise or a function.
- Nothing | The runner can't know that there is something to wait for.
```
?* Which kinds of tests do you write for an API?
Unit tests for the rules, integration tests through HTTP with a real database, and few end-to-end tests of the whole system.
?* How do you test an Express app?
Export the app without `listen`. Start it on port 0, or give it to supertest. Then check status and body with real requests.
?* What is the difference between a stub, a mock and a spy?
A stub gives fixed answers. A mock also checks how it was called. A spy watches the real function. In daily talk many just say “mock”.
? How do you test code that uses the time?
Hand in the time from outside, or use false timers: `mock.timers.enable()`.
? Should you mock the database?
For the rules, yes, with a stand-in for the repository. For the queries, no: only a real database shows that they work.
? What is test coverage, and is 100% the goal?
It shows which lines ran in the tests. It doesn't show whether anything was checked. Use it to find forgotten corners, not as a goal.
?+ What do you do with a test that fails only sometimes?
Find the reason, usually shared data, a missing `await`, or the time. If people get used to red tests, they stop looking.
