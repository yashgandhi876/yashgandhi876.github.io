= Without an index, MongoDB opens every folder in the cabinet to find yours. With one, it has a sorted list that says in which drawer to look.
## The difference, measured
We filled a real MongoDB 9.0 server with 100,000 orders and asked for the 20 orders of one customer.
| | Documents read | Time |
|---|---|---|
| no index | 100,000 | 27 ms |
| index on `customerId` | 20 | 1 ms |
Inside, an index is a sorted tree, a B-tree, as in SQL. You can walk through one in the [SQL guide](https://yashgandhi.app/sql-field-guide/indexes.html). Here we look at what is special in MongoDB.
```js Create one
db.orders.createIndex({ customerId: 1 });
db.orders.createIndex({ status: 1, placed: -1 });
```
`1` sorts upwards, `-1` downwards. For one field it makes no difference, because an index can be read in both directions.
## Ask the database what it did
`explain('executionStats')` runs the query and shows the work. This is a shortened answer from the same server:
```show Without an index
db.orders.find({ customerId: 7 }).explain('executionStats');

{ stage: 'COLLSCAN', nReturned: 20, totalKeysExamined: 0, totalDocsExamined: 100000 }
```
```show With an index
{ stage: 'FETCH', inputStage: { stage: 'IXSCAN', indexName: 'customerId_1' },
  nReturned: 20, totalKeysExamined: 20, totalDocsExamined: 20 }
```
| Word | Means |
|---|---|
| `COLLSCAN` | reads the whole collection |
| `IXSCAN` | reads a part of an index |
| `FETCH` | gets the documents that the index points to |
| `SORT` | sorts in memory, because no index gave the order |
> Compare `nReturned` with `totalDocsExamined`. If you read 100,000 to return 20, an index is missing or is the wrong one. The best is close to 1 to 1.
## The order of the fields: E, S, R
An index on several fields is sorted by the first, then the second, like a phone book. It helps queries that use the fields **from the left**. In which order should they stand?
**E**quality first, then **S**ort, then **R**ange. The query: paid orders with a total of at least 500, the newest 10.
@demo esr
Why is the range last? After the equal fields, the index holds the documents in the order you want, and the database can stop after 10. If the range comes before the sort, the dates are mixed up. It must collect all 30,000 matches and sort them.
! ESR is a good first guess, not a law. If the range leaves only a handful of documents, putting it before the sort can be faster. Test with real data.
## An index on an array
If the field is an array, each element gets its own entry. This is a **multikey** index. It makes `{ tags: 'vip' }` fast. The price: a document with 50 tags has 50 entries, and each write changes them.
! One index can't contain two array fields. MongoDB refuses to combine every element of one with every element of the other.
## An index that knows everything
If the index has all the fields that the query needs, the documents aren't read at all. This is a **covered query**.
```show An index on customerId and total answers this alone
db.orders.find({ customerId: 7 }, { _id: 0, customerId: 1, total: 1 });

{ stage: 'PROJECTION_COVERED', totalKeysExamined: 20, totalDocsExamined: 0 }
```
Don't forget `_id: 0`. Without it, MongoDB has to fetch the documents only for the `_id`.
## Special kinds
| Kind | For |
|---|---|
| unique | no two documents with the same value |
| partial | only some documents, for example `status: 'pending'`: small and quick |
| TTL | deletes documents some time after a date: sessions, codes |
| text | words in a text |
| 2dsphere | places on a map, “near me” |
| hashed | spreads values evenly, mostly for [sharding](sharding.html) |
| wildcard | fields whose names you don't know in advance |
```js! A unique index protects you, also from old mistakes
db.newsletter.createIndex({ email: 1 }, { unique: true });
```
Rhea and Amit signed up more than once, so the index can't be created. Clean up first.
! In a unique index, a missing field counts as `null`. So only **one** document may lack the field. If the field is optional, use a partial index.
The TTL cleaner wakes up once a minute. So a document can live a little longer than its time. Don't use it as an exact clock.
## More indexes are not better
Each insert must also be written to every index, and indexes want to stay in memory. A collection can have 64 indexes, but if you need more than a few, look for ones that repeat each other. An index on `{ a: 1 }` is not needed when `{ a: 1, b: 1 }` exists.
`$indexStats` shows how often each one is used. Hide an index before you drop it: the planner ignores it, and you can bring it back at once.
```task i1 | Create the best single index for this question: the orders of one customer, the newest first.
hint: Equality first, then sort.
sol:
db.orders.createIndex({ customerId: 1, placed: -1 });
```
```quiz There is an index on `{ status: 1, placed: -1 }`. Which query gets little help from it?
* `find({ placed: { $gt: … } })` | The first field is missing, so the matching entries are spread over the whole index.
- `find({ status: 'paid' })` | The first field alone is enough.
- `find({ status: 'paid' }).sort({ placed: -1 })` | This is what the index was made for.
```
?* What types of indexes does MongoDB have?
Single field, compound, multikey for arrays, text, geospatial, hashed and wildcard. Properties such as unique, partial, sparse and TTL can be added.
?* What is the ESR rule?
In a compound index, put fields compared for equality first, then the sort fields, then range fields. The index then gives the right order, and the query can stop early.
?* How do you find out why a query is slow?
`explain('executionStats')`: look for `COLLSCAN` and `SORT`, and compare `nReturned` with `totalDocsExamined`. The profiler or the slow query log shows which queries to look at first.
?* What is a covered query?
A query answered from the index alone. All fields in the filter and in the projection are in the index, and `_id` is left out or is part of it.
?* What is a TTL index?
An index on a date field that makes MongoDB delete documents after a number of seconds. It is used for sessions, tokens and logs. The deletion isn't exact to the second.
? What is a multikey index?
An index on an array field, with one entry for each element. One index can include only one array field per document.
? What is the difference between a sparse and a partial index?
A sparse index leaves out documents without the field. A partial index takes only documents that match a condition, so it can do the same and more. Partial is recommended.
? Can MongoDB use two indexes for one query?
Yes, it can combine them, mostly for `$or`, where each part uses its own index. For normal queries, one good compound index is better.
? What happens during an index build on a busy collection?
Since version 4.2, reads and writes go on, with a short lock at the start and at the end. It still costs disk and memory, so do it at a quiet time.
?+ You sort by `{ a: 1, b: -1 }`, and the index is `{ a: 1, b: 1 }`. Does it help?
Not for the full order. An index can be read forwards or backwards, but not one field each way. `{ a: 1, b: -1 }` or `{ a: -1, b: 1 }` would work.
?+ Why does the planner choose a bad index, and what can you do?
It tries candidates for a short time and keeps the winner in a cache. If the data is uneven, the winner for one value is bad for another. Improve the indexes first. As a last step, use `hint()` or query settings to fix the choice.
