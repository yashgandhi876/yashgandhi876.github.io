= Good design has one rule behind it: write each fact down **once**, in the place where it belongs. Then it can never disagree with itself.
## Keys: how rows find each other
| Key | Meaning | Example |
|---|---|---|
| Primary key | tells rows apart; unique and never empty | `customers.id` |
| Foreign key | points to a row in another table | `orders.customer_id` |
| Unique key | must also be unique, but isn't the main one | an email address |
| Composite key | several columns that are unique together | `(order_id, product_id)` |
| Candidate key | anything that could be the primary key | the id, or the email |
| Surrogate key | a made-up number with no meaning | 1, 2, 3 |
| Natural key | a real-world value | a country code |
Use a made-up id for most tables. Real-world values change: people get a new email or phone number, and then every table that points to them would have to change as well.
A foreign key isn't only a note for humans. The database checks it:
```sql! An order for a customer who doesn't exist
INSERT INTO orders VALUES (900, 77, 'paid', '2026-03-10', 100);
```
## Relationships
@fig relations
- **One to many**: one customer has many orders. Put the key on the “many” side: `orders.customer_id`.
- **Many to many**: an order has many products, and a product is in many orders. You need a table in between: `order_items`, with one row for each pair. It is also the right home for facts about the pair, such as the quantity.
- **One to one**: a user and their settings. Often one table is enough. Split it when one part is big, rarely used or secret.
```task pairs | How many different orders contain each product? Show `product_id` and the count, only for products that were ordered.
hint: Each row of order_items is one pair, so count the rows for each product.
sol:
SELECT product_id, COUNT(*) FROM order_items GROUP BY product_id;
```
## Normalisation, step by step
Start with one wide table, as in a spreadsheet, and watch what goes wrong. Then fix it one step at a time.
@demo normal
Three things go wrong in the wide table:
- **Update**: Rhea moves, you change one row and forget the other, and now she lives in two cities.
- **Insert**: you can't store a new product until somebody orders it.
- **Delete**: you delete Amit's only order, and Amit is gone too.
| Form | Rule | In plain words |
|---|---|---|
| 1NF | one value in each cell, no lists | no “tea, coffee” in one box |
| 2NF | 1NF, and nothing depends on only part of a combined key | the product's name depends on the product, not on the order |
| 3NF | 2NF, and nothing depends on a column that isn't the key | the city depends on the customer, not on the order |
~ “Every column should depend on the key, the whole key, and nothing but the key.”
## When to repeat data on purpose
Look at `order_items.price`. The price is also in `products`. Is that a mistake? No. The price of tea may change next month, but what Rhea paid in January must not. These are two different facts: the price now, and the price then.
`orders.total` is another case. You could add it up from the items every time. Storing it makes lists faster, but now two places can disagree, so your program must always change them together. This is called **denormalisation**: you accept some risk to make reading faster. Start normalised, measure, and repeat data only where it helps.
```sql Does every stored total match its items?
SELECT o.id, o.total, SUM(i.qty * i.price) AS from_items
FROM orders o
JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.total
HAVING o.total <> SUM(i.qty * i.price);
```
No rows, so the shop is in order.
## Rules the database keeps for you
| Constraint | Promise |
|---|---|
| `NOT NULL` | there is always a value |
| `UNIQUE` | no value twice |
| `PRIMARY KEY` | both of these, once per table |
| `FOREIGN KEY` | the row it points to exists |
| `CHECK (qty > 0)` | your own rule |
| `DEFAULT` | a value when you give none |
```sql! A rule at work
CREATE TABLE cups (id INT PRIMARY KEY, stock INT NOT NULL CHECK (stock >= 0));
INSERT INTO cups VALUES (1, -5);
```
> Check input in your program for friendly messages, and in the database for safety. Programs have bugs, and there may be more than one program. The database is the last door.
## Choosing types
- **Money**: `DECIMAL(10, 2)`, or whole paise in an integer. Never `FLOAT`, which can't store 0.1 exactly.
- **Dates**: a real date type, never text. Store moments in UTC and convert them when you show them.
- **Ids**: `BIGINT` if the table may grow without end. A plain 4-byte `INT` ends at about 2.1 billion.
- **Yes or no**: `BOOLEAN`, plus `NOT NULL`, or you get three possible answers.
```quiz A table has the key `(student_id, course_id)` and the columns `grade` and `course_name`. Which form does it break?
* 2NF | `course_name` depends only on `course_id`, which is half of the key. Move it to a courses table.
- 1NF | Every cell holds one value, so 1NF is fine.
- None | The course name would be repeated for every student.
```
?* What is the difference between a primary key and a unique key?
Both forbid repeated values. A table has one primary key, and it can't be `NULL`. It can have many unique keys, and in most databases these may contain `NULL`.
?* What is a foreign key?
A column that points to the primary key, or a unique key, of another table. The database refuses values that don't exist there, and by default refuses to delete a row that others point to.
?* What is normalisation? Explain 1NF, 2NF and 3NF.
Organising tables so that each fact is stored once. 1NF: one value in each cell. 2NF: no column depends on part of a combined key. 3NF: no column depends on another column that isn't the key.
?* What is denormalisation, and when would you do it?
Storing a fact twice on purpose to avoid joins or repeated sums. It makes reads faster and writes harder, because the copies must stay equal. Do it after measuring, for example for reports or counters.
? How do you model a many-to-many relationship?
With a table in between that holds the two foreign keys, usually together as its primary key. Facts about the pair, such as quantity or date, go there too.
? Natural key or surrogate key?
A surrogate key is a generated id that never changes. A natural key is a real value such as an email. Most teams use a surrogate key, and put a unique constraint on the natural one.
? What does ON DELETE CASCADE do?
When the parent row is deleted, the rows that point to it are deleted too. It is handy for things that can't exist alone, such as order items, and dangerous for anything you may want to keep.
? What is a composite key?
A key made of more than one column. Only the combination has to be unique, such as an order and a product.
?+ What is BCNF?
A stricter 3NF: every column, or group of columns, that decides another column must itself be a key. Most tables in 3NF are already in BCNF.
?+ Auto-increment number or UUID as the id?
A number is small and quick, and new rows go to the end of the index. It also lets people guess ids and count your orders. A random UUID can be made anywhere without asking the database, but it is bigger and spreads writes all over the index. UUIDv7 starts with the time, which solves most of that.
