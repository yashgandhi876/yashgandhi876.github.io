= A document has rooms inside rooms. To reach something, you write the way to it with dots: `address.pin` means “the pin in the address”.
## Into an object
```js Customers with this pin code
db.customers.find({ 'address.pin': '411001' }, { name: 1, address: 1 });
```
A name with a dot needs quotes. This is JavaScript's rule, and the most common typing mistake here.
! `{ address: { pin: '411001' } }` means something else: the whole address must be **exactly** this object, with no other field and in the same order.
```js Finds nobody, because the address also has a street
db.customers.countDocuments({ address: { pin: '411001' } });
```
## Into an array
If the field is an array, a simple filter means “at least one element is equal”.
```js Everybody with the tag vip
db.customers.find({ tags: 'vip' }, { name: 1, tags: 1 });
```
| Filter | Finds arrays that |
|---|---|
| `{ tags: 'vip' }` | contain `'vip'` |
| `{ tags: { $in: ['vip', 'new'] } }` | contain at least one of them |
| `{ tags: { $all: ['vip', 'tea'] } }` | contain both, in any order |
| `{ tags: ['vip', 'tea'] }` | are exactly this, in this order |
| `{ tags: { $size: 2 } }` | have two elements |
| `{ 'tags.0': 'vip' }` | have `'vip'` at the first place |
```js Both tags, in any order
db.customers.find({ tags: { $all: ['tea', 'vip'] } }, { name: 1, tags: 1 });
```
## An array of objects
`items` is a list of objects. With the dot you look into all of them.
```js Orders that contain Cold Brew
db.orders.find({ 'items.name': 'Cold Brew' }, { items: 1 });
```
## The trap: $elemMatch
You want orders with **at least 3 packs of Masala Tea**. This looks right:
```js Wrong idea: two conditions, spread over different items
db.orders.find({ 'items.name': 'Green Tea', 'items.qty': { $gte: 3 } }, { items: 1 });
```
We asked for Green Tea with 3 or more, and got order 104. It has only one Green Tea. The **3** belongs to Masala Tea. Each condition only needs **some** item, not the same one.
`$elemMatch` says: one single element must fulfil everything.
```js Right: one item must match both
db.orders.find({ items: { $elemMatch: { name: 'Masala Tea', qty: { $gte: 3 } } } }, { items: 1 });
db.orders.countDocuments({ items: { $elemMatch: { name: 'Green Tea', qty: { $gte: 3 } } } });
```
Try both ways and see which item each condition touches.
@demo elem
> One condition on an array: use the dot. Two or more conditions that belong to the **same** element: use `$elemMatch`.
## An empty array is not nothing
Zoya has `tags: []`. Neha has no `tags` at all. These are different facts: “we know there are none” and “we don't know”.
```js Empty, and missing
db.customers.find({ tags: { $size: 0 } }, { name: 1 });
db.customers.find({ tags: { $exists: false } }, { name: 1 });
```
“At least one tag” is easiest as “there is a first element”:
```js Has at least one tag
db.customers.find({ 'tags.0': { $exists: true } }, { _id: 0, name: 1 });
```
## Show only a part of an array
```js Only the first item of each order above 500
db.orders.find({ total: { $gt: 500 } }, { total: 1, items: { $slice: 1 } });
```
```task n1 | Show the orders that contain “Masala Tea”.
hint: Look into the array of objects with a dot. The name needs quotes.
sol:
db.orders.find({ 'items.name': 'Masala Tea' });
```
```task n2 | Show the orders with one item that costs at least 300 **and** has a quantity of 2 or more.
hint: Both facts belong to the same item.
after: With two separate conditions, a cheap item with a big quantity could help an expensive one.
sol:
db.orders.find({ items: { $elemMatch: { price: { $gte: 300 }, qty: { $gte: 2 } } } });
```
```task n3 | Show the customers who are `vip` but don't have the tag `tea`.
hint: Two conditions on the same field go in one object: $all and $ne, or $eq and $ne.
sol:
db.customers.find({ tags: { $eq: 'vip', $ne: 'tea' } });
```
```task n4 | Show the customers with at least one tag. Show only `name`, without `_id`.
hint: Ask if element 0 exists.
sol:
db.customers.find({ 'tags.0': { $exists: true } }, { _id: 0, name: 1 });
```
```quiz `{ 'scores': { $gt: 80, $lt: 90 } }` on the document `{ scores: [70, 95] }`. Does it match?
* Yes | 95 is above 80, and 70 is below 90. Different elements do the work. `$elemMatch` would ask for one element between them.
- No | It would be “no” with `$elemMatch`.
- It is an error | Comparing an array field is allowed.
```
?* How do you query a field in an embedded document?
With dot notation in quotes: `{ 'address.city': 'Pune' }`. Comparing with a whole object needs an exact match, including the order of the fields.
?* What does `$elemMatch` do, and when do you need it?
It asks for a single array element that fulfils all the conditions. Without it, each condition can be met by a different element.
?* What is the difference between `$all` and `$in` on an array?
`$all` needs every listed value to be in the array. `$in` needs at least one.
? How do you find documents whose array has more than 2 elements?
`$size` only takes an exact number. Ask if the third place exists: `{ 'tags.2': { $exists: true } }`. If you need it often, store the count in its own field.
? Does the order of fields matter when you compare with a whole object?
Yes. `{ a: 1, b: 2 }` and `{ b: 2, a: 1 }` are not equal for an exact match. That is one more reason to use dots.
? What is the difference between an empty array and a missing field?
`{ $size: 0 }` finds only the empty array, `{ $exists: false }` only the missing field. `{ tags: null }` finds the missing one, not the empty one.
?+ How do you return only the array elements that match?
In `find`, the positional projection `{ 'items.$': 1 }` or `$elemMatch` in the projection gives the first match. For all matches, use `$filter` in an aggregation.
?+ How deep can documents be nested?
100 levels. In practice, more than two or three levels are hard to query and to update.
