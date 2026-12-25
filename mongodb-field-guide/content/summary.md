## Say it in one line
| Topic | One line |
|---|---|
| Document, collection | one record as BSON; a group of them without fixed columns |
| Size limit | 16 MB per document |
| `_id` | unique, never changes; `ObjectId` is 12 bytes and starts with the time |
| `{ x: null }` | finds null **and** missing; `$exists` tells them apart |
| Two conditions on one array element | `$elemMatch` |
| `$push` or `$addToSet` | always add, or only if it isn't there |
| Upsert | update it, or create it |
| Atomic | always for one document; for several, use a transaction |
| `$match` | first in the pipeline, and again after `$group` as `HAVING` |
| `$unwind` | one document per element; drops empty arrays by default |
| `$lookup` | a left join; the result is always an array |
| `'$x'` or `'$$x'` | a field, or a variable |
| Embed | read together, one owner, limited in number |
| Reference | shared, large, unlimited, or used alone |
| ESR | equality, sort, range: the order of fields in an index |
| `COLLSCAN` or `IXSCAN` | reads everything, or uses an index |
| Covered query | the index has all the fields; leave out `_id` |
| Replica set | same data, for safety; a majority elects the primary |
| Sharding | different data on each server, for size |
| `w: 'majority'` | the write survives a failover |
| Good shard key | many values, evenly used, not only growing, in your queries |
| Injection | an object where you expected a text; check types |
## Four pipelines to know by heart
```js Total per group, filtered before and after
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$customerId', spent: { $sum: '$total' } } },
  { $match: { spent: { $gt: 500 } } },
  { $sort: { spent: -1 } }
]);
```
```js Sold per product, from inside the arrays
db.orders.aggregate([
  { $unwind: '$items' },
  { $group: { _id: '$items.name', packs: { $sum: '$items.qty' } } },
  { $sort: { packs: -1, _id: 1 } }
]);
```
```js Customers without orders
db.customers.aggregate([
  { $lookup: { from: 'orders', localField: '_id', foreignField: 'customerId', as: 'orders' } },
  { $match: { orders: { $size: 0 } } },
  { $project: { name: 1 } }
]);
```
```js The best of each group
db.employees.aggregate([
  { $setWindowFields: { partitionBy: '$dept', sortBy: { salary: -1 }, output: { place: { $rank: {} } } } },
  { $match: { place: 1 } },
  { $project: { _id: 0, dept: 1, name: 1, salary: 1 } }
]);
```
## Five minutes before the interview
- For design questions, start with: which queries, how many, how often?
- Say why you embed or reference. The reason counts more than the choice.
- Ask about ties, missing fields and empty arrays.
- Name the index that your query needs.
- If you copied a field, say who keeps it up to date.
