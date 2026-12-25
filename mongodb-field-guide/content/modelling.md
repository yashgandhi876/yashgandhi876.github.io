= Do you keep the receipt inside the parcel, or in a separate file with a number on it? If you always open both together, put it inside. If many parcels share one paper, or the pile of papers never stops growing, keep it apart and write down the number.
## Two ways to connect
**Embed**: put the related data inside the document. **Reference**: store its `_id` and look it up when needed.
@fig embedref
SQL design starts with the facts: write each one down once. MongoDB design starts with the **questions of your application**: which screens exist, what do they show together, and how often?
> Data that is **read together** should be **stored together**.
## Choose for real cases
Pick a case, think of your own answer first, and then compare.
@demo choose
## Five questions that decide
| Question | Embed | Reference |
|---|---|---|
| Do I need both parts at the same time? | nearly always | rarely |
| How many are there? | a few, with a limit | hundreds, or no limit |
| Who owns it? | one parent only | shared by many |
| Does it change often on its own? | seldom | often |
| Do I search for it alone? | no | yes |
## How many is “many”?
| Relation | Example | Usual choice |
|---|---|---|
| one to one | user and settings | embed |
| one to few | person and addresses | embed the list |
| one to many | product and its 200 parts | list of ids in the parent, or the parent's id in each child |
| one to millions | server and its log lines | each child holds the parent's id |
| many to many | students and courses | a list of ids on one side or both |
! An array that grows for ever is the most common design mistake. Every comment in the post, every login in the user: the document gets slower with each write and stops at 16 MB.
## Copying is allowed
In our orders, each item has its own `name` and `price`, although the product has them too. In SQL class this is called redundancy. Here it is on purpose, for two reasons:
- The order can be shown without a second lookup.
- It is **right**. If the tea gets more expensive tomorrow, yesterday's order must not change.
```js The order keeps the old price
db.products.updateOne({ name: 'Masala Tea' }, { $set: { price: 150 } });
db.orders.findOne({ _id: 107 }, { items: 1 });
```
But a copied customer name must follow when the customer marries. Then somebody has to update all copies. So ask for each copied field: **should it follow, or stay as it was?** And if it should follow: how often does it change?
| | Copy (denormalise) | Look it up |
|---|---|---|
| Reading | one read | a second read or `$lookup` |
| Writing | change it in many places | change it once |
| Good when | read often, changes seldom | changes often, or must be exact |
## A design, step by step
A blog has posts, comments and authors. The post page shows the post, the author's name, and the newest comments.
1. **List the questions.** Show one post. Show more comments. Write a comment. List all posts of an author.
2. **Count.** One author per post. Between 0 and 50,000 comments per post.
3. **Decide.** Comments have no limit, so they get their own collection with a `postId`. The author is shared, so a reference. But the page always shows the name, so copy the name next to the id.
4. **Help the main page.** Keep the 10 newest comments inside the post as well. This is the [subset pattern](shapes.html).
```show The result
{ _id: 7, title: 'Tea at work', text: '…',
  author: { _id: 3, name: 'Rhea' },
  commentCount: 1240,
  newest: [ { by: 'Amit', text: 'Nice!' } ] }

{ _id: 9001, postId: 7, by: 'Amit', text: 'Nice!', at: ISODate('2026-03-01') }
```
~ “First I ask which queries matter and how many related items there can be. I embed what is read together and limited. I reference what is shared, large or unlimited. If I copy a field, I say who keeps it up to date.”
```task m1 | An address belongs to one person and is always shown with them. Add to customer 2 an embedded `address` with `street: 'Park Lane'` and `pin: '110001'`.
hint: $set with an object as the value.
state: db.customers.find();
sol:
db.customers.updateOne({ _id: 2 }, { $set: { address: { street: 'Park Lane', pin: '110001' } } });
```
```task m2 | The order page needs the customer's name without a lookup. Copy it by hand: in all orders of customer 1, set `customerName` to `'Rhea'`.
hint: Several documents, so updateMany.
after: In a real system, the name is copied when the order is created.
state: db.orders.find();
sol:
db.orders.updateMany({ customerId: 1 }, { $set: { customerName: 'Rhea' } });
```
```quiz A chat group can have millions of messages. Where do they go?
* One document per message, with the group's id | The list has no limit, and you load it page by page.
- An array inside the group | It would grow until the 16 MB limit, and each new message makes the document heavier.
- An array of message ids inside the group | The list of ids has the same problem.
```
?* Embedding or referencing: how do you decide?
By how the data is used. Embed what is read together, belongs to one parent and has a limit. Reference what is shared, big, unlimited, or often used alone.
?* What are the advantages and risks of embedding?
One read brings everything, and a write to it is atomic. The risks are growing documents, the 16 MB limit, and copies that have to be kept the same.
?* How do you model one-to-many in MongoDB?
Few: embed an array. Many: keep the parent's id in each child, with an index on it. Some: a list of child ids in the parent is possible.
?* How do you model many-to-many?
With an array of ids on the side you ask from most, or on both sides. If the relation has its own facts, such as a grade or a date, use a third collection for it.
?* What is denormalisation, and when is it right?
Storing a copy of a fact to save a lookup. It is right when the copy is read often and changes seldom, or when it must keep its old value, such as a price in an order.
? What is an unbounded array?
An array without a limit, such as all events of a device. It makes the document slow to write and can hit 16 MB. Move the elements to their own collection.
? How do you keep copied data up to date?
Update the copies in the same transaction if they must always agree. If a short delay is fine, do it in the background, for example with a change stream. And copy only fields that change seldom.
? Can MongoDB check foreign keys?
No. Nothing stops you from storing an id that doesn't exist. The application, or a transaction, has to take care.
?+ You are moving an SQL database with 40 tables to MongoDB. Is that 40 collections?
Almost never. I would look at the main queries and put tables that are always joined into one document. The number of collections is usually much smaller.
?+ A document is embedded, and now you need to query it alone. What do you do?
A small need can be served with an index on the embedded field and a pipeline. If it becomes common, move it to its own collection and keep a small copy where it was.
