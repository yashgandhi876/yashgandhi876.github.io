= `WHERE` is a doorman. He looks at one row at a time, asks your question, and lets the row in only if the answer is yes.
## WHERE: one row at a time
```sql Paid orders above 400
SELECT id, total, status
FROM orders
WHERE status = 'paid' AND total > 400;
```
Text goes in single quotes. `=` means equal, and `<>` means not equal. Most databases also accept `!=`.
| You want | You write |
|---|---|
| one of several values | `city IN ('Pune', 'Delhi')` |
| a range, both ends included | `total BETWEEN 200 AND 500` |
| starts with M | `name LIKE 'M%'` |
| contains “tea” | `name LIKE '%Tea%'` |
| exactly four letters | `name LIKE '____'` |
In `LIKE`, `%` stands for any number of characters, even none, and `_` stands for exactly one. PostgreSQL cares about capital letters in `LIKE`. MySQL and SQLite normally don't.
```task mid | Show the `id` and `total` of orders with a total from 300 to 600, both included.
hint: BETWEEN includes both ends.
sol:
SELECT id, total FROM orders WHERE total BETWEEN 300 AND 600;
```
## AND before OR
`AND` is stronger than `OR`, just as × comes before + in maths. This query looks right, but gives a surprise:
```sql Wrong: paid or pending orders above 600?
SELECT id, status, total
FROM orders
WHERE status = 'paid' OR status = 'pending' AND total > 600;
```
All paid orders came in, even small ones. The database read it as “paid, **or** (pending and above 600)”. Brackets say what you mean:
```sql Right: brackets around the OR
SELECT id, status, total
FROM orders
WHERE (status = 'paid' OR status = 'pending') AND total > 600;
```
> As soon as you mix `AND` and `OR`, add brackets. The next reader will thank you.
```task tea | Show the `name` and `price` of products that are tea or coffee and cost less than 200.
hint: Put the OR in brackets, or use IN ('tea', 'coffee').
sol:
SELECT name, price FROM products WHERE category IN ('tea', 'coffee') AND price < 200;
```
## Sorting with ORDER BY
```sql Biggest order first
SELECT id, total, placed_on
FROM orders
ORDER BY total DESC, placed_on;
```
`DESC` means from high to low. Without it you get `ASC`, from low to high. The second column only decides when the first one is equal.
! Without `ORDER BY` there is no order at all. The rows may look sorted today and come back differently after an update. If the order matters, write it.
```task newest | Show the `name` and `joined_on` of all customers, newest customer first.
hint: Dates can be sorted like numbers. The newest date is the highest.
order: 1
sol:
SELECT name, joined_on FROM customers ORDER BY joined_on DESC;
```
## LIMIT: only the first few
```sql The three biggest orders
SELECT id, total
FROM orders
ORDER BY total DESC
LIMIT 3;
```
`LIMIT 3 OFFSET 3` skips three rows and takes the next three. MySQL, PostgreSQL and SQLite use `LIMIT`. SQL Server uses `TOP` or `OFFSET … FETCH`, and Oracle uses `FETCH FIRST`.
! Always sort by something unique when you use `LIMIT`. If two orders have the same total, “the first three” could change from run to run. Add the id: `ORDER BY total DESC, id`.
```task cheap | Show the `name` and `price` of the two cheapest products, the cheapest first. If prices are equal, the lower `id` comes first.
hint: ORDER BY price, then id. Then LIMIT 2.
order: 0
sol:
SELECT name, price FROM products ORDER BY price, id LIMIT 2;
```
## DISTINCT: each value once
```sql Which statuses exist?
SELECT DISTINCT status FROM orders;
```
`DISTINCT` looks at the **whole row** you selected. `SELECT DISTINCT customer_id, status` gives each different pair once, not each customer once.
## The order the database works in
You write `SELECT` first, but it is one of the last steps. Step through it:
@demo order
| Step | Clause | What happens |
|---|---|---|
| 1 | `FROM`, `JOIN` | collect the rows |
| 2 | `WHERE` | throw away rows |
| 3 | `GROUP BY` | make piles |
| 4 | `HAVING` | throw away piles |
| 5 | `SELECT` | work out the columns |
| 6 | `DISTINCT` | remove repeated rows |
| 7 | `ORDER BY` | sort |
| 8 | `LIMIT` | cut |
This explains many error messages. A name you give in `SELECT` doesn't exist yet when `WHERE` runs, so standard SQL can't use it there. `ORDER BY` runs later, so it can.
~ “SQL is written in one order and logically executed in another: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. The planner may do it differently inside, but the result must be the same.”
```quiz You write `SELECT total * 2 AS doubled FROM orders WHERE doubled > 500`. Why do MySQL and PostgreSQL refuse it?
* `WHERE` runs before `SELECT`, so the name `doubled` doesn't exist yet | Repeat the calculation in WHERE, or put the query inside another one. SQLite is more relaxed and accepts it.
- You can't multiply in `SELECT` | You can calculate anything there.
- `doubled` needs quotes | Quotes would not help. The name is not known at that step.
```
?* In which order does SQL run the clauses of a query?
`FROM` and `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. That is why `WHERE` can't use a column alias or `COUNT(*)`, while `ORDER BY` can.
?* What does DISTINCT do?
It removes repeated rows from the result. It looks at all selected columns together, not only the first one. It costs work, so don't use it to hide duplicates that a wrong join created.
? What is the difference between BETWEEN and IN?
`BETWEEN` checks a range and includes both ends. `IN` checks a list of exact values.
? What do % and _ mean in LIKE?
`%` is any number of characters, also none. `_` is exactly one character.
? Are rows returned in the order they were inserted?
Not reliably. Without `ORDER BY` the database may return them in any order, and it can change after an update, a new index or an upgrade.
? What is the difference between LIMIT and OFFSET?
`LIMIT` says how many rows to return. `OFFSET` says how many to skip first. Skipping is not free: the database still has to walk past the skipped rows.
?+ Why is BETWEEN risky with dates that have a time?
`BETWEEN '2026-03-01' AND '2026-03-31'` stops at midnight at the start of the 31st, so most of that day is lost. Write `>= '2026-03-01' AND < '2026-04-01'`.
?+ How would you page through a very large table?
Remember the last id of the page and ask for `WHERE id > last ORDER BY id LIMIT 20`. It stays fast on page 5,000, while a big `OFFSET` gets slower and slower.
