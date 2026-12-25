= A good menu is easy to read, even if you have never been there. Things have names, prices are in the same place on every page, and “sold out” means the same everywhere. An **API** is a menu for programs.
## REST in one table
Addresses are **things** (nouns, plural). The method says what you do with them.
| Request | Means | Good answer |
|---|---|---|
| `GET /teas` | the list | 200 |
| `GET /teas/7` | one | 200, or 404 |
| `POST /teas` | make a new one | **201** and `Location: /teas/8` |
| `PUT /teas/7` | replace it completely | 200 |
| `PATCH /teas/7` | change a part | 200 |
| `DELETE /teas/7` | remove it | 204, without contents |
Not good: `GET /deleteTea?id=7`. A search engine that follows links would empty your shop.
**Idempotent** means: doing it twice has the same effect as once. GET, PUT and DELETE are. POST is not: two clicks, two orders.
## The numbers
| Number | Says | Whose fault? |
|---|---|---|
| 200, 201, 204 | good; made; good and nothing to say | |
| 301, 304 | moved; nothing new since last time | |
| 400 | I don't understand this | client |
| 401 | who are you? | client |
| 403 | I know you, but you may not | client |
| 404 | not here | client |
| 409 | doesn't fit the present state | client |
| 422 | well written, but the values are wrong | client |
| 429 | too many requests | client |
| 500, 503 | my mistake; closed for the moment | server |
@demo status
## Never trust what comes in
```node Check at the door
import express from 'express';
const app = express();
app.use(express.json());

function readTea(body) {
  const errors = {};
  if (typeof body?.name !== 'string' || !body.name.trim()) errors.name = 'a text, please';
  if (!Number.isInteger(body?.price) || body.price < 1) errors.price = 'a whole number from 1 on';
  if (Object.keys(errors).length) return { errors };
  return { tea: { name: body.name.trim(), price: body.price } };   // only what we know
}

app.post('/teas', (req, res) => {
  const { errors, tea } = readTea(req.body);
  if (errors) return res.status(400).json({ errors });
  res.status(201).json({ id: 1, ...tea });
});
app.listen(3000);
//> POST /teas {"name":" Masala ","price":120}
//> POST /teas {"name":"","price":"free"}
//> POST /teas {"name":"Green","price":80,"isAdmin":true}
```
The third request tries to smuggle in `isAdmin`. Because we only take the known fields, it is gone. Saving `req.body` directly is a well-known hole: **mass assignment**.
In real projects you describe the form once with a library such as Zod or Joi. The idea stays the same: check at the border, and trust inside.
## Long lists: pages
```show Two ways to turn the page
GET /orders?page=3&limit=20            offset: skip 40, take 20
GET /orders?after=order_812&limit=20   cursor: 20 that come after this one
```
| | Offset | Cursor |
|---|---|---|
| Jump to page 50 | yes | no |
| New items at the top | items shift, some are seen twice | stays right |
| Speed at page 5000 | slow: the database counts through all before it | the same everywhere |
Always set an upper limit. `?limit=1000000` shouldn't be able to stop your server.
## Layers
@fig layers
Each layer has one job. The **route** knows HTTP. The **service** knows the rules of the shop, and nothing of `req` and `res`. The **repository** knows the database. So you can test the rules without a server, and change the database without touching the rules.
```node The rules know nothing about HTTP
import express from 'express';

// repository
const db = new Map([[1, { id: 1, name: 'Masala', cups: 1 }]]);
const teas = { find: async id => db.get(id), save: async t => db.set(t.id, t) };

// service
async function order(teas, id) {
  const tea = await teas.find(id);
  if (!tea) throw Object.assign(new Error('no such tea'), { status: 404 });
  if (tea.cups === 0) throw Object.assign(new Error('sold out'), { status: 409 });
  await teas.save({ ...tea, cups: tea.cups - 1 });
  return { ordered: tea.name };
}

// route
const app = express();
app.post('/teas/:id/order', async (req, res) => res.status(201).json(await order(teas, Number(req.params.id))));
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: err.message }));
app.listen(3000);
//> POST /teas/1/order
//> POST /teas/1/order
//> POST /teas/9/order
```
The service gets `teas` from outside. That is **dependency injection**, without any framework.
## Safe to repeat
The answer to a payment gets lost, and the app sends it again. Pay twice? The client sends its own number with it, an **idempotency key**. The server keeps the answer for this number, and gives the same one again.
```task i1 | Build a small API for notes: `GET /notes` (200), `POST /notes` with `{ "text": "…" }` (201 with `{ id, text }`, ids from 1 on), `DELETE /notes/:id` (204, or 404). Without a real text POST gives 400.
hint: A Map or an array. typeof req.body?.text !== 'string' gives 400. res.sendStatus(204) for DELETE.
test: eq((await http('GET', '/notes')).json, [], 'The list at the start'); const p = await http('POST', '/notes', { body: { text: 'buy milk' } }); eq([p.status, p.json], [201, { id: 1, text: 'buy milk' }], 'POST /notes'); eq((await http('GET', '/notes')).json, [{ id: 1, text: 'buy milk' }], 'The list after that')
test: for (const body of [{}, { text: '' }, { text: 5 }]) eq((await http('POST', '/notes', { body })).status, 400, 'POST with ' + JSON.stringify(body)); const { id } = (await http('POST', '/notes', { body: { text: 'x' } })).json; eq((await http('DELETE', '/notes/' + id)).status, 204, 'DELETE'); eq((await http('DELETE', '/notes/' + id)).status, 404, 'DELETE a second time'); const n = await http('POST', '/notes', { body: { text: 'y' } }); ok(n.json.id > id, 'An id must not be used twice.')
start:
import express from 'express';
const app = express();
app.use(express.json());

app.listen(3000);
//> GET /notes
sol:
import express from 'express';
const app = express();
app.use(express.json());

const notes = new Map();
let next = 1;

app.get('/notes', (req, res) => res.json([...notes.values()]));

app.post('/notes', (req, res) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'text is missing' });
  }
  const note = { id: next++, text };
  notes.set(note.id, note);
  res.status(201).json(note);
});

app.delete('/notes/:id', (req, res) => {
  res.sendStatus(notes.delete(Number(req.params.id)) ? 204 : 404);
});

app.listen(3000);
//> GET /notes
//> POST /notes {"text":"buy milk"}
//> DELETE /notes/1
```
```task i2 | `GET /items` gives pages. `limit` is 10 without a wish, at most 50, and at least 1. `after` is the last id you saw. Answer with `{ items, next }`. `next` is the last id of this page, or `null` if there is nothing more.
hint: Number(req.query.limit) may be NaN: use || 10. Take limit + 1 items to know if there are more.
test: const a = (await http('GET', '/items')).json; eq([a.items?.length, a.items?.[0]?.id, a.next], [10, 1, 10], 'GET /items: how many, first id, next'); const b = (await http('GET', '/items?limit=20&after=30')).json; eq([b.items?.map(x => x.id)[0], b.next], [31, 50], 'GET /items?limit=20&after=30')
test: eq((await http('GET', '/items?limit=1000')).json.items?.length, 50, 'How many with limit=1000'); eq((await http('GET', '/items?limit=-5')).json.items?.length, 1, 'How many with limit=-5'); eq((await http('GET', '/items?limit=abc')).json.items?.length, 10, 'How many with limit=abc'); const l = (await http('GET', '/items?after=110')).json; eq([l.items?.length, l.next], [10, null], 'The last page: how many, next')
start:
import express from 'express';
const app = express();
const all = Array.from({ length: 120 }, (_, i) => ({ id: i + 1 }));

app.get('/items', (req, res) => {
  res.json({ items: all, next: null });
});
app.listen(3000);
//> GET /items?limit=3
sol:
import express from 'express';
const app = express();
const all = Array.from({ length: 120 }, (_, i) => ({ id: i + 1 }));

app.get('/items', (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const after = Number(req.query.after) || 0;
  const found = all.filter(x => x.id > after).slice(0, limit + 1);
  const items = found.slice(0, limit);
  res.json({ items, next: found.length > limit ? items.at(-1).id : null });
});
app.listen(3000);
//> GET /items?limit=3
```
```task i3 | Make `POST /pay` safe to repeat. With the same header `idempotency-key` it must not charge again, but give the same answer as the first time. Without the header: 400.
hint: A Map from key to answer. Look there first. For two requests at the same moment keep the promise, not the finished answer.
test: const h = { headers: { 'idempotency-key': 'k-' + Math.random() }, body: { amount: 5 } }; const a = await http('POST', '/pay', h), b = await http('POST', '/pay', h); eq(b.json, a.json, 'The second answer'); eq((await http('POST', '/pay', { body: { amount: 5 } })).status, 400, 'Without the header')
test: const h = { headers: { 'idempotency-key': 'z-' + Math.random() }, body: { amount: 5 } }; const [a, b] = await Promise.all([http('POST', '/pay', h), http('POST', '/pay', h)]); eq(a.json, b.json, 'Two requests at the same moment'); const c = await http('POST', '/pay', { headers: { 'idempotency-key': 'other' + Math.random() }, body: { amount: 5 } }); ok(c.json.payment !== a.json.payment, 'Another key is another payment.')
start:
import express from 'express';
const app = express();
app.use(express.json());

let n = 0;
async function charge(amount) {
  await new Promise(r => setTimeout(r, 10));
  return { payment: ++n, amount };
}

app.post('/pay', async (req, res) => {
  res.json(await charge(req.body.amount));
});
app.listen(3000);
//> POST /pay [idempotency-key: a1] {"amount":50}
//> POST /pay [idempotency-key: a1] {"amount":50}
sol:
import express from 'express';
const app = express();
app.use(express.json());

let n = 0;
async function charge(amount) {
  await new Promise(r => setTimeout(r, 10));
  return { payment: ++n, amount };
}

const done = new Map();
app.post('/pay', async (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ error: 'idempotency-key is missing' });
  if (!done.has(key)) done.set(key, charge(req.body.amount));   // the promise, at once
  res.json(await done.get(key));
});
app.listen(3000);
//> POST /pay [idempotency-key: a1] {"amount":50}
//> POST /pay [idempotency-key: a1] {"amount":50}
```
```quiz A user is logged in and asks for another user's bill. Which number fits?
* 403, or 404 if you don't want to show that it exists | You know who it is, but this person may not see it.
- 401 | 401 means: I don't know who you are.
- 400 | The request itself is written correctly.
```
?* What makes an API RESTful?
Addresses are things, methods say what to do, the server keeps no state between two requests, and status codes have their usual meaning.
?* What is the difference between PUT and PATCH?
PUT replaces the whole thing, PATCH changes some fields. PUT is idempotent. PATCH need not be.
?* What is the difference between 401 and 403?
401: not logged in, or the token is bad. 403: known, but without the right to do this.
?* How do you check inputs?
At the border, with a schema (Zod, Joi, Ajv). Take only known fields, give 400 with clear reasons, and let the inner code trust the result.
? What does idempotent mean?
Repeating has no further effect. This is important because networks lose answers and clients try again. For POST you use an idempotency key.
? Offset or cursor for pages?
Offset is simple and can jump. Cursor stays right when new items come, and stays quick on late pages. For endless lists take a cursor.
? How do you change an API without breaking old clients?
Adding fields is fine. For real breaks give a new version, such as `/v2/`, run both for a while, and say when the old one ends.
? Why separate route, service and repository?
Each has one reason to change. You can test the rules without HTTP and without a database.
?+ REST or GraphQL?
REST is simple and easy to cache. With GraphQL the client says which fields it wants, which helps when many screens need different data. But caching, limits and permissions get harder.
