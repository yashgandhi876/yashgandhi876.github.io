= An SQL table is a form: every row has the same boxes. A MongoDB document is a folder: everything about one order is inside it, and two folders don't have to look the same.
## Three words to start
A **document** is one thing with its facts: a customer, an order. It looks like a JavaScript object. A **collection** is a group of documents, such as `orders`. A **database** holds collections.
```js One order, with its items inside
db.orders.findOne({ _id: 101 });
```
Press Run. Change `101` to `104` and run it again. In the boxes of this guide you can change everything, and nothing can break: each run starts with fresh data.
| In SQL | In MongoDB |
|---|---|
| database | database |
| table | collection |
| row | document |
| column | field |
| join | often not needed, because related data is inside; else `$lookup` |
| primary key | `_id` |
## The same order, twice
In SQL, this order lives in three tables, and a join puts it together again. In MongoDB it can be one document. Switch between the two.
@demo shape
Neither is “better”. One document is quick to read as a whole. Separate tables are easier when you look at the same facts from many sides.
## What can be in a field
Text, numbers, `true` and `false`, dates, `null`, other objects, and arrays. An array can hold objects, as `items` does above.
```js Fields can differ from one document to the next
db.products.find({ price: { $lt: 100 } });
db.products.find({ price: { $gt: 300 } });
```
The cup has `colours`, and the coffee has `caffeine`. This is called a **flexible schema**. It doesn't mean “no rules”. Your application still expects certain fields, so somebody has to take care of them. You will see how in [Schema patterns](shapes.html#rules-in-the-database).
> MongoDB stores documents as **BSON**, a binary form of JSON. BSON knows types that JSON doesn't have: dates, whole numbers of 32 and 64 bits, exact decimals, and `ObjectId`.
! Never keep money as a decimal fraction such as `0.1`. Like most languages, MongoDB calculates `0.1 + 0.2` as `0.30000000000000004`. Store the smallest unit as a whole number, or use the type `Decimal128`.
## The _id field
Every document has an `_id`, and it is unique in its collection. It never changes. If you don't give one, you get an `ObjectId`.
```js Insert without an _id
db.customers.insertOne({ name: 'Lata', city: 'Goa' });
db.customers.find({ name: 'Lata' });
```
An `ObjectId` has 12 bytes: 4 for the time in seconds, 5 random ones for the machine and process, and 3 that count up. So ids made later are usually larger, and two servers can make ids without asking each other.
@fig oid
! A document can be up to **16 MB**. That is a lot of text, but a list that grows for ever reaches it. Files such as videos belong in a file store like S3, not in a document.
## When MongoDB, when SQL?
| MongoDB fits well | SQL fits well |
|---|---|
| you read and write one whole thing: a product page, a profile, an order | many reports that combine facts in new ways |
| the fields differ from item to item | the same strict fields for everybody |
| the shape changes often | rules across tables, such as foreign keys, matter most |
| data may need to spread over many servers | one strong server is enough, as for most companies |
~ “I start from how the application reads the data. If it mostly needs one whole object, a document fits. If the same facts are combined in many ways, I choose SQL. Both have transactions and indexes, so that alone doesn't decide it.”
```task d1 | Show the order with `_id` 105.
hint: findOne takes a filter: an object with the field and the value.
after: One read, and you have the order and its items.
sol:
db.orders.findOne({ _id: 105 });
```
```quiz Two documents in one collection have different fields. What happens?
* This is allowed | The collection doesn't force one shape, unless you add a rule for it.
- The second insert fails | Only if you added a validation rule.
- Missing fields are filled with null | Nothing is added. A missing field is really missing.
```
?* What is MongoDB, and how is it different from a relational database?
A document database. It stores JSON-like documents in collections. Related data can live inside one document, and documents can have different fields. A relational database splits data into tables with fixed columns and joins them.
?* What is a document, and what is a collection?
A document is one record made of fields and values, stored as BSON. A collection is a group of documents, like a table without fixed columns.
?* What is BSON, and why not plain JSON?
BSON is the binary format MongoDB stores and sends. It adds types that JSON lacks, such as dates, decimals and `ObjectId`, and it stores lengths, so the database can skip over fields quickly.
?* What is an `ObjectId`?
The default value for `_id`: 12 bytes with 4 bytes of time, 5 random bytes and a 3-byte counter. It can be created on any machine without asking the server.
?* When would you not choose MongoDB?
When the data has many relationships that are queried from all sides, when strict rules across records matter most, or when the team and the reports are built around SQL.
? What does schemaless mean? Is it true?
The database doesn't force one shape on a collection by default. The data still has a schema: the one your code expects. “Flexible schema” is the better word, and you can enforce rules with validation.
? What is the maximum size of a document?
16 MB. Larger files go to a file store, or to GridFS, which cuts a file into chunks.
? Can you use your own `_id`?
Yes, any value except an array, as long as it is unique, for example an order number. It can't be changed later.
? Is MongoDB a NoSQL database? What other kinds exist?
Yes, a document database. Other kinds are key-value stores such as Redis, wide-column stores such as Cassandra, and graph databases such as Neo4j.
?+ Can you read the creation time from an `ObjectId`?
Yes. The first 4 bytes are seconds since 1970, and drivers offer `getTimestamp()`. So sorting by `_id` is roughly sorting by creation time. It isn't exact, because several machines create ids.
?+ Does a missing field take space?
No. But field names are stored in every document, so very long names cost space when you have billions of small documents. Compression softens this.
