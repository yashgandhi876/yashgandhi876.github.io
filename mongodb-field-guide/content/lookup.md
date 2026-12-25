= The order says “customer number 1”. The name is in another drawer. `$lookup` walks to that drawer for each order and puts what it finds into the order, always as a list.
## Bring the customer to the order
```js Orders of 640 or more, each with its customer
db.orders.aggregate([
  { $match: { total: { $gte: 640 } } },
  { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'customer' } },
  { $project: { total: 1, customer: 1 } }
]);
```
| Part | Means |
|---|---|
| `from` | the other collection |
| `localField` | the field in **my** documents |
| `foreignField` | the field in the **other** collection |
| `as` | the name of the new array |
The result is **always an array**, even if there can only be one customer. If nothing fits, it is empty, and the order stays. So `$lookup` is a left join. Try both directions:
@demo lookup
## From a list of one to one object
```js Order with the customer's name
db.orders.aggregate([
  { $match: { status: 'paid', total: { $gte: 500 } } },
  { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'customer' } },
  { $unwind: '$customer' },
  { $project: { total: 1, name: '$customer.name' } }
]);
```
`$unwind` opens the list. And because it drops empty lists, the left join has become an inner join. Another way keeps every order: `{ $first: '$customer.name' }`.
## Who has nothing?
A classic question. Look up the orders, then keep the customers whose list is empty.
```js Customers without any order
db.customers.aggregate([
  { $lookup: { from: 'orders', localField: '_id', foreignField: 'customerId', as: 'orders' } },
  { $match: { orders: { $size: 0 } } },
  { $project: { name: 1 } }
]);
```
## Look up only what you need
Rhea may have thousands of orders. With a `pipeline` inside, the lookup filters and shortens before it hands anything over.
```js Each customer with the latest paid order
db.customers.aggregate([
  { $match: { city: 'Pune' } },
  { $lookup: {
      from: 'orders', localField: '_id', foreignField: 'customerId', as: 'latest',
      pipeline: [ { $match: { status: 'paid' } }, { $sort: { placed: -1 } }, { $limit: 1 }, { $project: { total: 1 } } ]
  } },
  { $project: { name: 1, latest: 1 } }
]);
```
## A chain inside one collection
Every employee has a `managerId` that points to another employee. `$graphLookup` follows such a chain as far as it goes.
```js Everybody below Anita, at any level
db.employees.aggregate([
  { $match: { name: 'Anita' } },
  { $graphLookup: { from: 'employees', startWith: '$_id', connectFromField: '_id', connectToField: 'managerId', as: 'team' } },
  { $project: { name: 1, people: { $size: '$team' } } }
]);
```
## What it costs
For each document that arrives, the database searches the other collection. With an index on `foreignField`, that is a quick jump. Without one, it may read the whole other collection again and again.
> Reduce first, look up later. And create an index on the `foreignField`.
! If you need the same `$lookup` on every page of your application, the data probably belongs together. Copy the name into the order, or embed. The next part of the guide is about this decision.
```task l1 | Show every order with `_id` and the customer's `name`. Use a `$lookup`.
hint: Look up, unwind, project name: '$customer.name'.
sol:
db.orders.aggregate([
  { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'customer' } },
  { $unwind: '$customer' },
  { $project: { name: '$customer.name' } }
]);
```
```task l2 | Show each customer's `name` and the number of their orders as `orders`, also those with 0. No `_id`.
hint: $size gives the length of the looked-up list.
sol:
db.customers.aggregate([
  { $lookup: { from: 'orders', localField: '_id', foreignField: 'customerId', as: 'o' } },
  { $project: { _id: 0, name: 1, orders: { $size: '$o' } } }
]);
```
```task l3 | Show the `name` of every product that is in no order at all. The items hold the product's name. No `_id`.
hint: Start with products. The foreignField can be 'items.name'.
after: foreignField can look into arrays, as a filter does.
sol:
db.products.aggregate([
  { $lookup: { from: 'orders', localField: 'name', foreignField: 'items.name', as: 'o' } },
  { $match: { o: { $size: 0 } } },
  { $project: { _id: 0, name: 1 } }
]);
```
```quiz A `$lookup` finds no partner for an order. What happens to the order?
* It stays, with an empty array | `$lookup` works like a left join.
- It is removed | Only a following `$unwind` does that.
- The new field is `null` | It is always an array.
```
?* How do you join two collections in MongoDB?
With `$lookup` in an aggregation: `from`, `localField`, `foreignField` and `as`. The matches arrive as an array in each document.
?* Is `$lookup` a left join or an inner join?
A left join: documents without a match stay, with an empty array. With `$unwind` after it, it behaves like an inner join.
?* How do you make a `$lookup` fast?
Filter before it, index the `foreignField`, and use an inner pipeline that returns only the fields and documents you need.
? What is the difference between `$lookup` and Mongoose's `populate`?
`$lookup` joins on the server in one query. `populate` sends extra queries from the application and puts the results together there. It is easier to write but makes more trips.
? How do you find documents without a partner in another collection?
`$lookup`, then `$match` with `{ list: { $size: 0 } }`.
? What is `$graphLookup`?
A lookup that repeats itself: it follows a link from document to document, for example for managers, categories or friends of friends.
? What does `$unionWith` do?
It puts the documents of another collection under the ones you have, like `UNION ALL` in SQL.
?+ Many of our queries need `$lookup`. What does that tell you?
The design may be too close to SQL tables. Data that is read together should be stored together, or the few fields you show should be copied. If the data really is that connected, SQL may fit better.
?+ Can `$lookup` be used on a sharded collection?
Yes, since version 5.1 also as the `from` side. It can be slow if the join has to ask many shards for each document.
