## The order of a query
`FROM` and `JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`
## Say it in one line
| Topic | One line |
|---|---|
| `WHERE` or `HAVING` | rows before grouping, or groups after it |
| `NULL` | means unknown; use `IS NULL`; `NOT IN` with a `NULL` gives nothing |
| `COUNT(*)` or `COUNT(col)` | all rows, or rows where the column has a value |
| `INNER` or `LEFT JOIN` | only pairs, or also left rows without a partner |
| Filter in a left join | in `ON` it keeps the unmatched rows, in `WHERE` it loses them |
| `UNION` or `UNION ALL` | removes repeated rows, or keeps all and is faster |
| `IN` or `EXISTS` | compares with a list, or asks whether any row exists |
| `ROW_NUMBER`, `RANK`, `DENSE_RANK` | for 100, 90, 90, 80: 1 2 3 4, then 1 2 2 4, then 1 2 2 3 |
| `DELETE`, `TRUNCATE`, `DROP` | some rows, all rows, the table itself |
| 1NF, 2NF, 3NF | one value per cell; the whole key; nothing but the key |
| Index | sorted copy, usually a B-tree; faster reading, slower writing |
| Index on `(a, b)` | helps for `a` and for `a, b`, not for `b` alone |
| Covering index | has every column the query needs |
| ACID | all or nothing, rules hold, no disturbing, survives a crash |
| Default isolation | read committed in PostgreSQL, repeatable read in MySQL |
| Deadlock | two wait for each other; lock in the same order and retry |
| Injection | never glue input into SQL; use parameters |
| N+1 | one query per item; use a join or one `IN` query |
## Four queries to know by heart
```sql Second highest salary
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```
```sql The top earner of each department
WITH r AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS place
  FROM employees
  WHERE dept_id IS NOT NULL
)
SELECT dept_id, name, salary FROM r WHERE place = 1;
```
```sql Customers without orders
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```
```sql Emails that appear more than once
SELECT email, COUNT(*) AS times
FROM newsletter
GROUP BY email
HAVING COUNT(*) > 1;
```
## Five minutes before the interview
- Ask about ties, `NULL`s and missing rows before you write.
- Say what one row of the result is.
- Build the query in steps with `WITH`, and speak while you do it.
- Test it aloud with three rows.
- If you don't know something, say how you would find out: `EXPLAIN`, a small test, the manual.
