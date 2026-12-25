= The way into an office: the guard writes down your name, the next one checks your pass, the third takes your coat, and then you meet the person you came for. Each of them can let you through or send you home. In Express these people are **middleware**.
## A function with next
```node Three stations
import express from 'express';
const app = express();

app.use((req, res, next) => {
  console.log('1. somebody comes:', req.method, req.path);
  next();                                       // go on
});
app.use((req, res, next) => {
  req.guest = 'Asha';                           // leave something for those who follow
  next();
});
app.get('/', (req, res) => {
  console.log('2. the goal');
  res.send('hello ' + req.guest);
});
app.listen(3000);
//> GET /
```
A middleware can do three things: change `req` or `res`, answer and so end the way, or call `next()`.
@demo chain
! No answer and no `next()`: the request hangs. Every way through your function must end with one of the two.
## Before and after
What stands behind `next()` runs on the way back. But careful: the way back begins as soon as someone waits. If you want to know when the answer has really gone out, listen to the event `finish`.
```node How do you measure a request?
import express from 'express';
const app = express();

app.use((req, res, next) => {
  res.on('finish', () => console.log('finish:', req.path, res.statusCode));
  next();
  console.log('after next(): the answer isn’t there yet');
});
app.get('/tea', async (req, res) => {
  await new Promise(r => setTimeout(r, 10));
  res.send('tea');
});
app.listen(3000);
//> GET /tea
```
## Who gets it?
| Written as | Runs for |
|---|---|
| `app.use(fn)` | everything |
| `app.use('/admin', fn)` | all paths under `/admin` |
| `app.get('/tea', fn, handler)` | only this route |
| `router.use(fn)` | all routes of this router |
```node A guard for a single door
import express from 'express';
const app = express();

const onlyStaff = (req, res, next) =>
  req.get('x-pass') === 'staff' ? next() : res.status(403).json({ error: 'staff only' });

app.get('/menu', (req, res) => res.send('for everybody'));
app.get('/safe', onlyStaff, (req, res) => res.send('gold'));
app.listen(3000);
//> GET /menu
//> GET /safe
//> GET /safe [x-pass: staff]
```
## Middleware with settings
Often you want to say *which* role is needed. Then write a function that **returns** the middleware.
```node A guard you can order in different sizes
import express from 'express';
const app = express();

const need = role => (req, res, next) =>
  req.get('x-role') === role ? next() : res.sendStatus(403);

app.get('/stock', need('cook'), (req, res) => res.send('12 cups'));
app.get('/money', need('boss'), (req, res) => res.send('500 rupees'));
app.listen(3000);
//> GET /stock [x-role: cook]
//> GET /money [x-role: cook]
```
Nearly all packages work this way: `cors({ origin: … })`, `helmet()`, `express.json({ limit: '100kb' })`.
## A good order
```show From outside to inside
app.use(requestLog);        // 1. see everything, also what fails
app.use(helmet());          // 2. safe headers
app.use(cors(options));     // 3. who may call from a browser
app.use(rateLimit);         // 4. turn away the crowd early
app.use(express.json());    // 5. read the body
app.use('/teas', teas);     // 6. the routes
app.use(notFound);          // 7. nobody felt responsible: 404
app.use(errorHandler);      // 8. always last, with four parameters
```
```node 404 is only the last middleware
import express from 'express';
const app = express();
app.get('/tea', (req, res) => res.send('tea'));
app.use((req, res) => res.status(404).json({ error: `no ${req.path} here` }));
app.listen(3000);
//> GET /tee
```
~ “Middleware are functions in a row. Each gets `req`, `res` and `next`. It can change something, answer, or call `next`. The order in the code is the order of the way.”
```task m1 | Write the middleware `requestId`. It takes the header `x-request-id`, or makes `'req-1'`, `'req-2'`, and so on. It puts the number on `req.id` and sends it back in the header `x-request-id`.
hint: let n = 0 outside. req.id = req.get('x-request-id') ?? `req-${++n}`; then res.setHeader and next().
test: const before = await http('GET', '/'); ok(before.headers['x-request-id'], 'The answer has no header x-request-id.'); const a = Number(before.headers['x-request-id']?.slice(4)); const b = await http('GET', '/'); eq(b.headers['x-request-id'], 'req-' + (a + 1), 'The header of the next request'); eq(b.text, 'you are req-' + (a + 1), 'The answer')
test: const r = await http('GET', '/', { headers: { 'x-request-id': 'abc' } }); eq([r.headers['x-request-id'], r.text], ['abc', 'you are abc'], 'A request that brings its number')
start:
import express from 'express';
const app = express();

function requestId(req, res, next) {
  next();
}

app.use(requestId);
app.get('/', (req, res) => res.send('you are ' + req.id));
app.listen(3000);
//> GET /
sol:
import express from 'express';
const app = express();

let n = 0;
function requestId(req, res, next) {
  req.id = req.get('x-request-id') ?? `req-${++n}`;
  res.setHeader('x-request-id', req.id);
  next();
}

app.use(requestId);
app.get('/', (req, res) => res.send('you are ' + req.id));
app.listen(3000);
//> GET /
```
```task m2 | Write `maintenance(isClosed)`. It gives back a middleware. While `isClosed()` is true, it answers everything with 503 and `{ "error": "closed" }`, only `/health` still works.
hint: return (req, res, next) => { if (isClosed() && req.path !== '/health') return res.status(503)…; next(); }
test: eq((await http('GET', '/tea')).status, 200, 'GET /tea while open'); await http('POST', '/close'); const r = await http('GET', '/tea'); eq([r.status, r.json], [503, { error: 'closed' }], 'GET /tea while closed'); eq((await http('GET', '/health')).status, 200, 'GET /health while closed')
start:
import express from 'express';
const app = express();
let closed = false;

function maintenance(isClosed) {

}

app.use(maintenance(() => closed));
app.get('/health', (req, res) => res.send('alive'));
app.get('/tea', (req, res) => res.send('tea'));
app.post('/close', (req, res) => { closed = true; res.send('closing'); });
app.listen(3000);
//> GET /tea
//> POST /close
//> GET /tea
sol:
import express from 'express';
const app = express();
let closed = false;

function maintenance(isClosed) {
  return (req, res, next) => {
    if (isClosed() && req.path !== '/health') {
      return res.status(503).json({ error: 'closed' });
    }
    next();
  };
}

app.use(maintenance(() => closed));
app.get('/health', (req, res) => res.send('alive'));
app.get('/tea', (req, res) => res.send('tea'));
app.post('/close', (req, res) => { closed = true; res.send('closing'); });
app.listen(3000);
//> GET /tea
//> POST /close
//> GET /tea
```
```quiz app.use(express.json()) stands below your POST route. What is req.body in that route?
* undefined | The route comes first and answers. The parser is never reached.
- The parsed object | Only if the parser stands above the route.
- The raw text | Without a parser nobody reads the body at all.
```
?* What is middleware in Express?
A function with `(req, res, next)` that runs between the request and the answer. It is used for logs, login checks, reading the body and much more.
?* What does `next()` do?
It hands the request to the next fitting function. `next(err)` jumps over all normal ones to the error handler. Without `next` and without an answer the request hangs.
?* Why does the order of middleware matter?
Express goes from top to bottom. What must be ready for a route, such as the body or the user, has to stand above it. The error handler comes last.
? What kinds of middleware are there?
For the whole app (`app.use`), for a router, for one route, built-in ones (`express.json`, `express.static`), those from packages, and the error handler with four parameters.
? How do you hand data from one middleware to the next?
Put it on `req`, for example `req.user`, or on `res.locals`, which lives as long as this request.
? What does `next('route')` do?
It leaves the rest of the functions of this route and goes on with the next fitting route.
? How do you measure how long a request takes?
Remember the time in the first middleware, and look at the clock in `res.on('finish', …)`.
?+ What does `express.static` do?
It serves files from a folder, with caching headers. In production a CDN or nginx often does this in front of Node.
