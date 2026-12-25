= The way to the storeroom is long. A good waiter doesn't go once per spoon. They take everything for the table in one go, keep what is always wanted within reach, and there are only so many keys for the door.
## Connections are expensive: the pool
A new connection to a database costs several round trips and memory on the other side. So you open a few and keep them. This is a **pool**. Who needs one borrows it, and gives it back.
@demo pool
```node A pool with two keys
import { setTimeout as sleep } from 'node:timers/promises';

class Pool {
  constructor(size) { this.free = size; this.waiting = []; }
  async take() {
    if (this.free > 0) { this.free--; return; }
    await new Promise(ok => this.waiting.push(ok));      // stand in line
  }
  give() {
    const next = this.waiting.shift();
    next ? next() : this.free++;
  }
}

const pool = new Pool(2);
async function query(name) {
  await pool.take();
  console.log(name, 'works');
  try { await sleep(20); } finally { pool.give(); }      // always give it back
  console.log(name, 'done');
}
await Promise.all(['A', 'B', 'C'].map(query));
```
C has to wait until A or B is ready. If someone forgets `give()` after an error, the key is lost forever. Some lost keys later the whole app stands still, without any error message. That is why there is `finally`.
How big? Small: often 10 is enough. Ten servers with 50 connections each are 500, and many databases say no.
## One query per row: N+1
```node Count the ways to the storeroom
let ways = 0;
const authors = { 1: 'Asha', 2: 'Ben', 3: 'Chitra' };
const books = [{ t: 'Tea', a: 1 }, { t: 'Milk', a: 2 }, { t: 'Cup', a: 1 }, { t: 'Pot', a: 3 }];
const db = {
  books: async () => (ways++, books),
  author: async id => (ways++, authors[id]),
  authors: async ids => (ways++, ids.map(id => ({ id, name: authors[id] }))),
};

for (const b of await db.books()) await db.author(b.a);
console.log('one by one:', ways, 'queries');

ways = 0;
const list = await db.books();
const names = new Map((await db.authors([...new Set(list.map(b => b.a))])).map(x => [x.id, x.name]));
console.log('together:', ways, 'queries');
console.log(list.map(b => `${b.t} by ${names.get(b.a)}`).join(', '));
```
With 100 books it is 101 against 2. In SQL you do this with a `JOIN` or `WHERE id IN (…)`. ORMs such as Prisma or Sequelize have a word for it (`include`), but they do N+1 quietly if you forget it.
## All or nothing
Take 100 from Asha, give 100 to Ben. If the program dies in between, the money is gone. A **transaction** makes one step of both.
```show All queries on the same connection
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET money = money - 100 WHERE id = $1', [asha]);
  await client.query('UPDATE accounts SET money = money + 100 WHERE id = $1', [ben]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```
