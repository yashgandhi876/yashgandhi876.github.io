= You take money from one envelope and put it into another. If the phone rings in between, the money must not disappear. Either both steps happen, or none.
## One document is always safe
A write to **one** document is atomic, even if it changes many fields and array elements. So a good design often makes transactions unnecessary: what must change together lives in one document.
```js Status and history change together or not at all
db.orders.updateOne({ _id: 106 }, { $set: { status: 'paid' }, $push: { history: { status: 'paid', at: ISODate('2026-03-10') } } });
db.orders.findOne({ _id: 106 }, { status: 1, history: 1 });
```
## Two people at the same moment
Two customers want the last cup. Play the two ways to write the code, step by step.
@demo race
> Never read a value, calculate in your code, and write the result back. Let the database do it: put the condition into the **filter** and the change into `$inc`.
If the calculation is too complicated for that, use a **version number**. Read version 7, and write with the filter `{ _id: 1, version: 7 }` and `$inc: { version: 1 }`. If somebody was faster, nothing matches, and you start again. This is **optimistic locking**.
## Transactions over several documents
Money moves from one account to another: two documents. Now you need a transaction.
```show The idea, in the shell
const s = db.getMongo().startSession();
s.startTransaction();
const accounts = s.getDatabase('bank').accounts;
accounts.updateOne({ _id: 'asha', money: { $gte: 100 } }, { $inc: { money: -100 } });
accounts.updateOne({ _id: 'bilal' }, { $inc: { money: 100 } });
s.commitTransaction();        // or s.abortTransaction()
```
| Fact | What it means for you |
|---|---|
| needs a replica set or a sharded cluster | a single server without replication can't do it |
| sees one moment | a snapshot: later changes by others are invisible inside |
| two transactions write the same document | one gets a `WriteConflict` and has to try again |
| ends after 60 seconds by default | keep it short, never wait for a person inside |
A `WriteConflict` is normal. MongoDB marks it as `TransientTransactionError`, which means: run the whole transaction again. The drivers' function `withTransaction` does this for you.
~ “First I try to put what changes together into one document. For real changes across documents, such as a transfer, I use a transaction, keep it short, and retry on a conflict.”
## Input can be an attack
In SQL, attackers add text to a query. In MongoDB they send an **object** where you expect a text. A login form sends this JSON instead of a password:
```js “The password is not empty” is true for everybody
db.users.insertOne({ name: 'admin', password: 'a-secret-hash' });
db.users.find({ name: 'admin', password: { $ne: '' } });
```
@demo operator
- Check that the value is a **text** before it goes into a filter. Schemas in Mongoose or a checking library do this.
- Never put user input into `$where` or other places that run JavaScript.
- Never compare passwords in the query. Find the user by name, then check the password with a hash function.
## Listen to changes
A **change stream** tells your application about every insert, update and delete, as it happens. You can keep a search index up to date or send a notification, without asking every second. It reads the oplog, so it needs a replica set. After a break, a **resume token** lets it go on where it stopped.
## How it is stored
The storage engine is called **WiredTiger**. Three facts are enough for most interviews:
- It locks **single documents**, not whole collections. People who write different documents don't wait for each other.
- Every change is first written to a **journal**. After a crash, the server repeats it from there.
- Data is **compressed** on disk, and the part you use often stays in a cache in memory. If your indexes and active documents fit into memory, queries are fast.
## Three habits that keep you safe
1. Turn on access control, and give each application only the rights it needs. Never let a database be reached from the open internet.
2. Encrypt the connection, and the disk.
3. Make backups, and test that you can restore them. A replica set is **not** a backup: a wrong `deleteMany` is copied to all members within moments.
```task x1 | Take 2 pieces of “Cold Brew” from the stock, but only if at least 2 are left. The stock is in products: first set `stock` of product 4 to 3 with one statement, then take 2 with a second statement whose filter protects you.
hint: updateOne with the filter { _id: 4, stock: { $gte: 2 } } and $inc: { stock: -2 }.
state: db.products.find();
sol:
db.products.updateOne({ _id: 4 }, { $set: { stock: 3 } });
db.products.updateOne({ _id: 4, stock: { $gte: 2 } }, { $inc: { stock: -2 } });
```
```task x2 | Optimistic locking: product 1 has no version yet. Set `version` to 1. Then change its `price` to 130 and add 1 to `version`, but only if `version` is still 1.
hint: Two updates. The filter of the second one contains version: 1.
state: db.products.find();
after: If someone else had changed it, the second update would match nothing.
sol:
db.products.updateOne({ _id: 1 }, { $set: { version: 1 } });
db.products.updateOne({ _id: 1, version: 1 }, { $set: { price: 130 }, $inc: { version: 1 } });
```
```quiz Two requests run `updateOne({ _id: 1 }, { $inc: { likes: 1 } })` at the same time. What is the result?
* Both are counted | Each `$inc` is atomic. The second one works on the result of the first.
- One is lost | That happens if you read, add in your code and write back.
- One gets an error | Single updates are repeated inside the server. You don't see the conflict.
```
?* Does MongoDB support ACID transactions?
Yes. Changes to one document always were atomic. Transactions over several documents exist since 4.0 on replica sets and since 4.2 on sharded clusters.
?* When do you need a multi-document transaction?
When several documents must change together and can't be one document, such as a transfer between accounts. If you need them all the time, look at the design again.
?* How do you avoid lost updates?
Use atomic operators such as `$inc` with a condition in the filter. For complicated changes, use a version field, or a transaction.
?* What is NoSQL injection?
An attacker sends an object with an operator, such as `{ "$ne": "" }`, where the code expects a text. The condition becomes true for everybody. Check the types of all input.
? What is a change stream?
A live feed of changes in a collection, database or cluster, based on the oplog. It can continue after a break with a resume token.
? What is WiredTiger?
MongoDB's default storage engine. It locks per document, writes a journal for crash safety, compresses data and keeps a cache in memory.
? Is a replica set a backup?
No. It protects against a broken server, not against a wrong command or an attacker, because mistakes are copied too. You need separate backups, and tested restores.
? What happens when two transactions change the same document?
The first one to write holds it. The other one gets a `WriteConflict` and must be tried again from the start.
?+ Why are long transactions bad?
MongoDB has to keep old versions of the data for their snapshot, which fills the cache. Conflicts become more likely, and after 60 seconds the server stops them by default.
?+ How do you save data to MongoDB and send a message to Kafka, without losing one of them?
With the outbox pattern: write the data and an “event to send” in one transaction or one document. A separate process, often a change stream, sends the event. The message can arrive twice, so the receiver must cope with repeats.
