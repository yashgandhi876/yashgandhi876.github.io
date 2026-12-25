= To change a document, you send a small order: “set the city to Goa”, “add 1 to the quantity”. MongoDB does it in place. You don't send the whole document back.
## Insert
```js One, and several
db.customers.insertOne({ _id: 6, name: 'Lata', city: 'Goa' });
db.customers.insertMany([{ _id: 7, name: 'Om' }, { _id: 8, name: 'Pari' }]);
db.customers.countDocuments({});
```
```js! The same _id twice
db.customers.insertOne({ _id: 1, name: 'Somebody else' });
```
The collection doesn't have to exist. The first insert creates it. So a typing mistake in the name doesn't give an error, it gives a new collection.
## Update: which one, and what
The first object says which document, the second one says what to do. Choose an operator and see what happens to the document.
@demo update
| Operator | Does |
|---|---|
| `$set`, `$unset` | writes a field, removes a field |
| `$inc`, `$mul` | adds to a number, multiplies it |
| `$min`, `$max` | writes only if the new value is smaller, or larger |
| `$push`, `$addToSet` | adds to an array; the second one only if it isn't there yet |
| `$pull`, `$pop` | removes matching elements; removes the first or the last one |
| `$rename`, `$currentDate` | renames a field, writes the current date |
```js Two changes in one step
db.customers.updateOne({ name: 'Amit' }, { $set: { city: 'Goa' }, $addToSet: { tags: 'vip' } });
db.customers.findOne({ name: 'Amit' });
```
`matchedCount` says how many were found, `modifiedCount` how many really changed. Matched 1 and modified 0 means that the value was already right.
! `updateOne` changes the **first** match and stops. `updateMany` changes all of them. And without an operator such as `$set`, MongoDB refuses:
```js! Forgot $set
db.customers.updateOne({ name: 'Amit' }, { city: 'Goa' });
```
`replaceOne` is the command that really swaps the whole document. Everything you don't write is gone, except `_id`.
## Change an element inside an array
You want to change one item of an order. The `$` stands for “the element that my filter found”.
```js One more Masala Tea in order 101
db.orders.updateOne({ _id: 101, 'items.name': 'Masala Tea' }, { $inc: { 'items.$.qty': 1, total: 120 } });
db.orders.findOne({ _id: 101 }, { total: 1, items: 1 });
```
`$[]` means all elements. `$[x]` means those that fit a named filter:
```js 10 off for every item above 300, in all orders
db.orders.updateMany({}, { $inc: { 'items.$[x].price': -10 } }, { arrayFilters: [{ 'x.price': { $gt: 300 } }] });
db.orders.find({ 'items.price': 310 }, { items: 1 });
```
## Upsert: update it, or create it
With `upsert: true`, MongoDB updates the document if it exists, and creates it if it doesn't. Counters are the classic example.
```js Run it twice in your head: first it creates, then it counts
db.visits.updateOne({ _id: 'home' }, { $inc: { count: 1 }, $setOnInsert: { since: ISODate('2026-03-01') } }, { upsert: true });
db.visits.updateOne({ _id: 'home' }, { $inc: { count: 1 }, $setOnInsert: { since: ISODate('2026-04-01') } }, { upsert: true });
db.visits.find();
```
`$setOnInsert` only writes when the document is new, so `since` keeps the first date.
## All or nothing, for one document
A change to **one document** is **atomic**: other people see it completely or not at all, even if it touches ten fields. So a good filter can protect you. “Take one from the stock, but only if there is one”:
```js Sell the last one only once
db.stock.insertOne({ _id: 'cup', left: 1 });
db.stock.updateOne({ _id: 'cup', left: { $gte: 1 } }, { $inc: { left: -1 } });
db.stock.updateOne({ _id: 'cup', left: { $gte: 1 } }, { $inc: { left: -1 } });
```
The second customer gets `matchedCount: 0`, and your code says “sold out”. Reading first and writing later would let both of them buy.
`findOneAndUpdate` does the same and gives you the document, before or after the change.
```js Change it and see the new version
db.products.findOneAndUpdate({ _id: 5 }, { $inc: { price: 10 } }, { returnDocument: 'after' });
```
## Delete
```js Look first, then delete
db.orders.countDocuments({ status: 'cancelled' });
db.orders.deleteMany({ status: 'cancelled' });
```
! `deleteMany({})` deletes everything. Run `countDocuments` with the same filter first. And many teams don't delete at all: they set `deletedAt`, so a mistake can be undone.
```task c1 | Raise the price of every product in the category `tea` by 10.
hint: Several documents, and add to a number.
state: db.products.find();
sol:
db.products.updateMany({ category: 'tea' }, { $inc: { price: 10 } });
```
```task c2 | Give every customer from Pune the tag `local`. Nobody may get it twice.
hint: $addToSet, not $push.
state: db.customers.find();
after: $addToSet also creates the array if it is missing.
sol:
db.customers.updateMany({ city: 'Pune' }, { $addToSet: { tags: 'local' } });
```
```task c3 | Remove the tag `vip` from everybody.
hint: Pull it out of the array.
state: db.customers.find();
sol:
db.customers.updateMany({}, { $pull: { tags: 'vip' } });
```
```task c4 | Remove the field `address` from all customers. The rest stays.
hint: The opposite of $set.
state: db.customers.find();
sol:
db.customers.updateMany({}, { $unset: { address: '' } });
```
```task c5 | Delete all cancelled orders.
hint: More than one document can match.
state: db.orders.find();
sol:
db.orders.deleteMany({ status: 'cancelled' });
```
```quiz `db.users.updateOne({ mail: 'a@b.c' }, { $set: { seen: true } }, { upsert: true })` and nobody has this address. What happens?
* A new document with `mail` and `seen` | The equal conditions of the filter become part of the new document.
- Nothing | That is the result without `upsert`.
- An error | An upsert is made for this case.
```
?* What is the difference between `updateOne`, `updateMany` and `replaceOne`?
The first changes the first match, the second all matches, both with operators such as `$set`. `replaceOne` puts a whole new document in place of the first match and keeps only `_id`.
?* What is an upsert?
An update that inserts a new document when nothing matches. `$setOnInsert` holds the fields that are only written then.
?* What is the difference between `$push` and `$addToSet`?
`$push` always adds the value. `$addToSet` adds it only if the array doesn't contain it yet.
?* Is a write in MongoDB atomic?
A write to one document always is, including its embedded objects and arrays. Writes to several documents are not, unless you use a transaction.
? How do you update one element of an array?
With the positional `$` for the element that the filter found, `$[]` for all, or `$[name]` with `arrayFilters` for those that fit a condition.
? What is the difference between `findOneAndUpdate` and `updateOne`?
Both change one document atomically. `updateOne` returns counts, `findOneAndUpdate` returns the document itself, before or after the change. It is useful for counters and job queues.
? Difference between `deleteMany({})` and `drop()`?
`deleteMany({})` removes the documents one by one and keeps the collection and its indexes. `drop()` removes the whole collection with its indexes, and is much faster.
?+ Two upserts with the same new key run at the same moment. What can go wrong?
Without a unique index, both may insert, and you have it twice. With a unique index on the key, one wins and the other gets a duplicate key error, which you can retry.
?+ What does `ordered: false` do in `insertMany`?
MongoDB goes on after an error and inserts the rest. With the default, `true`, it stops at the first error. In both cases the ones before the error stay.