! `pool.query('BEGIN')` is a trap. Each `pool.query` may get another connection, and then your transaction is spread over several.
## One thread, and still a race
Many believe: one thread means no races. But at each `await` others get their turn.
```node Two buyers, one last cup
let cups = 1;
const read = async () => cups;
const write = async n => { cups = n; };

async function buy(who) {
  const n = await read();
  if (n === 0) return console.log(who, 'comes too late');
  await write(n - 1);
  console.log(who, 'gets the cup');
}
await Promise.all([buy('Asha'), buy('Ben')]);
console.log('cups left:', cups);
```
The cure belongs into the database, because there may be several servers: check and change in **one** step: `UPDATE stock SET cups = cups - 1 WHERE id = $1 AND cups > 0`. Then look at how many rows were changed.
## Cache: keep it within reach
**Cache aside** is the usual way: look into the cache. If it isn't there, ask the database and put the answer into the cache with an end time (**TTL**).
```node The first one walks, the others wait at the counter
let ways = 0;
const slowMenu = async () => { ways++; await new Promise(r => setTimeout(r, 10)); return ['Masala', 'Green']; };

const cache = new Map();
async function cached(key, ttl, load) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = load();                                  // the promise, not the result
  cache.set(key, { value, until: Date.now() + ttl });
  value.catch(() => cache.delete(key));                  // don't keep errors
  return value;
}

await Promise.all([1, 2, 3].map(() => cached('menu', 1000, slowMenu)));
console.log('three guests,', ways, 'way');
```
Because the promise goes into the cache at once, three requests in the same moment make only one query. Without it you get a **cache stampede**: the end time passes, and a thousand requests run to the database together.
> Hard are not the hits, but knowing when a value is too old. Choose a TTL you can live with, and delete the key when you change the data.
With several servers each one has its own `Map`. Then you take Redis.
```task p1 | `ordersWithNames` asks for each order separately. Make it at most two queries, whatever the number of orders. The result must stay the same.
hint: Collect the ids with a Set, call db.users(ids) once, and make a Map from id to name.
test: const db = value('db'); const f = value('ordersWithNames'); db.count = 0; const r = await wait(() => f()); eq(r, [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ben' }, { id: 3, name: 'Asha' }, { id: 4, name: 'Chitra' }], 'The result'); ok(db.count <= 2, `That took ${db.count} queries.`)
start:
const people = { 7: 'Asha', 8: 'Ben', 9: 'Chitra' };
const db = {
  count: 0,
  async orders() { this.count++; return [{ id: 1, user: 7 }, { id: 2, user: 8 }, { id: 3, user: 7 }, { id: 4, user: 9 }]; },
  async user(id) { this.count++; return { id, name: people[id] }; },
  async users(ids) { this.count++; return ids.map(id => ({ id, name: people[id] })); },
};

async function ordersWithNames() {
  const result = [];
  for (const o of await db.orders()) {
    const user = await db.user(o.user);
    result.push({ id: o.id, name: user.name });
  }
  return result;
}
sol:
const people = { 7: 'Asha', 8: 'Ben', 9: 'Chitra' };
const db = {
  count: 0,
  async orders() { this.count++; return [{ id: 1, user: 7 }, { id: 2, user: 8 }, { id: 3, user: 7 }, { id: 4, user: 9 }]; },
  async user(id) { this.count++; return { id, name: people[id] }; },
  async users(ids) { this.count++; return ids.map(id => ({ id, name: people[id] })); },
};

async function ordersWithNames() {
  const orders = await db.orders();
  const users = await db.users([...new Set(orders.map(o => o.user))]);
  const names = new Map(users.map(u => [u.id, u.name]));
  return orders.map(o => ({ id: o.id, name: names.get(o.user) }));
}
```
```task p2 | Two requests at once add to the same balance, and one of them gets lost. Write `lock(fn)`: it runs async functions strictly one after the other, and gives back their results. An error in one must not stop the next.
hint: Keep a promise `last`. const run = last.then(fn); last = run.catch(() => {}); return run;
test: const l = value('lock'), log = []; const job = (n, ms) => async () => { log.push('start ' + n); await sleep(ms); log.push('end ' + n); return n; }; eq(await wait(() => Promise.all([l(job(1, 15)), l(job(2, 1))])), [1, 2], 'The results'); eq(log, ['start 1', 'end 1', 'start 2', 'end 2'], 'The order')
test: const l = value('lock'); const e = await fails(() => l(async () => { throw new Error('x'); })); eq(e?.message, 'x', 'The error must reach the caller'); eq(await wait(() => l(async () => 'next')), 'next', 'The job after an error'); eq(logs.at(-1), 'balance 30', 'The last line of the log')
start:
let balance = 0;

function lock(fn) {
  return fn();
}

async function add(amount) {
  const now = balance;
  await new Promise(r => setTimeout(r, 5));
  balance = now + amount;
}

await Promise.all([lock(() => add(10)), lock(() => add(20))]);
console.log('balance', balance);
sol:
let balance = 0;

let last = Promise.resolve();
function lock(fn) {
  const run = last.then(fn);
  last = run.catch(() => {});
  return run;
}

async function add(amount) {
  const now = balance;
  await new Promise(r => setTimeout(r, 5));
  balance = now + amount;
}

await Promise.all([lock(() => add(10)), lock(() => add(20))]);
console.log('balance', balance);
```
```quiz After some hours the app no longer answers anything that needs the database. No errors, little CPU. What do you check first?
* Whether connections are not given back to the pool | All are borrowed, and everybody waits in line. Look for a missing release in finally.
- Whether the event loop is blocked | Then the CPU would be busy, and also requests without a database would hang.
- Whether there are enough cores | With little CPU that isn't the problem.
```
?* What is connection pooling?
Some open connections are kept and shared. Requests borrow one and give it back. This saves the slow start of a connection and protects the database from too many.
?* What is the N+1 problem?
One query for the list, and one more for each row. Cure: a join, `IN`, or a loader that collects ids (DataLoader).
?* Can there be race conditions in Node?
Yes. Between two `await`s other requests run. Read, wait, write is not safe. Do it in one step in the database, in a transaction, or with a lock.
? How do you do a transaction with a pool?
Borrow **one** connection, run all queries on it, `COMMIT` or `ROLLBACK`, and give it back in `finally`.
? What is cache aside?
The app looks into the cache first, and on a miss into the database, and then fills the cache. When data changes, it deletes the key.
? What is a cache stampede?
A popular key ends, and all requests go to the database at once. Against it: share the running promise, a lock, or end times with a little chance.
? ORM or plain SQL?
An ORM is quick to write and gives types. Plain SQL shows what really happens. Many use an ORM for the simple things and SQL for reports. Whichever it is: look at the queries it makes.
? How do you handle a database that is away for a moment?
Short time limits, some tries with growing breaks, and a **circuit breaker** that stops asking for a while when everything fails.
?+ Where should state live in a Node app?
Not in the process. Sessions, counters and locks belong into Redis or a database. Then each request can go to any copy, and a restart loses nothing.
