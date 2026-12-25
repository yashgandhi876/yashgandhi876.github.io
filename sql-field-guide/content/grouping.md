= `GROUP BY` sorts your rows into piles, such as one pile for each city. Then `COUNT`, `SUM` or `AVG` gives **one number for each pile**.
## One number for the whole table
```sql Five questions at once
SELECT COUNT(*) AS orders,
       SUM(total) AS money,
       AVG(total) AS average,
       MIN(total) AS smallest,
       MAX(total) AS biggest
FROM orders
WHERE status = 'paid';
```
These are **aggregate functions**. They take many rows and give back one value.
```task cups | How many different products have been ordered at least once? Give one number.
hint: COUNT(DISTINCT …) on order_items.
sol:
SELECT COUNT(DISTINCT product_id) FROM order_items;
```
## One number for each pile
Choose how to make the piles, and watch the rows move.
@demo groups
```sql Money per status
SELECT status, COUNT(*) AS orders, SUM(total) AS money
FROM orders
GROUP BY status;
```
You can group by more than one column. Then every different **combination** gets its own pile:
```sql Per customer and status
SELECT customer_id, status, COUNT(*) AS orders
FROM orders
GROUP BY customer_id, status
ORDER BY customer_id, status;
```
```task percat | For each product `category`, show the category and its highest price.
hint: GROUP BY category, with MAX(price).
sol:
SELECT category, MAX(price) FROM products GROUP BY category;
```
## The golden rule of GROUP BY
Every column in `SELECT` must either be in `GROUP BY` or be inside an aggregate function.
Think about why. A pile holds three orders with three different dates. If you ask for `placed_on`, which of the three should the database show? There is no good answer, so PostgreSQL gives an error, and so does MySQL with its normal settings. SQLite picks one for you, which is worse, because the result looks fine and isn't.
```sqlite SQLite answers. MySQL and PostgreSQL refuse
SELECT customer_id, placed_on, SUM(total)
FROM orders
GROUP BY customer_id;
```
## WHERE or HAVING?
@fig having
`WHERE` throws away **rows before** the piles are made. `HAVING` throws away **whole piles afterwards**.
```sql Customers with at least 2 paid orders
SELECT customer_id, COUNT(*) AS paid_orders
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
HAVING COUNT(*) >= 2;
```
> If a condition is about one row, put it in `WHERE`. The database then has fewer rows to group. Use `HAVING` only for conditions about the pile, such as a count or a sum.
```task rich | Which departments pay more than 100000 on average? Show `dept_id` and the average salary. Leave out employees without a department.
hint: WHERE dept_id IS NOT NULL, then GROUP BY, then HAVING AVG(salary) > 100000.
sol:
SELECT dept_id, AVG(salary) FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING AVG(salary) > 100000;
```
## Counting only some rows
A `CASE` inside `SUM` counts only the rows you care about. It turns rows into columns, which is called a **pivot**.
```sql One line per customer
SELECT customer_id,
       SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
       SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) AS money
FROM orders
GROUP BY customer_id
ORDER BY customer_id;
```
```task monthly | For each month, show the month number and the money from **paid** orders placed in 2026. Sort by month.
hint: MONTH(placed_on) in SELECT and in GROUP BY. Filter the status and the year in WHERE.
order: 0
after: In real reports, group by year and month together, or January 2026 and January 2027 end up in one pile.
sol:
SELECT MONTH(placed_on) AS m, SUM(total) AS money FROM orders WHERE status = 'paid' AND placed_on >= '2026-01-01' AND placed_on < '2027-01-01' GROUP BY MONTH(placed_on) ORDER BY m;
```
```quiz Why does `WHERE COUNT(*) > 2` give an error?
* When `WHERE` runs, there are no piles yet, so there is nothing to count | Use HAVING, which runs after GROUP BY.
- `COUNT(*)` must have a column name | COUNT(*) is fine.
- You can't compare a count with a number | You can, in HAVING.
```
?* What is the difference between WHERE and HAVING?
`WHERE` filters rows before grouping and can't use aggregates. `HAVING` filters groups after grouping and can. Put conditions about single rows in `WHERE`, so less data is grouped.
?* What does GROUP BY do?
It collects rows with the same values into groups, so that aggregate functions such as `COUNT`, `SUM`, `AVG`, `MIN` and `MAX` give one result for each group.
?* How do you find duplicate values in a column?
`SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1`. Group by the column that should be unique and keep the groups with more than one row.
? Can you use GROUP BY without an aggregate function?
Yes. It then gives each combination once, the same as `DISTINCT`.
? Can you use HAVING without GROUP BY?
Yes. The whole table is then one group, so you get one row or none.
? What do aggregate functions do with NULL?
They skip it, except `COUNT(*)`, which counts rows. `SUM` over no rows gives `NULL`, not 0, so people often wrap it in `COALESCE`.
? How do you turn rows into columns?
Put a `CASE` inside an aggregate, one for each column: `SUM(CASE WHEN month = 1 THEN total ELSE 0 END) AS jan`. Some databases also have a `PIVOT` keyword.
?+ Is COUNT(1) faster than COUNT(*)?
No. In today's databases they do the same work. `COUNT(*)` is the standard way to count rows.
?+ How would you get subtotals and a grand total in one query?
With `ROLLUP`: `GROUP BY ROLLUP (city, status)` in PostgreSQL, or `GROUP BY city, status WITH ROLLUP` in MySQL.
