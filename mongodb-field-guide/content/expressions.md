= A pipeline can also calculate: turn a number into a word, take the month out of a date, or give each person a place in a ranking. The rule is always the same: `{ $what: [ with what ] }`.
## If this, then that
```js Name the size of an order
db.orders.aggregate([
  { $project: { total: 1, size: { $cond: [ { $gte: ['$total', 500] }, 'large', 'small' ] } } },
  { $limit: 4 }
]);
```
For more than two cases there is `$switch`. For a missing value there is `$ifNull`.
```js No city? Then write “unknown”
db.customers.aggregate([
  { $project: { _id: 0, name: 1, city: { $ifNull: ['$city', 'unknown'] } } }
]);
```
A useful trick: a condition inside `$sum` counts only some documents.
```js Paid and not paid, side by side
db.orders.aggregate([
  { $group: { _id: '$customerId',
      paid: { $sum: { $cond: [ { $eq: ['$status', 'paid'] }, 1, 0 ] } },
      other: { $sum: { $cond: [ { $ne: ['$status', 'paid'] }, 1, 0 ] } } } },
  { $sort: { _id: 1 } }
]);
```
! There are two different `$gte`. In a filter it is `{ total: { $gte: 500 } }`. In an expression it is `{ $gte: ['$total', 500] }`. To use the second kind inside a filter, wrap it in `$expr`.
```js Compare two fields of the same document with $expr
db.orders.find({ $expr: { $gt: ['$total', { $multiply: ['$customerId', 200] }] } }, { customerId: 1, total: 1 }).limit(3);
```
## Dates
```js Money per month
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: { $dateToString: { date: '$placed', format: '%Y-%m' } }, money: { $sum: '$total' } } },
  { $sort: { _id: 1 } }
]);
```
MongoDB stores dates in UTC. An order placed at 1 in the morning in India belongs to the day before in UTC. Give `timezone: 'Asia/Kolkata'` when a day or month matters.
## Work inside an array
`$filter` keeps some elements, `$map` changes each one, `$reduce` turns the list into one value. If you know `filter`, `map` and `reduce` from JavaScript, you know them here.
```js Only the expensive items, with the price of the line
db.orders.aggregate([
  { $match: { _id: { $in: [101, 108] } } },
  { $project: { lines: { $map: {
      input: { $filter: { input: '$items', as: 'i', cond: { $gte: ['$$i.price', 180] } } },
      as: 'i',
      in: { name: '$$i.name', cost: { $multiply: ['$$i.qty', '$$i.price'] } }
  } } } }
]);
```
One dollar is a field, `'$items'`. Two dollars is a variable you named, `'$$i.price'`.
## Rank and compare: windows
`$group` melts documents together. A **window** keeps each document and adds something it sees around it: its place, a running total, the value before.
@demo rank
```js The place inside the department
db.employees.aggregate([
  { $setWindowFields: {
      partitionBy: '$dept',
      sortBy: { salary: -1 },
      output: { place: { $denseRank: {} } }
  } },
  { $project: { _id: 0, name: 1, dept: 1, salary: 1, place: 1 } }
]);
```
| Function | For 160, 150, 90, 90, 80 |
|---|---|
| `$documentNumber` | 1, 2, 3, 4, 5 |
| `$rank` | 1, 2, 3, 3, 5 |
| `$denseRank` | 1, 2, 3, 3, 4 |
A running total needs a frame: from the start of the partition up to me.
```js Running total of the paid orders
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $setWindowFields: {
      sortBy: { placed: 1 },
      output: { soFar: { $sum: '$total', window: { documents: ['unbounded', 'current'] } } }
  } },
  { $project: { total: 1, soFar: 1 } }
]);
```
```task e1 | Show each product's `name` and `level`: `'cheap'` below 150, else `'normal'`. No `_id`.
hint: $cond with [ condition, then, else ]. The condition is { $lt: ['$price', 150] }.
sol:
db.products.aggregate([
  { $project: { _id: 0, name: 1, level: { $cond: [ { $lt: ['$price', 150] }, 'cheap', 'normal' ] } } }
]);
```
```task e2 | How many customers joined in each year? Fields: `_id` (the year as a number) and `n`.
hint: { $year: '$joined' } can stand in the _id of $group.
sol:
db.customers.aggregate([
  { $group: { _id: { $year: '$joined' }, n: { $sum: 1 } } }
]);
```
```task e3 | For each employee show `name` and `gap`: how much less they earn than the best paid person of their department. No `_id`.
hint: A window with partitionBy and { $max: '$salary' }, then $subtract.
after: Without sortBy and without a frame, the window is the whole department.
sol:
db.employees.aggregate([
  { $setWindowFields: { partitionBy: '$dept', output: { best: { $max: '$salary' } } } },
  { $project: { _id: 0, name: 1, gap: { $subtract: ['$best', '$salary'] } } }
]);
```
```quiz Salaries are 100, 90, 90, 80. Which function gives 80 the place 3?
* `$denseRank` | Equal values share a place, and nothing is skipped.
- `$rank` | It skips a place after the tie and gives 4.
- `$documentNumber` | It counts every document and gives 4.
```
?* How do you write a condition in an aggregation?
`$cond` with condition, then and else. `$switch` for several cases, and `$ifNull` for a missing value.
?* What is the difference between `'$field'` and `'$$name'`?
One dollar reads a field of the current document. Two dollars read a variable, such as the element in `$map`, or a system variable such as `$$ROOT` or `$$NOW`.
? What does `$expr` do?
It lets you use aggregation expressions in a filter, for example to compare two fields of the same document. Plain filters only compare a field with a fixed value.
? What are window functions in MongoDB?
`$setWindowFields`, since version 5.0. It calculates over neighbouring documents without merging them: rank, running total, moving average, previous value with `$shift`.
? How do you group by day or month?
With `$dateToString` or `$dateTrunc` in the `_id` of `$group`. Think of the time zone, because dates are stored in UTC.
? How do you return only some elements of an array?
`$filter` with `input`, `as` and `cond`. In a simple `find`, `$slice` or the positional projection can be enough.
?+ What is the difference between `$rank` and `$denseRank`?
After a tie, `$rank` leaves a gap, `$denseRank` doesn't. For “the second highest salary”, `$denseRank` is what you want.
?+ What does `$$ROOT` contain?
The whole document as it enters the stage. `{ $push: '$$ROOT' }` collects complete documents in a group.
