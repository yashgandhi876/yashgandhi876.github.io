= Interview problems look new, but most of them are one of a few old friends in other clothes. Learn the idea behind each one, and you will recognise it.
## How to begin
1. Say what **one document of the result** is: one per customer? One per product?
2. Ask about the edges: equal values, missing fields, empty arrays.
3. Build the pipeline stage by stage, and say what comes out of each one.
| You hear | Think of |
|---|---|
| “per”, “for each” | `$group` |
| “the best of each” | a rank with `$setWindowFields`, or `$sort`, `$group` and `$first` |
| “who never”, “without” | `$lookup`, then an empty array |
| “duplicates” | `$group` with a count, then `$match` |
| “inside the list” | `$unwind`, or `$filter` |
| “up to now”, “compared with the one before” | a window |
## The second highest salary
The trap: if two people share the first place, `skip(1)` gives the highest salary again. Make one group per **different** salary first.
```js The second highest different salary
db.employees.aggregate([
  { $group: { _id: '$salary' } },
  { $sort: { _id: -1 } },
  { $skip: 1 },
  { $limit: 1 }
]);
```
```task q1 | Show the `name` of everyone who earns the second highest **different** salary. No `_id`.
hint: $denseRank over all employees, then $match the place 2.
sol:
db.employees.aggregate([
  { $setWindowFields: { sortBy: { salary: -1 }, output: { place: { $denseRank: {} } } } },
  { $match: { place: 2 } },
  { $project: { _id: 0, name: 1 } }
]);
```
## The best of each group
```js The highest paid person per department, if there are no ties
db.employees.aggregate([
  { $sort: { salary: -1 } },
  { $group: { _id: '$dept', name: { $first: '$name' }, salary: { $first: '$salary' } } },
  { $sort: { _id: 1 } }
]);
```
Short and common. But if two people share the first place, one of them is missing. Ask your interviewer whether that is fine.
```task q2 | Show `dept`, `name` and `salary` of the best paid people of each department, **including ties**. No `_id`.
hint: partitionBy: '$dept', $rank or $denseRank, then place 1.
sol:
db.employees.aggregate([
  { $setWindowFields: { partitionBy: '$dept', sortBy: { salary: -1 }, output: { place: { $rank: {} } } } },
  { $match: { place: 1 } },
  { $project: { _id: 0, dept: 1, name: 1, salary: 1 } }
]);
```
## Find duplicates
```task q3 | Which emails are in `newsletter` more than once? Fields: `_id` (the email) and `n`.
hint: Group by the email, count, and match n greater than 1.
after: To delete the extra ones, also collect the ids with $push, keep the first and delete the rest. Then add a unique index.
sol:
db.newsletter.aggregate([
  { $group: { _id: '$email', n: { $sum: 1 } } },
  { $match: { n: { $gt: 1 } } }
]);
```
## Those who never did it
```task q4 | Show the `name` of every customer without a **paid** order. A cancelled or pending order doesn't count. No `_id`.
hint: Put a pipeline with { $match: { status: 'paid' } } inside the $lookup.
after: Filtering after the $lookup would be harder, because the array also holds the other orders.
sol:
db.customers.aggregate([
  { $lookup: { from: 'orders', localField: '_id', foreignField: 'customerId', as: 'paid', pipeline: [ { $match: { status: 'paid' } } ] } },
  { $match: { paid: { $size: 0 } } },
  { $project: { _id: 0, name: 1 } }
]);
```
## The most popular item
```task q5 | Which products were sold most, counted in packs, over all orders that are not cancelled? Show `_id` (the name) and `packs` for the best **place**, including ties.
hint: Unwind, group, then rank the groups with $setWindowFields.
sol:
db.orders.aggregate([
  { $match: { status: { $ne: 'cancelled' } } },
  { $unwind: '$items' },
  { $group: { _id: '$items.name', packs: { $sum: '$items.qty' } } },
  { $setWindowFields: { sortBy: { packs: -1 }, output: { place: { $rank: {} } } } },
  { $match: { place: 1 } },
  { $project: { packs: 1 } }
]);
```
## Rows into columns
```task q6 | One document per `customerId` with the fields `_id`, `paid` and `cancelled`: the **sum of total** for each status, 0 if there is none.
hint: $sum with a $cond that gives '$total' or 0.
sol:
db.orders.aggregate([
  { $group: { _id: '$customerId',
      paid: { $sum: { $cond: [ { $eq: ['$status', 'paid'] }, '$total', 0 ] } },
      cancelled: { $sum: { $cond: [ { $eq: ['$status', 'cancelled'] }, '$total', 0 ] } } } }
]);
```
## Does the total agree with the items?
```task q7 | Find orders whose `total` is **not** the sum of quantity times price of their items. Show only `_id`. In the visible data there is none, so first change the total of order 102 to 999 with an update, then search.
hint: $expr with $ne, and a $sum over a $map.
after: A check like this is useful after a migration.
sol:
db.orders.updateOne({ _id: 102 }, { $set: { total: 999 } });
db.orders.find({ $expr: { $ne: ['$total', { $sum: { $map: { input: '$items', as: 'i', in: { $multiply: ['$$i.qty', '$$i.price'] } } } }] } }, { _id: 1 });
```
## Everyone who has all of them
```task q8 | Show the `name` of the customers who have **both** tags, `tea` and `vip`. No `_id`.
hint: This one doesn't need a pipeline.
sol:
db.customers.find({ tags: { $all: ['tea', 'vip'] } }, { _id: 0, name: 1 });
```
## Compared with the time before
```js Each paid month next to the month before
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: { $dateToString: { date: '$placed', format: '%Y-%m' } }, money: { $sum: '$total' } } },
  { $setWindowFields: { sortBy: { _id: 1 }, output: { before: { $shift: { output: '$money', by: -1, default: 0 } } } } },
  { $project: { money: 1, change: { $subtract: ['$money', '$before'] } } }
]);
```
## Design questions, in five minutes
| “Design …” | A good start |
|---|---|
| a shop | product; order with copied items; customer apart; stock changed with a condition in the filter |
| a chat | one document per message, index on `{ chatId: 1, _id: -1 }`; last message copied into the chat for the list |
| a blog | post with the author's name; comments apart; the newest few inside |
| sensor data | time series collection; TTL to delete old data |
| likes | a collection `{ postId, userId }` with a unique index, and a counter in the post |
```quiz An interviewer asks for “the last order of each customer”. What do you ask first?
* What if two orders have the same time, and should customers without orders appear? | Such questions show that you think about the edges, and they change the pipeline.
- Which version of MongoDB it is | It can matter, but it isn't the first question.
- Nothing, start typing | You may solve another problem than the one they meant.
```
?* How do you find the second highest value?
Group by the value to remove repeats, sort downwards, skip one and take one. Or use `$denseRank` and match place 2, if you also need the documents.
?* How do you get the top N of each group?
`$setWindowFields` with `partitionBy`, a sort and a rank, then a `$match` on the rank. In a `$group`, `$topN` does it too.
?* How do you find and remove duplicates?
Group by the field, count, and collect the `_id`s. Keep one of each and delete the others. Then create a unique index, so it can't happen again.
? How do you find customers without orders?
`$lookup` the orders and keep the customers whose array is empty.
? How do you turn rows into columns?
A `$group` with a conditional `$sum` for each column.
? How would you design a “like” button?
One document per like with a unique index on post and user, so nobody can like twice, and a counter in the post changed with `$inc`. Both can be changed in one transaction, or the counter can be repaired from time to time.
? How would you store a tree, such as categories?
Store the parent's id in each node, which is simple to change, or the list of all ancestors, which finds a whole branch with one indexed query.
?+ How would you test that your pipeline is right?
With a small set of data that contains the edges: ties, missing fields, empty arrays and one normal case. Then look at the result after each stage.
?+ Your pipeline works on 100 documents. What do you check before it runs on 100 million?
`explain`, the index for the first `$match`, how many documents reach `$group` and `$lookup`, memory use, and whether the result can be prepared ahead with `$merge`.
