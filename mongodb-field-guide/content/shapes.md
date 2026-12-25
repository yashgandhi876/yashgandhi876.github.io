= Tailors don't invent a new cut for every shirt. They know a few that work. Schema patterns are the same: shapes for documents that solved a problem many times before.
## Five patterns worth knowing
| Pattern | Problem | Shape |
|---|---|---|
| **Subset** | the document is heavy, but most screens need little | newest or most important part inside, the rest in a second collection |
| **Extended reference** | the same few fields are looked up again and again | the id together with those fields: `{ _id: 3, name: 'Rhea' }` |
| **Computed** | the same sum is calculated for each reader | store the result, and change it when you write |
| **Bucket** | millions of tiny documents, such as measurements | one document per device and hour, with a small array |
| **Attribute** | many different properties that people search by | a list of `{ k, v }` pairs, and one index for all |
## Computed: write a little more, read a lot less
A product page shows “4.3 stars from 812 reviews”. Do you add up 812 reviews for each visitor? Reviews come seldom, visitors come all the time. So keep the sum and the count in the product, and change both with each new review.
```js Two reviews arrive
db.products.updateOne({ _id: 1 }, { $inc: { 'stars.sum': 5, 'stars.count': 1 } });
db.products.updateOne({ _id: 1 }, { $inc: { 'stars.sum': 4, 'stars.count': 1 } });
db.products.aggregate([ { $match: { _id: 1 } }, { $project: { name: 1, average: { $divide: ['$stars.sum', '$stars.count'] } } } ]);
```
`$inc` is atomic, so two reviews at the same moment are both counted.
## Bucket: fill a box before you open a new one
A sensor measures once per second. One document for each value means 86,400 documents a day for each sensor, and each one repeats the sensor's name and a date. Fill the buckets and compare.
@demo bucket
> Since version 5.0, MongoDB has **time series collections**, which do this for you. You insert single measurements, and it stores them in buckets inside. Know the idea, and use the built-in version.
## Attribute: one index for many properties
A cup has a volume, a tea has a weight, a shirt has a size and a fabric. An index for each property would be too many. Turn the properties into pairs:
```js Search any property the same way
db.things.insertMany([
  { _id: 1, name: 'Clay Cup', props: [ { k: 'ml', v: 180 }, { k: 'colour', v: 'brown' } ] },
  { _id: 2, name: 'Green Tea', props: [ { k: 'grams', v: 100 } ] }
]);
db.things.find({ props: { $elemMatch: { k: 'colour', v: 'brown' } } });
```
One index on `{ 'props.k': 1, 'props.v': 1 }` now helps every such search.
## Different things in one collection
Tea, coffee and cups are all products with a name and a price, so they can share a collection, with a field that says what each one is. This is the **polymorphic** pattern. You can list all products in one query, and each kind keeps its special fields.
## Rules in the database
Flexible doesn't have to mean messy. A collection can have a **validator** that checks each write.
```show A rule for new products
db.createCollection('products', { validator: { $jsonSchema: {
  bsonType: 'object',
  required: ['name', 'price'],
  properties: {
    name:  { bsonType: 'string' },
    price: { bsonType: 'number', minimum: 0 }
  }
} } });

db.products.insertOne({ name: 'Tea', price: -5 });
// MongoServerError: Document failed validation
```
Fields that you don't mention stay free. A library such as Mongoose checks in the application. The validator also protects you from scripts and other applications that don't use this library.
## When the shape changes
In SQL you change the table for all rows. In MongoDB, old and new documents can live side by side. Give each document a `schemaVersion`. The code reads both shapes, and writes the new one whenever it saves. This is called **lazy migration**. If you want to be finished with the old shape, change the rest with a script.
```js Move an old text field into the new shape
db.people.insertMany([ { _id: 1, name: 'Rhea', phone: '98765' }, { _id: 2, name: 'Om', phones: ['12345'], schemaVersion: 2 } ]);
db.people.updateMany({ schemaVersion: { $exists: false } }, [
  { $set: { phones: ['$phone'], schemaVersion: 2 } },
  { $unset: 'phone' }
]);
db.people.find();
```
The square brackets make it an update with a small pipeline, so the new value can come from an old field.
## Designs that hurt later
- Arrays without a limit.
- One collection for each customer or each day. Thousands of collections cost memory. Use a field instead.
- Copying the SQL design one to one, and then a `$lookup` everywhere.
- Heavy documents, when most screens need three fields.
- An index for every field, just in case.
```task s1 | A review with 3 stars arrives for product 2. Use the computed pattern: add 3 to `stars.sum` and 1 to `stars.count`.
hint: One $inc with two fields. Names with dots need quotes.
state: db.products.find();
sol:
db.products.updateOne({ _id: 2 }, { $inc: { 'stars.sum': 3, 'stars.count': 1 } });
```
```task s2 | Extended reference: replace `customerId` in order 101 by `customer: { _id: 1, name: 'Rhea' }`. The old field must go.
hint: $set and $unset can stand in one update.
state: db.orders.find();
sol:
db.orders.updateOne({ _id: 101 }, { $set: { customer: { _id: 1, name: 'Rhea' } }, $unset: { customerId: '' } });
```
```quiz A page shows the number of likes of a post. There are far more views than likes. What fits?
* A counter in the post, changed with `$inc` | The computed pattern: a cheap write saves many expensive reads.
- Count the likes with a pipeline for each view | It gives the right number, and repeats the same work for each visitor.
- Store all likers in an array and take its length | The array has no limit.
```
?* Which schema patterns do you know?
Subset, extended reference, computed, bucket, attribute, polymorphic and schema versioning. Name one you have used, and the problem it solved.
?* What is the bucket pattern?
Instead of one tiny document per measurement, one document holds a group, for example all values of one hour. There are fewer documents and a smaller index. Time series collections do this for you.
? What is the computed pattern?
Store a result, such as a total or an average, and update it when data is written, instead of calculating it for each read. It fits when reads are far more frequent than writes.
? How do you enforce a schema in MongoDB?
With a `$jsonSchema` validator on the collection, and usually also in the application, for example with Mongoose.
? How do you change the schema of a collection with millions of documents, without downtime?
Let the code read both shapes and write the new one, mark documents with a version, and change the old ones in small batches in the background. Remove the old code path at the end.
? What does Mongoose add to MongoDB?
Schemas, checks, default values, hooks and helpers such as `populate` on the application's side. The database itself doesn't know about these rules.
?+ What do `validationLevel` and `validationAction` do?
The level says whether old invalid documents are checked when they are updated: `strict` or `moderate`. The action says what happens: `error` refuses the write, `warn` only writes a log entry.
?+ How do you handle the few documents that are far bigger than the others, such as a star with millions of followers?
The outlier pattern: keep the normal shape for almost everyone, mark the exceptions with a flag, and put their overflow into extra documents. Don't design everything for the rare case.
