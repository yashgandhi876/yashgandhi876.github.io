= A house with a good lock and an open window isn't safe. Security is not one thing you install. It is a habit: ask at every opening “what if somebody means harm?”.
## Who are you, and what may you do?
**Authentication** checks who you are. **Authorization** checks what you may do. First the first, then the second, and the second at **every** request.
```node The most common hole: only checking who
import express from 'express';
const app = express();
const bills = { 1: { owner: 'asha', sum: 120 }, 2: { owner: 'ben', sum: 900 } };

app.use((req, res, next) => {
  req.user = { 'token-a': 'asha', 'token-b': 'ben' }[req.get('authorization')];
  req.user ? next() : res.status(401).json({ error: 'who are you?' });
});

app.get('/bad/:id', (req, res) => res.json(bills[req.params.id]));
app.get('/good/:id', (req, res) => {
  const bill = bills[req.params.id];
  if (bill?.owner !== req.user) return res.status(404).json({ error: 'no such bill' });
  res.json(bill);
});
app.listen(3000);
//> GET /bad/2
//> GET /bad/2 [authorization: token-a]
//> GET /good/2 [authorization: token-a]
```
Asha changes the number in the address and sees Ben's bill. This is **broken access control**, number one in the OWASP list.
## Session or token?
| | Session | Token (JWT) |
|---|---|---|
| What the browser has | a random number in a cookie | a signed note with your name |
| What the server has | the data, for example in Redis | nothing, only the key |
| Log out at once | easy: delete it | hard: the note stays valid until it ends |
| Many services | all need the store | each can check alone |
For a normal website a session is the simple, good choice. The [JWT guide](/jwt-field-guide/) explains tokens in detail.
The cookie needs three words: `HttpOnly` (JavaScript can't read it), `Secure` (only HTTPS), `SameSite=Lax` (other sites can't use it for a POST).
## Passwords
Never store the password. Store the result of a function that only goes one way and is **slow on purpose**: argon2, bcrypt or scrypt. A random **salt** makes sure that two equal passwords look different.
```node Node has scrypt built in
const { scryptSync, randomBytes, timingSafeEqual } = require('node:crypto');

function hash(password) {
  const salt = randomBytes(16);
  return salt.toString('hex') + ':' + scryptSync(password, salt, 32).toString('hex');
}
function check(password, stored) {
  const [salt, key] = stored.split(':').map(x => Buffer.from(x, 'hex'));
  return timingSafeEqual(key, scryptSync(password, salt, 32));
}

const a = hash('masala'), b = hash('masala');
console.log('same password, same result?', a === b);
console.log(check('masala', a), check('coffee', a));
```
`timingSafeEqual` always takes equally long. With `===` an attacker could measure how many characters were right. In a real server use the async `scrypt`, because the Sync one blocks the event loop.
! SHA-256 is wrong for passwords: a graphics card tries billions of them per second.
## Don't mix text and commands
```node The guest writes your query
const evil = "' OR '1'='1";

const bad = `SELECT * FROM users WHERE name = '${evil}'`;
console.log(bad);                       // now it finds everybody

const good = { text: 'SELECT * FROM users WHERE name = $1', values: [evil] };
console.log(good);                      // text and value travel separately
```
This is **SQL injection**. The cure is always the same: placeholders. MongoDB has it too: a body with `{"password": {"$ne": null}}` fits everybody. Check that a password is a text.
Two more of the same family: **path traversal** (`GET /files?name=../../etc/passwd`) and command injection from chapter 7.
```node Stay in your folder
const path = require('node:path');
const base = '/app/uploads';

function safe(name) {
  const full = path.resolve(base, name);
  return full.startsWith(base + path.sep) ? full : null;
}
console.log(safe('photo.png'));
console.log(safe('../../etc/passwd'));
console.log(safe('/app/uploads-secret/x'));
```
## CORS: a rule for browsers
A page from `shop.com` may not simply read answers from `bank.com`. The browser forbids it. With the header `Access-Control-Allow-Origin` the bank can allow it for some sites.
@demo cors
```node Allow one site
import express from 'express';
const app = express();
const friends = ['https://shop.example'];

app.use((req, res, next) => {
  const origin = req.get('origin');
  if (friends.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin).vary('Origin');
    res.set('Access-Control-Allow-Headers', 'content-type');
  }
  req.method === 'OPTIONS' ? res.sendStatus(204) : next();    // the question before the question
});
app.get('/teas', (req, res) => {
  res.json({ allowed: res.get('Access-Control-Allow-Origin') ?? 'nobody' });
});
app.listen(3000);
//> GET /teas [origin: https://shop.example]
//> GET /teas [origin: https://evil.example]
```
! CORS doesn't protect your server. `curl` and other servers don't care about it. It protects the people in front of the browser.
## Too many knocks
A login without a limit invites guessing. Count per address or per user, and answer 429 when it is too much. With several servers, count in Redis.
## A short list for the door
- HTTPS everywhere, `helmet()` for safe headers, `app.disable('x-powered-by')`.
- A limit for the body: `express.json({ limit: '100kb' })`.
- Secrets in the environment, never in Git.
- `npm audit`, few packages, updates every week.
- `app.set('trust proxy', 1)` behind one load balancer, or else `req.ip` is its address.
```task g1 | Write the middleware `rateLimit(max, ms)`: at most `max` requests per `ms` milliseconds and per user (header `x-user`). More get 429 and the header `Retry-After` with whole seconds, at least 1.
hint: A Map from user to { count, until }. If now is past until, begin a new window.
test: const u = () => ({ headers: { 'x-user': 'u' } }); const s = []; for (let i = 0; i < 4; i++) s.push((await http('GET', '/', u())).status); eq(s, [200, 200, 200, 429], 'Four quick requests of one user'); const r = await http('GET', '/', u()); ok(Number(r.headers['retry-after']) >= 1, 'The header Retry-After is missing.'); eq((await http('GET', '/', { headers: { 'x-user': 'v' } })).status, 200, 'Another user')
test: for (let i = 0; i < 4; i++) await http('GET', '/', { headers: { 'x-user': 'w' } }); await sleep(230); eq((await http('GET', '/', { headers: { 'x-user': 'w' } })).status, 200, 'The same user after the time is over')
start:
import express from 'express';
const app = express();

const rateLimit = (max, ms) => (req, res, next) => {
  next();
};

app.use(rateLimit(3, 200));
app.get('/', (req, res) => res.send('ok'));
app.listen(3000);
//> GET / [x-user: asha]
sol:
import express from 'express';
const app = express();

const rateLimit = (max, ms) => {
  const users = new Map();
  return (req, res, next) => {
    const user = req.get('x-user'), now = Date.now();
    let w = users.get(user);
    if (!w || now >= w.until) users.set(user, w = { count: 0, until: now + ms });
    if (++w.count > max) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((w.until - now) / 1000))));
      return res.status(429).json({ error: 'too many requests' });
    }
    next();
  };
};

app.use(rateLimit(3, 200));
app.get('/', (req, res) => res.send('ok'));
app.listen(3000);
//> GET / [x-user: asha]
```
```task g2 | Build login with sessions. `POST /login` with the right password sets the cookie `sid` (random, `HttpOnly`) and answers 200, otherwise 401. `GET /me` gives `{ user }` with a good cookie, or 401. `POST /logout` ends the session.
hint: randomUUID() as key in a Map. res.cookie('sid', id, { httpOnly: true, sameSite: 'lax' }). Read it with req.get('cookie').
test: const l = await http('POST', '/login', { body: { user: 'asha', password: 'masala' } }); eq(l.status, 200, 'Login with the right password'); const c = String(l.headers['set-cookie'] ?? ''); ok(/sid=.{16,}/.test(c), 'The cookie sid with a long random value is missing.'); ok(/HttpOnly/i.test(c), 'The cookie needs HttpOnly.'); const cookie = c.split(';')[0]; const me = await http('GET', '/me', { headers: { cookie } }); eq([me.status, me.json], [200, { user: 'asha' }], 'GET /me with the cookie'); await http('POST', '/logout', { headers: { cookie } }); eq((await http('GET', '/me', { headers: { cookie } })).status, 401, 'GET /me after logout')
test: eq((await http('POST', '/login', { body: { user: 'asha', password: 'x' } })).status, 401, 'A wrong password'); eq((await http('POST', '/login', { body: { user: 'nobody', password: 'x' } })).status, 401, 'An unknown user'); eq((await http('GET', '/me')).status, 401, 'GET /me without a cookie'); eq((await http('GET', '/me', { headers: { cookie: 'sid=1' } })).status, 401, 'GET /me with an invented cookie')
start:
import express from 'express';
import { randomUUID } from 'node:crypto';
const app = express();
app.use(express.json());

const users = { asha: 'masala' };   // only here: a real app stores a hash
const sessions = new Map();

app.listen(3000);
//> POST /login {"user":"asha","password":"masala"}
sol:
import express from 'express';
import { randomUUID } from 'node:crypto';
const app = express();
app.use(express.json());

const users = { asha: 'masala' };   // only here: a real app stores a hash
const sessions = new Map();
const sid = req => /(?:^|; )sid=([^;]+)/.exec(req.get('cookie') ?? '')?.[1];

app.post('/login', (req, res) => {
  const { user, password } = req.body ?? {};
  if (!Object.hasOwn(users, user) || users[user] !== password) {
    return res.status(401).json({ error: 'name or password is wrong' });
  }
  const id = randomUUID();
  sessions.set(id, user);
  res.cookie('sid', id, { httpOnly: true, sameSite: 'lax' }).json({ user });
});

app.get('/me', (req, res) => {
  const user = sessions.get(sid(req));
  if (!user) return res.status(401).json({ error: 'please log in' });
  res.json({ user });
});

app.post('/logout', (req, res) => {
  sessions.delete(sid(req));
  res.clearCookie('sid').sendStatus(204);
});

app.listen(3000);
//> POST /login {"user":"asha","password":"masala"}
```
```quiz You remove all CORS headers from your API. Who can still read the data?
* Every program that isn't a page in a browser | CORS is a rule browsers follow. curl doesn't ask.
- Nobody | Only pages from other sites in a browser are stopped.
- Only your own server | Other servers don't check CORS either.
```
?* How do you secure an Express app?
HTTPS, helmet, checks of all inputs, placeholders in queries, slow password hashes, a permission check at each request, rate limits, a body limit, secrets outside the code, and updated packages.
?* What is the difference between authentication and authorization?
Who are you, and what may you do. A failed first gives 401, a failed second 403.
?* What is CORS?
A rule of browsers. A page may only read answers from another origin if that server allows it with headers. For some requests the browser asks first with OPTIONS: the **preflight**.
?* How do you store passwords?
Only as a slow hash with a salt: argon2id, bcrypt or scrypt. Never as text, and not with SHA-256.
? What is the difference between XSS and CSRF?
XSS: foreign script runs in your page. Against it: escape outputs, a Content Security Policy, `HttpOnly` cookies. CSRF: another site sends a request with your cookie. Against it: `SameSite`, and a CSRF token.
? What is NoSQL injection?
The user sends an object instead of a text, for example `{"$ne": null}`, and it becomes part of the query. Check the types.
? What is the event loop's weak point for attackers?
Anything that takes long on the one thread: regular expressions that explode (**ReDoS**), giant JSON bodies, slow Sync functions.
? What does helmet do?
It sets about a dozen headers, such as Content-Security-Policy and Strict-Transport-Security, and removes `X-Powered-By`.
?+ What is prototype pollution?
Someone sends a key such as `__proto__`, and careless merging changes the parent of all objects. Take only known fields, and use `Map` or `Object.create(null)`.
