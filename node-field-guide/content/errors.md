= Two kinds of trouble in a café. “We are out of milk” happens every day, and there is a plan for it. “The kitchen floor is gone” doesn't: then you close, repair, and open again. Good error handling knows the difference.
## Expected errors and bugs
| | Expected (operational) | Bug (programmer) |
|---|---|---|
| Examples | wrong input, no such user, database away for a moment | reading from `undefined`, wrong name |
| What to do | tell the caller clearly, or try again | write it to the log, answer 500, repair the code |
| Is the program healthy? | yes | you can't know |
## One place for all errors
A middleware with **four** parameters is the error handler. Express recognises it by the number four. It stands at the very end.
```node Everything arrives in one place
import express from 'express';
const app = express();

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

app.get('/tea/:id', async (req, res) => {
  if (req.params.id === '1') return res.json({ name: 'Masala' });
  if (req.params.id === '2') throw new HttpError(404, 'no such tea');
  null.name;                                    // a bug
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status === 500) console.log('for the log:', err.message);
  res.status(status).json({ error: status === 500 ? 'something went wrong' : err.message });
});
app.listen(3000);
//> GET /tea/1
//> GET /tea/2
//> GET /tea/3
```
Two things to notice. The function is `async`, and its error arrives by itself: that is new in **Express 5**. In Express 4 the request would hang, and you needed `try` with `next(err)`, or a wrapper.
And the user doesn't see the text of the bug. Error texts and stack traces tell attackers how your app is built.
@demo errorpath
## The hole in the net
Express only sees what happens in your function or in the promise it returns. An error in an old callback is outside.
```node This one ends the whole program
import express from 'express';
const app = express();

app.get('/', (req, res) => {
  setTimeout(() => { throw new Error('from the timer'); }, 5);
});
app.use((err, req, res, next) => res.status(500).send('caught'));   // not reached
app.listen(3000);
//> GET /
```
The cure: turn callbacks into promises and `await` them. Or catch the error there and call `next(err)`.
## The last net
```node Say goodbye, don't go on
process.on('uncaughtException', err => {
  console.log('last words:', err.message);
  process.exit(1);
});

setTimeout(() => { throw new Error('nobody caught me'); }, 5);
setTimeout(() => console.log('never printed'), 50);
```
After an uncaught error nobody knows whether the state is still good. A connection may be half used, a counter half changed. So write the error down, end, and let something start you again: Docker, Kubernetes, PM2.
> `uncaughtException` is for last words, not for “carry on as if nothing happened”.
## Close the door politely
When a new version is rolled out, the old one gets the signal **SIGTERM**. If it dies at once, people lose their requests. A **graceful shutdown** has four steps:
```show The order when closing
process.on('SIGTERM', () => {
  ready = false;                    // 1. tell the load balancer: no new guests
  server.close(async () => {        // 2. take no new requests, finish the open ones
    await database.end();           // 3. close connections
    process.exit(0);                // 4. go
  });
  setTimeout(() => process.exit(1), 10_000).unref();   // but don't wait forever
});
```
```node server.close waits for open requests
import http from 'node:http';
const server = http.createServer((req, res) => {
  res.setHeader('Connection', 'close');         // hang up after the answer
  setTimeout(() => { res.end('done'); console.log('answer sent'); }, 200);
}).listen(3000);

const open = fetch('http://localhost:3000/').then(r => r.text());
setTimeout(() => {
  console.log('please close');
  server.close(async () => console.log('closed. The client got:', await open));
}, 100);
```
~ “I throw errors with a status. One error handler at the end turns them into answers. Bugs give 500 without details, and go to the log. For uncaught errors I log and exit, and the platform starts me again.”
```task r1 | Finish the error handler. An error with a `status` sends this status and its `message`. All others send 500 and `internal error`. The form is `{ "error": … }`.
hint: Four parameters: (err, req, res, next). Without the fourth it is a normal middleware.
test: const a = await http('GET', '/a'); eq([a.status, a.json], [409, { error: 'already sold' }], 'GET /a, an error with status 409')
test: const b = await http('GET', '/b'); eq([b.status, b.json], [500, { error: 'internal error' }], 'GET /b, a bug')
start:
import express from 'express';
const app = express();
app.get('/a', () => { throw Object.assign(new Error('already sold'), { status: 409 }); });
app.get('/b', async () => { throw new Error('password of the database is wrong'); });

app.listen(3000);
//> GET /a
//> GET /b
sol:
import express from 'express';
const app = express();
app.get('/a', () => { throw Object.assign(new Error('already sold'), { status: 409 }); });
app.get('/b', async () => { throw new Error('password of the database is wrong'); });

app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  res.status(500).json({ error: 'internal error' });
});

app.listen(3000);
//> GET /a
//> GET /b
```
```task r2 | In Express 4, async errors got lost. Write the famous helper `wrap(fn)` that hands each error to `next`. It must also work when `fn` is not async.
hint: return (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
test: const w = value('wrap'); const got = []; const call = async fn => { w(fn)('req', 'res', e => got.push(e?.message)); await sleep(5); }; await call(async () => { throw new Error('late'); }); await call(() => { throw new Error('early'); }); eq(got, ['late', 'early'], 'What next got'); await call(async () => 1); eq(got.length, 2, 'Without an error next must not be called.')
test: let seen; value('wrap')((...a) => { seen = a.slice(0, 2); })('q', 's', () => {}); await sleep(5); eq(seen, ['q', 's'], 'What fn got')
start:
function wrap(fn) {
  return fn;
}
sol:
function wrap(fn) {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };
}
```
```quiz app.use((err, req, res) => res.status(500).send('oops')) stands at the end. An error happens. What does the client get?
* Not “oops”, but the default page of Express | With three parameters it is a normal middleware. Errors go past it.
- “oops” | It has only three parameters. Express counts them.
- Nothing, the request hangs | Express has its own handler for the end.
```
?* How do you handle errors in Express?
Throw them, or call `next(err)`. One middleware with four parameters at the very end turns them into answers. In Express 5 errors from async functions arrive there by themselves.
?* What is the difference between operational errors and programmer errors?
Operational ones are expected: bad input, a network that is away. You handle them. Programmer errors are bugs: log them, answer 500, repair the code.
?* What is the difference between `uncaughtException` and `unhandledRejection`?
The first is a thrown error that nobody caught. The second is a rejected promise without `catch`. Without a listener, both end the program today.
?* What is a graceful shutdown?
At SIGTERM the server takes no new requests, finishes the open ones, closes its connections and then ends. So nobody loses a request at a new release.
? Why not simply go on after `uncaughtException`?
The state may be broken: open transactions, half-changed values. A fresh start is safer.
? Why should the client not see the stack trace?
It shows paths, packages and sometimes data. Give a short text and a request number, and keep the details in the log.
? What did people do in Express 4 for async errors?
They wrapped each handler in a function that calls `next` in `catch`, or used the package `express-async-errors`.
?+ What should an error answer look like?
The same form everywhere, with a code that programs can read, for example `{ "error": { "code": "OUT_OF_STOCK", "message": "…" } }`. There is also a standard, “Problem Details” (RFC 9457).
