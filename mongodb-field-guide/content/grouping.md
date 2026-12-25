= Put all receipts of one customer on one pile, and write the sum on top. `$group` makes the piles. `$unwind` cuts a receipt into its lines first, so you can also make piles per product.
## Make piles with $group
`_id` says what belongs together. The other fields say what to calculate for each pile.
```js Orders and money for each status
db.orders.aggregate([
  { $group: { _id: '$status', orders: { $sum: 1 }, money: { $sum: '$total' } } },
  { $sort: { _id: 1 } }
]);
```
| Accumulator | Gives |
|---|---|
| `$sum: 1` | how many documents |
| `$sum: '$total'` | the sum of a field |
| `$avg`, `$min`, `$max` | average, smallest, largest |
| `$push` | an array of all values |
| `$addToSet` | an array of the different values |
| `$first`, `$last` | the value of the first or last document, so sort before |
Everything in one pile? Use `_id: null`.
```js One number for all paid orders
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: null, average: { $avg: '$total' }, largest: { $max: '$total' } } }
]);
```
## Group by two things
```js Per customer and status
db.orders.aggregate([
  { $group: { _id: { customer: '$customerId', status: '$status' }, n: { $sum: 1 } } },
  { $sort: { '_id.customer': 1, '_id.status': 1 } }
]);
```
## Filter the piles
A `$match` after the group sees the piles, not the orders. It is SQL's `HAVING`.
```js Customers with two or more paid orders
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$customerId', n: { $sum: 1 } } },
  { $match: { n: { $gte: 2 } } },
  { $sort: { _id: 1 } }
]);
```
## Cut arrays open with $unwind
How many packs of each product were sold? The answer is **inside** the arrays. `$unwind` makes one document out of each element. Then you can group.
@demo unwind
```js Packs per product, best first
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $unwind: '$items' },
  { $group: { _id: '$items.name', packs: { $sum: '$items.qty' } } },
  { $sort: { packs: -1, _id: 1 } }
]);
```
! After `$unwind`, the order's `total` is repeated in each copy. If you sum `total` now, you count it several times. Sum `items.qty` times `items.price`, or calculate the total before you unwind.
```js The mistake: order 101 is counted twice
db.orders.aggregate([ { $match: { _id: 101 } }, { $unwind: '$items' }, { $group: { _id: null, wrong: { $sum: '$total' } } } ]);
```
! `$unwind` also **drops** documents whose array is empty or missing. Keep them with the long form: `{ $unwind: { path: '$tags', preserveNullAndEmptyArrays: true } }`.
```js 5 customers go in. How many come out?
db.customers.aggregate([ { $unwind: '$tags' }, { $group: { _id: '$name' } }, { $count: 'customers' } ]);
db.customers.aggregate([ { $unwind: { path: '$tags', preserveNullAndEmptyArrays: true } }, { $group: { _id: '$name' } }, { $count: 'customers' } ]);
```
## Without unwinding
For a sum inside one document you don't need to cut and group again. `$sum` also works on an array.
```js Packs per order
db.orders.aggregate([ { $match: { _id: { $lte: 104 } } }, { $project: { packs: { $sum: '$items.qty' } } } ]);
```
## Ranges
`$bucket` groups by ranges, for example for a chart.
```js Small, middle and large orders
db.orders.aggregate([
  { $bucket: { groupBy: '$total', boundaries: [0, 200, 500, 1000], output: { orders: { $sum: 1 } } } }
]);
```
Each `_id` is the lower edge. 500 belongs to the group that starts at 500.
```task g1 | For each `customerId`, how much money did the paid orders bring? Fields: `_id` and `spent`.
hint: $match first, then $group with $sum.
sol:
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$customerId', spent: { $sum: '$total' } } }
]);
```
```task g2 | For each product `category`: the number of products `n` and the highest price `top`.
hint: Two accumulators in one $group.
sol:
db.products.aggregate([
  { $group: { _id: '$category', n: { $sum: 1 }, top: { $max: '$price' } } }
]);
```
```task g3 | How often is each tag used by the customers? Fields: `_id` and `n`, the most used first.
hint: Unwind the tags, group by the tag, sort by n.
order: n
sol:
db.customers.aggregate([
  { $unwind: '$tags' },
  { $group: { _id: '$tags', n: { $sum: 1 } } },
  { $sort: { n: -1 } }
]);
```
```task g4 | How much money did each product bring in paid orders? Use quantity times price of the items. Fields: `_id` (the name) and `money`.
hint: { $sum: { $multiply: ['$items.qty', '$items.price'] } } after an $unwind.
after: Summing total here would count some orders twice.
sol:
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $unwind: '$items' },
  { $group: { _id: '$items.name', money: { $sum: { $multiply: ['$items.qty', '$items.price'] } } } }
]);
```
```quiz 10 orders with 3 items each go into `$unwind: '$items'`. How many documents come out?
* 30 | One for each item. Each one carries a copy of the order's other fields.
- 10 | That is what goes in.
- 3 | Nothing is grouped here.
```
?* How do you do a `GROUP BY` in MongoDB?
With the stage `$group`. `_id` holds the field or fields to group by, and accumulators such as `$sum`, `$avg` and `$push` calculate a value per group.
?* What does `$unwind` do?
It turns one document with an array into one document per element. The other fields are copied. It is needed to group by something inside an array.
?* How do you write `HAVING`?
A second `$match` after the `$group`.
? How do you count the documents in each group?
`{ $sum: 1 }`, or `{ $count: {} }` as an accumulator in newer versions.
? What happens to documents with an empty array in `$unwind`?
They disappear, like in an inner join. `preserveNullAndEmptyArrays: true` keeps them.
? What does `_id: null` mean in `$group`?
One group for everything, for a grand total.
? What is the difference between `$push` and `$addToSet` in a group?
`$push` collects all values, also repeated ones. `$addToSet` collects each different value once, in no promised order.
?+ Why is a big `$push` in a group dangerous?
The collected array sits in one document. It can reach the limit of 16 MB, or use a lot of memory. Collect only what you need, or keep the first few with `$firstN` or `$topN`.
?+ How do you get the newest order of each customer?
Sort by date downwards and take `$first` in the group, or use `$top` with its own `sortBy`. With an index on `{ customerId: 1, placed: -1 }`, MongoDB can jump from customer to customer.
