= To find “transactions” in a book, you don't read every page. You look in the index at the back, find “t”, and jump to the page. A database index is the same thing, for a table.
## Reading everything, or jumping
Without an index, the database does a **full scan**: it reads every row and checks it. Nobody notices with 8 orders. With 80 million it takes minutes.
An index is a **sorted** copy of one or more columns, with a pointer to each row. Because it is sorted, the database can halve the search again and again, and more: it reads small blocks, each of which sends it to the right next block. This shape is called a **B-tree**.
Look for a number both ways, and compare the work.
@demo btree
| Rows | Full scan reads | B-tree reads, about |
|---|---|---|
| 1,000 | 1,000 rows | 2 blocks |
| 1 million | 1 million rows | 3 blocks |
| 1 billion | 1 billion rows | 4 or 5 blocks |
The table grows a thousand times, and the tree gets only one or two steps deeper.
## See it with EXPLAIN
`EXPLAIN` shows the plan: what the database is going to do. The words are different in each database, but the first question is always the same. Does it read everything, or does it use an index?
```sqlite Before: SCAN means it reads the whole table
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE customer_id = 1;
```
```sqlite After: SEARCH means it jumps with the index
CREATE INDEX idx_orders_customer ON orders (customer_id);

EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE customer_id = 1;
```
| | Reads everything | Uses an index |
|---|---|---|
| SQLite | `SCAN` | `SEARCH … USING INDEX` |
| MySQL | `type: ALL` | `type: ref`, `range` or `const` |
| PostgreSQL | `Seq Scan` | `Index Scan`, `Index Only Scan`, `Bitmap Heap Scan` |
`EXPLAIN` shows the plan and guesses. `EXPLAIN ANALYZE` in PostgreSQL and MySQL 8 really runs the query and shows the measured times. If the guessed number of rows is far away from the real one, the statistics are old.
! `EXPLAIN ANALYZE` executes the statement. Don't put it in front of a `DELETE` unless you are in a transaction that you roll back.
## An index on two columns
A phone book is sorted by surname, and inside each surname by first name. Finding every “Shah” is easy. Finding everybody called “Rhea” isn't, because they are spread over the whole book.
An index on `(city, name)` behaves the same way. Choose a question and see which rows it can use.
@demo composite
> The **leftmost rule**: an index on `(a, b, c)` helps for `a`, for `a, b`, and for `a, b, c`. It doesn't help much for `b` alone. Put columns you compare with `=` first, and the column with a range or a sort after them.
```sqlite Only the second column: the index can't jump
CREATE INDEX idx_city_name ON customers (city, name);

EXPLAIN QUERY PLAN
SELECT * FROM customers WHERE name = 'Rhea';
```
## The index that has everything
If the index already contains all columns the query needs, the database never opens the table. This is a **covering index**. It is often the biggest improvement you can make for one important query.
```sqlite COVERING INDEX: the table isn't touched
CREATE INDEX idx_status_total ON orders (status, total);

EXPLAIN QUERY PLAN
SELECT status, total FROM orders WHERE status = 'paid';
```
## Why not index everything?
Every index is one more sorted list to keep up to date. Each `INSERT` and `DELETE` has to change all of them. Indexes also take space on disk and in memory.
| An index helps with | It helps little or not at all with |
|---|---|
| columns in `WHERE`, `JOIN` and `ORDER BY` | very small tables |
| columns with many different values, such as an email | columns with few values, such as yes or no |
| queries that return a few rows | queries that return most of the table |
> Look at foreign keys first. MySQL adds an index to them by itself. PostgreSQL, Oracle, SQL Server and SQLite don't, and slow joins and slow deletes are the result.
## Why is my index ignored?
| You wrote | Why | Better |
|---|---|---|
| `YEAR(placed_on) = 2026` | the index has dates, not years | `placed_on >= '2026-01-01' AND placed_on < '2027-01-01'` |
| `name LIKE '%tea'` | the start is unknown, as in a phone book without the first letter | `LIKE 'tea%'`, or a full-text index |
| `phone = 98765` on a text column | the database may have to convert every row | `phone = '98765'` |
| `total + 10 > 500` | it has to calculate for every row | `total > 490` |
| `a = 1 OR b = 2` | one index can't answer both | an index for each, or `UNION` |
## A slow query, step by step
1. Find it. The slow query log or your monitoring shows which query costs the most **in total**, not only the slowest one.
2. Look at the plan with `EXPLAIN`. Search for full scans on big tables and for row guesses that are far off.
3. Ask for less: fewer columns, fewer rows, no `SELECT *`.
4. Add or change one index, and look at the plan again.
5. Measure with real amounts of data. A table with 100 rows tells you nothing.
```quiz There is an index on `(customer_id, placed_on)`. Which query can't make good use of it?
* `WHERE placed_on = '2026-03-01'` | The first column of the index is missing, so the matching rows are spread all over it.
- `WHERE customer_id = 7` | The first column alone is enough.
- `WHERE customer_id = 7 ORDER BY placed_on` | Perfect: the rows are already sorted by date inside each customer.
```
?* What is an index, and how does it work?
A separate sorted structure, usually a B-tree, with the values of some columns and pointers to the rows. The database walks down a few levels to the right place instead of reading the whole table.
?* What are the downsides of an index?
Every insert and delete, and updates of indexed columns, must change the index too. It takes disk space and memory. Unused indexes only cost.
?* What is the difference between a clustered and a non-clustered index?
In a clustered index, the table's rows themselves are stored in the order of the index, so there can be only one. In MySQL's InnoDB, that is the primary key. A non-clustered index is a separate list that points to the rows.
?* How do you find out why a query is slow?
Run `EXPLAIN`, look for full scans, wrong row estimates and big sorts. Then ask for less data, add a fitting index, or rewrite the condition, and measure again.
? What is a composite index, and does the order of columns matter?
An index on several columns. The order matters: it is sorted by the first column, then the second. It helps only when the query uses the columns from the left.
? What is a covering index?
An index that contains every column the query needs, so the database answers from the index alone and never reads the table.
? When would the database ignore an index?
When the query returns a large part of the table, when a function or calculation is applied to the column, when `LIKE` starts with `%`, when types don't fit, or when the table is so small that reading it all is cheaper.
? What is the difference between an index scan and a full table scan?
A full scan reads every row. An index scan uses the sorted index to read only the part that can match.
? What kinds of index exist besides the B-tree?
Hash indexes for `=` only, full-text indexes for words, GIN in PostgreSQL for JSON and arrays, GiST and spatial indexes for places on a map, and bitmap indexes in Oracle for columns with few values.
?+ Why is a B-tree used, and not a hash table?
A hash finds one exact value quickly, but it isn't sorted. A B-tree also answers ranges, sorting, prefixes and minimum or maximum.
?+ What is a partial index?
An index on only some rows, such as `CREATE INDEX … WHERE status = 'pending'`. It is small and fast when you always ask for that part. PostgreSQL, SQLite and SQL Server have it, MySQL doesn't.
