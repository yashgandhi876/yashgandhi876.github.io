= `GROUP BY` squeezes a pile into one row. A window function keeps every row, looks around in its pile, and writes what it sees in a new column.
## Compare each row with its group
Say you want each employee **and** the average of their department. With `GROUP BY`, the employees are gone. With a window, they stay:
```sql Every row, plus something about its group
SELECT name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_average
FROM employees
WHERE dept_id IS NOT NULL;
```
`OVER` is what makes it a window function. Inside it you say which rows to look at:
| Part | Meaning |
|---|---|
| `PARTITION BY dept_id` | make a separate pile for each department |
| `ORDER BY salary DESC` | sort inside the pile |
| `ROWS BETWEEN …` | look only at some rows near this one |
Try them out. Change the function and the piles, and see what the new column says.
@demo window
## Three ways to rank
All three give places in a sorted list. They differ only when two values are equal.
```sql Two people earn 90000
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC, id) AS row_num,
       RANK()       OVER (ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC) AS dense
FROM employees;
```
| Function | Ties | After a tie |
|---|---|---|
| `ROW_NUMBER` | still different numbers | goes on normally |
| `RANK` | the same number | skips places: 3, 3, 5 |
| `DENSE_RANK` | the same number | no gap: 3, 3, 4 |
Think of a race. With `RANK`, two silver medals mean there is no bronze. With `DENSE_RANK`, the next runner still gets bronze.
```task third | Use `DENSE_RANK` to find the third highest **different** salary. Show just that salary, once.
hint: Rank in a CTE, then WHERE place = 3. DISTINCT, because several people can earn it.
sol:
WITH r AS (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS place FROM employees) SELECT DISTINCT salary FROM r WHERE place = 3;
```
## The best of each group
This pattern answers a whole family of questions: the latest order of each customer, the top earner of each department, the newest price of each product.
```sql The latest order of each customer
WITH ranked AS (
  SELECT id, customer_id, placed_on, total,
         ROW_NUMBER() OVER (PARTITION BY customer_id
                            ORDER BY placed_on DESC, id DESC) AS rn
  FROM orders
)
SELECT customer_id, id, placed_on, total
FROM ranked
WHERE rn = 1
ORDER BY customer_id;
```
Why the extra step? Window functions run **after** `WHERE`, `GROUP BY` and `HAVING`, so `WHERE rn = 1` can't be in the same query. Number the rows first, then filter outside.
> One winner per group: `ROW_NUMBER`. Everybody who shares the first place: `RANK` or `DENSE_RANK`. In an interview, ask which one they want.
```task topdept | Show the top earner of each department: `dept_id`, `name` and `salary`. If two people share the top salary, show both. Leave out people without a department.
hint: DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC), then keep place 1.
sol:
WITH r AS (SELECT dept_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS place FROM employees WHERE dept_id IS NOT NULL) SELECT dept_id, name, salary FROM r WHERE place = 1;
```
## Running totals
Add `ORDER BY` inside the window, and `SUM` adds up from the first row to the current one.
```sql Money so far
SELECT id, placed_on, total,
       SUM(total) OVER (ORDER BY placed_on, id) AS so_far
FROM orders
WHERE status = 'paid';
```
You can also choose exactly which rows count. This is the average of this order and the two before it, a **moving average**:
```sql Average of the last three orders
SELECT id, total,
       ROUND(AVG(total) OVER (ORDER BY placed_on, id
                        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 0) AS last_three
FROM orders
WHERE status = 'paid';
```
! With `ORDER BY` alone, rows that are **equal** in the sort are added together in one jump, because the default window is a `RANGE`. Sort by something unique, or write `ROWS UNBOUNDED PRECEDING`.
```task running | For each customer, show `customer_id`, `id` and a running total of their own orders, from the oldest to the newest. Use all statuses.
hint: SUM(total) OVER (PARTITION BY customer_id ORDER BY placed_on, id)
sol:
SELECT customer_id, id, SUM(total) OVER (PARTITION BY customer_id ORDER BY placed_on, id) AS so_far FROM orders;
```
## Looking at the row before
`LAG` reads a value from the row before, and `LEAD` from the row after. They are the easy way to compare today with yesterday.
```sql How many days since the previous order?
SELECT customer_id, id, placed_on,
       LAG(placed_on) OVER (PARTITION BY customer_id ORDER BY placed_on) AS previous,
       DATEDIFF(placed_on, LAG(placed_on) OVER (PARTITION BY customer_id ORDER BY placed_on)) AS days
FROM orders
ORDER BY customer_id, placed_on;
```
The first order of each customer has nothing before it, so it gets `NULL`.
```task grew | Show the `id` of every order whose total is higher than the order **before it** by the same customer.
hint: Put LAG(total) in a CTE, then compare in the outer query.
sol:
WITH x AS (SELECT id, total, LAG(total) OVER (PARTITION BY customer_id ORDER BY placed_on, id) AS before_it FROM orders) SELECT id FROM x WHERE total > before_it;
```
```quiz The salaries are 100, 90, 90 and 80. What does `RANK()` give the person who earns 80?
* 4 | Two people share place 2, so place 3 is skipped.
- 3 | That is DENSE_RANK, which leaves no gap.
- 2 | Place 2 belongs to the two people with 90.
```
?* What is a window function? How is it different from GROUP BY?
It calculates over a set of rows around the current one, but keeps every row. `GROUP BY` returns one row for each group. You recognise a window function by `OVER`.
?* What is the difference between ROW_NUMBER, RANK and DENSE_RANK?
`ROW_NUMBER` always gives different numbers. `RANK` gives ties the same number and then skips places. `DENSE_RANK` gives ties the same number without skipping.
?* How do you get the top N rows of each group?
Number the rows with `ROW_NUMBER() OVER (PARTITION BY group ORDER BY value DESC)` in a CTE, and keep `rn <= N` outside. Use `DENSE_RANK` if ties should all be included.
?* What does PARTITION BY do?
It splits the rows into separate groups for the window function. The calculation starts again in each group. Without it, all rows are one group.
? What do LAG and LEAD do?
`LAG` reads a value from an earlier row in the window, `LEAD` from a later one. They are used to compare a row with the previous one without a self join.
? How do you calculate a running total?
`SUM(amount) OVER (ORDER BY date, id)`. Add `PARTITION BY` to start again for each customer.
? Why can't you use a window function in WHERE?
Because `WHERE` runs first, and window functions are worked out later, together with `SELECT`. Put the window function in a CTE or subquery and filter outside.
?+ What is the difference between ROWS and RANGE?
`ROWS` counts physical rows. `RANGE` works with values, so rows that are equal in the sort belong together. The default with `ORDER BY` is `RANGE` up to the current row.
?+ What does NTILE(4) do?
It deals the sorted rows into four groups that are as equal as possible, and gives each row its group number. It is used for quarters such as “the top 25%”.
