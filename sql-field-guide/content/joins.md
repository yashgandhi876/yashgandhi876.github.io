= A join puts two tables side by side and matches their rows, like laying the guest list next to the seating plan and drawing a line between equal names.
## Why the data is split at all
The order table says `customer_id = 1`, not “Rhea, Pune”. If Rhea moves, one row changes instead of a hundred orders. The price of this tidiness is that you have to put the pieces together again when you ask a question. That is what a join does.
```sql Orders with the customer's name
SELECT o.id, c.name, o.total
FROM orders o
JOIN customers c ON c.id = o.customer_id;
```
`o` and `c` are short names for the tables. `ON` says which rows belong together, nearly always a foreign key and the primary key it points to.
## See every kind of join
Zoya has no orders. In this demo there is also an order whose customer is unknown, so both sides have somebody without a partner. Choose a join and watch who stays.
@demo join
| Join | Keeps |
|---|---|
| `INNER JOIN`, or just `JOIN` | only the pairs |
| `LEFT JOIN` | the pairs, and every left row without a partner |
| `RIGHT JOIN` | the pairs, and every right row without a partner |
| `FULL JOIN` | the pairs, and the lonely rows of both sides |
| `CROSS JOIN` | every left row with every right row, with no condition |
Where a partner is missing, its columns are filled with `NULL`. MySQL has no `FULL JOIN`. There you combine a `LEFT JOIN` and a `RIGHT JOIN` with `UNION`.
> Most people never use `RIGHT JOIN`. Swap the tables and write a `LEFT JOIN`, so you can always read “keep everything on the left”.
```task dept | Show each employee's `name` with the `name` of their department. Leave out employees who have no department.
hint: JOIN departments d ON d.id = e.dept_id
sol:
SELECT e.name, d.name FROM employees e JOIN departments d ON d.id = e.dept_id;
```
## Finding who is missing
A `LEFT JOIN` leaves `NULL` where there is no partner. Keep only those rows, and you have found everybody without a match. This is one of the most common interview questions.
```sql Customers who never ordered
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```
```task unsold | Which products were never ordered? Show the product `name`.
hint: LEFT JOIN order_items, then keep the rows where order_items has NULL.
sol:
SELECT p.name FROM products p LEFT JOIN order_items i ON i.product_id = p.id WHERE i.product_id IS NULL;
```
## ON or WHERE?
For an inner join it makes no difference. For a left join it changes the answer. Suppose you want every customer with their number of **paid** orders, including zero.
```sql Condition in ON: Zoya stays, with 0
SELECT c.name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;
```
```sql Condition in WHERE: Zoya is gone
SELECT c.name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;
```
Zoya's row has `NULL` as its status. `NULL = 'paid'` is unknown, so `WHERE` throws her out, and the left join has quietly become an inner join.
! Also note `COUNT(o.id)` instead of `COUNT(*)`. Zoya has one row in the result, filled with `NULL`s. `COUNT(*)` would count that row and say 1.
```task spend | For every customer, show the `name` and the total money of their **paid** orders. Customers without paid orders must appear with 0.
hint: LEFT JOIN with the status in ON, then COALESCE(SUM(o.total), 0). Group by the id, because two customers can have the same name.
sol:
SELECT c.name, COALESCE(SUM(o.total), 0) AS money FROM customers c LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' GROUP BY c.id, c.name;
```
## A table joined to itself
Employees and their managers are in the same table. Use it twice, with two names, and pretend they are two tables. This is a **self join**.
```sql Each employee with their manager
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id;
```
```task overboss | Who earns more than their own manager? Show the employee's `name`.
hint: Self join on e.manager_id = m.id, then compare the two salaries.
after: This is one of the best-known SQL interview questions.
sol:
SELECT e.name FROM employees e JOIN employees m ON m.id = e.manager_id WHERE e.salary > m.salary;
```
## Three tables, and the doubling trap
```sql What did Rhea buy?
SELECT o.id AS order_id, p.name, i.qty
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
JOIN products p ON p.id = i.product_id
WHERE c.name = 'Rhea'
ORDER BY o.id, p.name;
```
Order 101 appears twice, because it has two items. That is correct here. But add up the wrong column, and you count money twice:
```sql Wrong: order 101 is counted two times
SELECT SUM(o.total) AS money
FROM orders o
JOIN order_items i ON i.order_id = o.id
WHERE o.customer_id = 1;
```
```sql Right: add up before you join, or don't join
SELECT SUM(total) AS money
FROM orders
WHERE customer_id = 1;
```
> After a join, ask yourself: what is one row now? Here it is one **item**, no longer one order. Never add up a column that belongs to a bigger thing than the row.
```task best | For each product that was ordered, show its `name` and the total quantity ordered in orders that are **paid**.
hint: products, order_items and orders. Group by the product.
sol:
SELECT p.name, SUM(i.qty) AS sold FROM products p JOIN order_items i ON i.product_id = p.id JOIN orders o ON o.id = i.order_id WHERE o.status = 'paid' GROUP BY p.id, p.name;
```
## How the database does it
You write one word, `JOIN`, and the planner chooses one of three methods. Senior interviews often ask about them.
| Method | How it works | Good when |
|---|---|---|
| Nested loop | for each row on the left, look up the matches on the right | the left side is small and the right side has an index |
| Hash join | put the smaller table into a hash table, then run through the other one | both sides are big and the condition is `=` |
| Merge join | walk through two sorted lists at the same time | both sides are already sorted by the join column |
```quiz Table A has 3 rows and table B has 4 rows. How many rows does `A CROSS JOIN B` give?
* 12 | Every row of A meets every row of B: 3 × 4.
- 7 | That would be putting them under each other, as UNION ALL does.
- 4 | A cross join has no condition, so nothing is matched or dropped.
```
?* What are the types of joins?
Inner join keeps matching pairs. Left join also keeps unmatched left rows, right join unmatched right rows, and full join both. Cross join gives every combination. A self join is a table joined to itself.
?* What is the difference between INNER JOIN and LEFT JOIN?
An inner join drops rows without a match. A left join keeps every row of the left table and fills the right side with `NULL` when there is no match.
?* How do you find customers who never placed an order?
`LEFT JOIN` orders and keep rows where the order's id `IS NULL`, or use `NOT EXISTS`. Avoid `NOT IN` if the column can be `NULL`.
?* What is a self join? Give an example.
A table joined to itself under two aliases. The usual example is employees and managers in one table: `JOIN employees m ON e.manager_id = m.id`.
? What is the difference between a condition in ON and in WHERE?
With an inner join, none. With a left join, a condition in `ON` decides who matches, while `WHERE` runs afterwards and can throw out the unmatched rows, which turns it into an inner join.
? What is a Cartesian product?
Every row of one table combined with every row of the other. It is what `CROSS JOIN` gives, and what you get by accident when you forget the join condition.
? Why can a join return more rows than either table?
Because a row can have several matches. One order with five items becomes five rows. Then sums over order columns are counted several times.
? What is a natural join, and why avoid it?
It joins on all columns that happen to have the same name. Add a column such as `created_at` to both tables, and the query silently changes. Write the condition yourself.
?+ How does the database actually perform a join?
With a nested loop, a hash join or a merge join. The planner chooses by table size, indexes and sort order. A nested loop without an index on two large tables is a common reason for a slow query.
?+ JOIN or subquery: which is faster?
Often the planner turns them into the same plan. Write the clearer one, then look at `EXPLAIN` if it is slow. Use `EXISTS` when you only need to know whether a match exists.
