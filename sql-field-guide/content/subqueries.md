= Some questions need an answer before you can ask them. “Who earns more than the average?” First find the average, then compare. A subquery lets you do both in one go.
## A query that gives one value
```sql Products that cost more than the average
SELECT name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products);
```
The inner query runs first and gives one number, 192. The outer query then uses it as if you had typed it.
```task second | Find the second highest salary. If several people share the top salary, the answer is still the next **different** one.
hint: The highest salary that is lower than the highest salary.
after: You will meet other ways to do this in the chapter on window functions.
sol:
SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);
```
## A query that gives a list
```sql Customers with a cancelled order
SELECT name
FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE status = 'cancelled');
```
Remember the `NOT IN` trap from the [chapter on NULL](nulls.html): one `NULL` in the list, and `NOT IN` returns nothing.
## A query that looks at the outer row
In a **correlated** subquery, the inner query uses a value from the outer row. Think of it as running again for every row.
```sql Who earns more than the average of their own department?
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(x.salary)
                  FROM employees x
                  WHERE x.dept_id = e.dept_id);
```
For Anita, the inner query takes the average of department 1. For Neel, it takes the average of department 2. With a big table, that can be a lot of repeated work, so planners often rewrite it as a join, and people often use a window function instead.
`EXISTS` asks only one thing: is there at least one row? It can stop at the first match, and what you put after its `SELECT` doesn't matter.
```sql Customers with at least one paid order above 500
SELECT c.name
FROM customers c
WHERE EXISTS (SELECT 1
              FROM orders o
              WHERE o.customer_id = c.id AND o.status = 'paid' AND o.total > 500);
```
Nobody appears twice, however many orders they have. With a join, you would need `DISTINCT`.
```task never | Show the `name` of every customer who has never had a **paid** order.
hint: NOT EXISTS, with the status inside the inner query.
sol:
SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'paid');
```
## WITH: give the steps a name
= `WITH` lets you say: “let's call this result `spend`, and now ask something about `spend`”. You read the query from top to bottom, like a recipe.
```sql Customers who spent more than the average customer
WITH spend AS (
  SELECT customer_id, SUM(total) AS money
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT c.name, s.money
FROM spend s
JOIN customers c ON c.id = s.customer_id
WHERE s.money > (SELECT AVG(money) FROM spend);
```
Each named step is a **common table expression**, or CTE. It lives only during this query. You can write several, separated by commas, and a later one can use the ones before it.
| | Subquery | CTE (`WITH`) | View | Temporary table |
|---|---|---|---|---|
| Has a name | only inside this spot | yes | yes | yes |
| Can be used again | no | in this query | in every query | until you disconnect |
| Stores rows | no | normally no | no | yes |
```task avgorder | Use `WITH` to find the average number of orders per customer. Count only customers who have at least one order.
hint: First count the orders for each customer. Then take AVG of those counts.
sol:
WITH n AS (SELECT customer_id, COUNT(*) AS orders FROM orders GROUP BY customer_id) SELECT AVG(orders * 1.0) FROM n;
```
## A query that repeats itself
A **recursive** CTE starts with some rows and keeps adding the next step until nothing new comes. It is how you walk through a tree, such as a company, a folder structure or comments with replies.
```sql Everyone below Anita, with their level
WITH RECURSIVE team AS (
  SELECT id, name, 1 AS level
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, t.level + 1
  FROM employees e
  JOIN team t ON e.manager_id = t.id
)
SELECT name, level FROM team ORDER BY level, name;
```
The part above `UNION ALL` is the start: people without a manager. The part below finds the people who report to somebody already in the team. When a round finds nobody, it stops.
! If the data goes round in a circle, with A managing B and B managing A, a recursive query never ends. Add a limit such as `WHERE t.level < 20`.
## Putting results under each other
Joins put columns **side by side**. Set operations put rows **under each other**. Both queries need the same number of columns, with types that fit.
```sql Customers and employees in one list
SELECT name, 'customer' AS kind FROM customers
UNION ALL
SELECT name, 'employee' FROM employees
ORDER BY name
LIMIT 5;
```
| Operator | Gives |
|---|---|
| `UNION ALL` | all rows of both |
| `UNION` | all rows of both, each different row once |
| `INTERSECT` | rows that are in both |
| `EXCEPT` | rows of the first that are not in the second (`MINUS` in Oracle) |
> Use `UNION ALL` unless you really need repeated rows removed. `UNION` has to compare all rows, which costs time.
```task both | Show the `customer_id` of customers who have at least one paid order **and** at least one order that is not paid.
hint: Two queries with INTERSECT between them. Or two EXISTS.
sol:
SELECT customer_id FROM orders WHERE status = 'paid' INTERSECT SELECT customer_id FROM orders WHERE status <> 'paid';
```
```quiz You only need to know **whether** a customer has an order, not which one. What fits best?
* `EXISTS` | It can stop at the first order it finds, and it never repeats the customer.
- `JOIN` | It works, but a customer with five orders appears five times.
- `COUNT(*) > 0` | It works, but it counts all of them, although one would be enough.
```
?* What is a subquery? What is a correlated subquery?
A subquery is a query inside another one. A normal one can run once, by itself. A correlated one uses a value from the outer row, so logically it runs again for each outer row.
?* What is a CTE, and why use one?
A named result defined with `WITH`, which exists only for one query. It splits a long query into readable steps, can be used more than once, and can be recursive.
?* What is the difference between UNION and UNION ALL?
`UNION` removes repeated rows, which takes extra work. `UNION ALL` keeps everything and is faster. Use `ALL` unless you need the rows to be different.
?* How do you find the second highest salary?
`SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)`. For the Nth highest, use `DENSE_RANK()`. Ask first whether ties count as one place.
? What is the difference between IN and EXISTS?
`IN` compares a value with a list. `EXISTS` checks whether the inner query finds any row. Planners often treat them the same, but `NOT IN` breaks when the list has a `NULL`, and `NOT EXISTS` doesn't.
? What is the difference between a CTE and a temporary table?
A CTE is part of one query. A temporary table stores rows, can have an index, and lives until the session ends. Use one when you need the same big result many times.
? What is a recursive CTE good for?
For data shaped like a tree or a chain: managers, categories, comments, and also for making a list of dates or numbers.
?+ Does a CTE make a query faster?
Not by itself. Often the planner simply merges it into the query. Sometimes it is worked out once and stored, which can help or hurt. Check with `EXPLAIN`.
