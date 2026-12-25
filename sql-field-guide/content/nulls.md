= `NULL` means “we don't know”. It isn't zero and it isn't an empty text. Ask “is this unknown city Pune?” and the only honest answer is “I don't know”.
## Three answers, not two
Most languages know true and false. SQL has a third answer: **unknown**. Every comparison with `NULL` gives unknown, even `NULL = NULL`. If you don't know the height of two people, you can't say that they are equally tall.
`WHERE` keeps a row only when the answer is **true**. Unknown is not good enough.
```sql Neha has no city. Is she here?
SELECT name, city FROM customers WHERE city <> 'Pune';
```
Neha is missing. We don't know her city, so the database can't promise that it isn't Pune. To include her, ask for it:
```sql Everyone who is not known to live in Pune
SELECT name, city
FROM customers
WHERE city <> 'Pune' OR city IS NULL;
```
> Use `IS NULL` and `IS NOT NULL`. Never write `= NULL`: it is unknown for every row, so you get nothing back and no error.
```task nocity | Show the `name` of customers whose city is not known.
hint: IS NULL, not = NULL.
sol:
SELECT name FROM customers WHERE city IS NULL;
```
## Combining unknown answers
Choose two answers and see what `AND`, `OR` and `NOT` make of them.
@demo nulls
The trick is to ask: could the missing answer still change the result? `FALSE AND unknown` is false, because nothing can save it. `TRUE AND unknown` is unknown, because it depends on the missing answer.
## NULL in calculations and counts
`NULL` spreads. `100 + NULL` is `NULL`. But the counting functions skip it:
```sql Three ways to count
SELECT COUNT(*) AS all_rows,
       COUNT(city) AS with_city,
       COUNT(DISTINCT city) AS different_cities
FROM customers;
```
`AVG` skips missing values too. The average of 10, 20 and `NULL` is 15, not 10. Decide whether that is what you want.
`COALESCE` takes the first value that isn't `NULL`:
```sql A readable list
SELECT name, COALESCE(city, 'not given') AS city FROM customers;
```
`NULLIF(a, b)` does the reverse: it gives `NULL` when both are equal. Its best use is `total / NULLIF(qty, 0)`, which gives `NULL` instead of a “division by zero” error.
```task boss | Show each employee's `name` and `manager_id`. Show 0 when there is no manager.
hint: COALESCE(manager_id, 0)
sol:
SELECT name, COALESCE(manager_id, 0) AS manager_id FROM employees;
```
## The NOT IN trap
Which employees are nobody's manager? This looks right:
```sql Zero rows. Why?
SELECT name
FROM employees
WHERE id NOT IN (SELECT manager_id FROM employees);
```
Anita has no manager, so the list on the right contains a `NULL`. For Rohan, the database asks: is 2 different from 1, **and** from 4, **and** from unknown? The last answer is unknown, so the whole thing is unknown, and nobody gets in.
```sql NOT EXISTS doesn't have this problem
SELECT e.name
FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM employees x WHERE x.manager_id = e.id);
```
~ “`NOT IN` with a NULL in the list returns no rows, because every comparison becomes unknown. I use `NOT EXISTS`, or I filter the NULLs out.”
```quiz A table has 10 rows. In 3 of them, `phone` is `NULL`. What does `COUNT(phone)` give?
* 7 | COUNT(column) counts only rows where the column has a value.
- 10 | That would be COUNT(*).
- 3 | It counts the values that are there, not the missing ones.
```
```task idle | Which departments have no employees? Show the department `name`. Some employees have no department, so be careful with `NOT IN`.
hint: Use NOT EXISTS, or add WHERE dept_id IS NOT NULL to the inner query.
sol:
SELECT d.name FROM departments d WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id);
```
?* What is NULL? Is it the same as 0 or an empty string?
No. `NULL` means the value is missing or unknown. Zero and an empty string are known values. (Oracle is an exception: it stores an empty string as `NULL`.)
?* What is the difference between COUNT(*), COUNT(column) and COUNT(DISTINCT column)?
`COUNT(*)` counts rows. `COUNT(column)` counts rows where that column isn't `NULL`. `COUNT(DISTINCT column)` counts different values, without `NULL`.
?* Why can NOT IN return no rows at all?
Because the list contains a `NULL`. Comparing with it gives unknown, so no row can be proven to be outside the list. Use `NOT EXISTS`.
? Why does WHERE x = NULL never match?
Any comparison with `NULL` is unknown, and `WHERE` only keeps rows that are true. Use `IS NULL`.
? What does COALESCE do?
It returns the first of its arguments that isn't `NULL`. It is often used to show a default, or to turn an empty `SUM` into 0.
? How does GROUP BY treat NULLs?
It puts all `NULL`s together in one group, although two `NULL`s are not “equal” in a comparison. `DISTINCT` does the same.
?+ Can a UNIQUE column hold more than one NULL?
In MySQL, PostgreSQL and SQLite, yes, by default, because two unknown values don't count as equal. SQL Server allows only one.
?+ Where do NULLs go when you sort?
It depends. MySQL and SQLite put them first when sorting upwards, PostgreSQL and Oracle put them last. PostgreSQL, Oracle and SQLite let you write `NULLS FIRST` or `NULLS LAST`.
