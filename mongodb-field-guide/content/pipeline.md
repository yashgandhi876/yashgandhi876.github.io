= Think of a factory belt. Documents ride on it, and at each station one simple thing happens: some are taken off, some are changed, some are packed together. The next station only sees what comes out of the last one.
## From one station to the next
`find` gives you documents as they are. For totals, joins and new fields you use `aggregate` with a list of **stages**.
```js Which three paid orders are the largest?
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $sort: { total: -1 } },
  { $limit: 3 },
  { $project: { total: 1, placed: 1 } }
]);
```
Walk through a longer one, station by station. The question: which customer spent the most, not counting cancelled orders?
@demo pipe
| Stage | What it does | In SQL |
|---|---|---|
| `$match` | keeps some documents | `WHERE`, or `HAVING` after a group |
| `$project` | chooses and builds fields | the `SELECT` list |
| `$set` | adds or replaces fields, keeps the rest | `SELECT *, … AS x` |
| `$unset` | removes fields | |
| `$group` | makes piles and calculates | `GROUP BY` |
| `$sort`, `$skip`, `$limit` | order and part | `ORDER BY`, `OFFSET`, `LIMIT` |
| `$unwind` | one document per array element | a join with the detail table |
| `$lookup` | brings documents from another collection | `LEFT JOIN` |
| `$count` | how many are left | `COUNT(*)` |
In SQL the order is fixed. Here **you** decide the order, and the same stage may appear twice.
## The dollar sign has two jobs
- At the **start of a name**, `$match` is a command.
- In a **text value**, `'$total'` means “the value of the field total”.
```js Add 18 percent tax to each order
db.orders.aggregate([
  { $match: { total: { $gte: 600 } } },
  { $set: { withTax: { $multiply: ['$total', 1.18] } } },
  { $project: { total: 1, withTax: 1 } }
]);
```
! Without the dollar, `'total'` is only the word “total”. This is the most common beginner's mistake in a pipeline. It gives a strange result instead of an error.
## Order changes the answer
```js Limit first, then filter
db.orders.aggregate([ { $limit: 3 }, { $match: { status: 'paid' } }, { $count: 'n' } ]);
db.orders.aggregate([ { $match: { status: 'paid' } }, { $limit: 3 }, { $count: 'n' } ]);
```
The first one looks at only three orders and finds two paid ones. The second one looks for paid orders and takes three.
## Order changes the speed
Put `$match` first. Then the index can help, and all later stations have less to do. `$sort` can use an index too, but only before the documents have been changed or grouped.
@fig funnel
> **Filter early, shape late.** `$match`, then `$sort` and `$limit`, then the heavy stages such as `$lookup` and `$group`, and `$project` at the end. Often the database moves a `$match` forward by itself. Don't rely on it.
A stage such as `$group` or `$sort` without an index has to see everything before it can pass anything on. Such a stage may use 100 MB of memory. Above that, MongoDB writes to disk, which works but is slow.
## Build new fields
`$project` can create, rename and calculate.
```js A small report
db.products.aggregate([
  { $match: { category: 'coffee' } },
  { $project: { _id: 0, title: { $toUpper: '$name' }, forTwo: { $multiply: ['$price', 2] } } }
]);
```
## Where does the result go?
Normally to you. With `$merge` or `$out` as the last stage, it is saved in a collection. That is useful for a report that takes long and is read often. `$out` replaces the whole collection, `$merge` can update what is there.
```task p1 | Show `name` and a new field `half`, which is half of the price, for all products. No `_id`.
hint: $project with $divide: ['$price', 2].
sol:
db.products.aggregate([
  { $project: { _id: 0, name: 1, half: { $divide: ['$price', 2] } } }
]);
```
```task p2 | Show the two newest paid orders, newest first. Show `_id` and `placed`.
hint: Match, sort, limit, project.
order: placed
sol:
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $sort: { placed: -1 } },
  { $limit: 2 },
  { $project: { placed: 1 } }
]);
```
```task p3 | How many orders have a total above 400? The answer is one document with the field `n`.
hint: $match, then $count with a name.
sol:
db.orders.aggregate([ { $match: { total: { $gt: 400 } } }, { $count: 'n' } ]);
```
```quiz `{ $group: { _id: 'city', n: { $sum: 1 } } }` gives one single group. Why?
* The dollar is missing in `'$city'` | Without it, every document has the same group: the word “city”.
- `$sum: 1` always gives one group | It adds 1 for each document in a group.
- `_id` has to be an `ObjectId` | In `$group`, `_id` is what you group by.
```
?* What is the aggregation pipeline?
A list of stages. Each one takes documents from the stage before, filters, changes, groups or joins them, and passes them on. It runs on the server.
?* What is the difference between `find` and `aggregate`?
`find` returns documents, or parts of them. `aggregate` can also group, join, reshape and calculate over many documents.
?* How do you make a slow pipeline faster?
`$match` first, on an indexed field. Sort with an index. Reduce the documents before `$lookup` and `$group`. Then read `explain('executionStats')` to see where the time goes.
?* What is the difference between `$project` and `$set`?
`$project` returns only the fields you list. `$set`, also called `$addFields`, keeps the document and adds or replaces fields.
? Does the order of stages matter?
Yes, for the result and for the speed. `$limit` before `$match` answers a different question. `$match` before `$group` works like `WHERE`, after it like `HAVING`.
? What does `$facet` do?
It runs several pipelines over the same documents and returns all results in one document, for example a page of products and the number of all matches. The whole result must fit in 16 MB.
? What is the difference between `$out` and `$merge`?
`$out` replaces a whole collection with the result. `$merge` adds to an existing one and can update, keep or replace matching documents.
? What happened to map-reduce?
It is the older way to aggregate, with JavaScript functions. It has been deprecated since MongoDB 5.0. Pipelines are faster and easier to read.
?+ When can `$sort` in a pipeline not use an index?
When a stage before it has changed the documents, such as `$group`, `$unwind` or a `$project` that calculates the sort field. Then it sorts in memory.
?+ What is a blocking stage?
One that must read all its input before it gives the first output: `$group`, or `$sort` without an index. `$match` and `$project` pass documents through one at a time.
