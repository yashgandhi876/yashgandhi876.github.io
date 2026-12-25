= You describe the document you are looking for, and MongoDB brings every one that matches the description. An empty description, `{}`, matches everything.
## Filter with find
```js All paid orders above 500
db.orders.find({ status: 'paid', total: { $gt: 500 } }, { status: 1, total: 1 });
```
The first object is the **filter**. Fields next to each other mean **and**. The second object is the **projection**: which fields you want back.
| Operator | Means |
|---|---|
| `{ total: 180 }` | equal to 180 |
| `$ne` | not equal |
| `$gt`, `$gte`, `$lt`, `$lte` | greater, greater or equal, less, less or equal |
| `$in: [a, b]`, `$nin: [a, b]` | one of the list, none of the list |
| `$and: [ … ]`, `$or: [ … ]`, `$nor: [ … ]` | all, at least one, or none of the filters |
| `$not` | turns a condition around |
Click the conditions on and off, and watch which orders stay.
@demo filter
```js Cancelled, or more than 600
db.orders.find({ $or: [ { status: 'cancelled' }, { total: { $gt: 600 } } ] }, { status: 1, total: 1 });
```
## Two conditions on one field
Put both in the same object. If you write the field name twice, the second one silently wins, because an object can't have the same name twice.
```js Between 180 and 500
db.orders.find({ total: { $gte: 180, $lte: 500 } }, { total: 1 });
```
! `{ total: { $gte: 180 }, total: { $lte: 500 } }` looks fine and is wrong. Only `$lte` survives. JavaScript does this before MongoDB even sees the filter.
## Choose the fields
`1` means “give me this”, `0` means “leave this out”. You can't mix them, with one exception: `_id` comes along until you say `_id: 0`.
```js Only names and prices
db.products.find({ category: 'tea' }, { _id: 0, name: 1, price: 1 });
```
> Ask only for the fields you need. Less data travels, and sometimes an index alone can answer the question. See [covered queries](indexes.html#an-index-that-knows-everything).
## Sort, skip, limit
`1` sorts upwards, `-1` downwards.
```js The two largest orders
db.orders.find({}, { total: 1 }).sort({ total: -1, _id: 1 }).limit(2);
```
`skip` leaves out the first ones, so `skip(20).limit(10)` is page 3. MongoDB still has to walk past everything it skips. Page 1000 is slow. A better way is to remember the last value and ask for what comes after it:
```js The next page: orders after number 104
db.orders.find({ _id: { $gt: 104 } }, { total: 1 }).sort({ _id: 1 }).limit(2);
```
! Without `sort`, the order is not promised. Add a unique field such as `_id` at the end of the sort. If not, documents with equal values can jump from one page to another.
## Dates and text
```js Orders placed in February 2026
db.orders.find({ placed: { $gte: ISODate('2026-02-01'), $lt: ISODate('2026-03-01') } }, { placed: 1 });
```
To save space, this page prints a date at midnight as `ISODate('2026-02-03')`. The real shell adds the time.
```js Names that start with “Cold” or contain “tea”
db.products.find({ name: /^Cold/ }, { name: 1 });
db.products.find({ name: /tea/i }, { name: 1 });
```
A regular expression that is tied to the start, `/^Cold/`, can use an index well. `/tea/i` has to look at every name.
## Count, and list the different values
```js How many, and which ones
db.orders.countDocuments({ status: 'paid' });
db.orders.distinct('status');
```
## Missing or null
Neha's city is `null`: the field exists, with no value. Nobody in this data has a field `phone`: it is missing. A filter for `null` finds both.
```js null also finds missing fields
db.customers.countDocuments({ city: null });
db.customers.countDocuments({ phone: null });
db.customers.countDocuments({ phone: { $exists: true } });
```
| Filter | Finds |
|---|---|
| `{ city: null }` | `null` or missing |
| `{ city: { $exists: true } }` | the field is there, even if it is `null` |
| `{ city: { $type: 'null' } }` | really `null`, not missing |
| `{ city: { $ne: null } }` | has a real value |
```task r1 | Show `name` and `price`, without `_id`, of all products that cost at most 180.
hint: Two objects: the filter with $lte, and the projection with _id: 0.
sol:
db.products.find({ price: { $lte: 180 } }, { _id: 0, name: 1, price: 1 });
```
```task r2 | Show the whole documents of the three cheapest products, cheapest first.
hint: Sort by price upwards, then limit.
order: price
sol:
db.products.find().sort({ price: 1 }).limit(3);
```
```task r3 | How many orders are pending or cancelled? Give one number.
hint: countDocuments with $in.
sol:
db.orders.countDocuments({ status: { $in: ['pending', 'cancelled'] } });
```
```task r4 | Show the customers who have a real city, so not `null` and not missing.
hint: null matches missing fields too. You want the opposite.
after: $ne: null removes both cases at once.
sol:
db.customers.find({ city: { $ne: null } });
```
```quiz What does `{ total: { $gt: 100 }, status: 'paid' }` mean?
* Above 100 **and** paid | Fields side by side are joined with “and”.
- Above 100 **or** paid | For that you need `$or`.
- It is an error without `$and` | `$and` is only needed for special cases, such as two `$or` blocks.
```
?* What is the difference between `find` and `findOne`?
`find` returns a cursor over all matching documents. `findOne` returns the first matching document, or `null`.
?* What is a cursor?
A pointer to the result on the server. The driver fetches documents in batches while you walk through it, so a million documents don't have to be in memory at once.
?* What is a projection?
The list of fields you want back, or want to leave out. It saves network traffic and may allow a covered query.
?* How do you do pagination in MongoDB?
`sort`, `skip` and `limit` for small lists. For deep pages, remember the last sort value and `_id` and ask for documents after them, because `skip` walks over everything it leaves out.
?* How do you find documents where a field does not exist?
`{ field: { $exists: false } }`. Note that `{ field: null }` finds missing fields and fields that are `null`.
? When do you need `$and`?
When the same operator is needed twice, for example two separate `$or` conditions. Otherwise put the conditions side by side.
? What is the difference between `$in` and `$or`?
`$in` compares one field with a list of values. `$or` combines complete conditions, also on different fields. For one field, `$in` is shorter and easier for the database.
? How do you search text without caring about capital letters?
`/tea/i` for small data. For large data, a collation or a text index, because a free regular expression reads everything.
?+ Does `{ status: { $ne: 'paid' } }` also return documents without a status?
Yes. A missing field is not equal to `'paid'`, so it matches.
?+ `countDocuments` or `estimatedDocumentCount`?
`countDocuments` really counts what matches your filter. `estimatedDocumentCount` takes the number from the collection's metadata. It is very fast, has no filter, and can be wrong after a crash.
