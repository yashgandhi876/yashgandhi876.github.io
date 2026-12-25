= A query can do more than copy columns. It can calculate a new value for every row, the way a formula in a spreadsheet is copied down a column.
## New columns from old ones
```sql What each line of an order costs
SELECT order_id, product_id, qty * price AS line_total
FROM order_items
WHERE order_id = 101;
```
`AS` gives the new column a name, called an **alias**. The table itself doesn't change.
! Dividing two whole numbers is different everywhere. `5 / 2` gives 2 in PostgreSQL, SQLite and SQL Server, and 2.5 in MySQL. To be safe, multiply by 1.0 first: `5 * 1.0 / 2`.
```task gst | Show each product's `name` and its price with 5% tax, rounded to 2 decimals.
hint: ROUND(price * 1.05, 2)
sol:
SELECT name, ROUND(price * 1.05, 2) AS with_tax FROM products;
```
## Working with text
```sql Text functions
SELECT UPPER(name) AS big,
       LENGTH(name) AS letters,
       SUBSTR(name, 1, 3) AS short,
       REPLACE(name, 'Tea', 'Chai') AS changed
FROM products;
```
| You want | You write |
|---|---|
| join texts | `CONCAT(name, ' from ', city)`, or with `\|\|` in PostgreSQL, SQLite and Oracle |
| remove spaces at the ends | `TRIM(name)` |
| compare without caring about capitals | `LOWER(name) = 'rhea'` |
## Working with dates
Dates are where databases differ most, so learn the idea and look up the name.
```sql Orders with their month
SELECT id, placed_on, YEAR(placed_on) AS y, MONTH(placed_on) AS m
FROM orders
WHERE placed_on >= '2026-02-01' AND placed_on < '2026-03-01';
```
| Idea | MySQL | PostgreSQL |
|---|---|---|
| part of a date | `MONTH(d)` | `EXTRACT(MONTH FROM d)` |
| days between two dates | `DATEDIFF(b, a)` | `b - a` |
| add 7 days | `d + INTERVAL 7 DAY` | `d + INTERVAL '7 days'` |
| first day of the month | `DATE_FORMAT(d, '%Y-%m-01')` | `DATE_TRUNC('month', d)` |
The practice database here understands `YEAR`, `MONTH`, `DAY` and `DATEDIFF`, as MySQL does.
> To pick a month, compare with its first day and the first day of the next month, as above. It is correct for dates with a time, and the database can use an index. `MONTH(placed_on) = 2` can't use a normal index, and it also finds February of every other year.
```task quick | Show the `name` of each customer who joined in the year 2026.
hint: joined_on >= '2026-01-01'. Add an upper end to be exact.
sol:
SELECT name FROM customers WHERE joined_on >= '2026-01-01' AND joined_on < '2027-01-01';
```
## CASE: if this, then that
`CASE` checks its conditions from top to bottom and stops at the first that is true.
```sql Label each order
SELECT id, total,
       CASE
         WHEN total >= 500 THEN 'big'
         WHEN total >= 200 THEN 'medium'
         ELSE 'small'
       END AS size
FROM orders;
```
Without `ELSE`, a row that matches nothing gets `NULL`.
`CASE` also works inside `ORDER BY`, when the order you want isn't alphabetical:
```sql Pending first, then paid, then the rest
SELECT id, status
FROM orders
ORDER BY CASE status WHEN 'pending' THEN 1 WHEN 'paid' THEN 2 ELSE 3 END, id;
```
```task pay | Show each employee's `name` and a column that says `high` for a salary of 100000 or more and `normal` for all others.
hint: CASE WHEN salary >= 100000 THEN 'high' ELSE 'normal' END
sol:
SELECT name, CASE WHEN salary >= 100000 THEN 'high' ELSE 'normal' END AS level FROM employees;
```
```quiz In the example above, an order of 700 is both “at least 500” and “at least 200”. Which label does it get?
* big | CASE stops at the first condition that is true, so the order of the conditions matters.
- medium | That would happen if the 200 line came first.
- Both | CASE always gives exactly one value.
```
?* What is CASE used for?
It is SQL's “if”. It gives a different value for each row depending on conditions, checked from top to bottom. Common uses are labels, custom sorting, and counting only some rows inside `SUM` or `COUNT`.
? What is an alias?
A temporary name for a column or table in one query, written with `AS`. It makes results readable and lets you use the same table twice.
? What is the difference between CHAR and VARCHAR?
`CHAR(10)` has a fixed length: shorter texts are filled up with spaces. `VARCHAR(10)` stores what you give it, up to the limit. Use `CHAR` only for codes that always have the same length.
? Why store money as DECIMAL and not FLOAT?
`FLOAT` can't store most decimal fractions exactly, so 0.1 + 0.2 is not exactly 0.3 and small errors add up. `DECIMAL` is exact. Whole paise or cents in an integer also work.
? How do you search without caring about capital letters?
Compare `LOWER(column) = LOWER(value)`, or use a case-insensitive collation. PostgreSQL also has `ILIKE`.
?+ Why can a function on a column in WHERE make a query slow?
A normal index stores the original values, not the results of the function. With `YEAR(d) = 2026` the database has to calculate the year for every row. A range on the plain column can use the index.
