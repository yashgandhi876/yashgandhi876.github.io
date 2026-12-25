= Reading is safe. Changing isn't. `UPDATE` and `DELETE` do exactly what you say, to every row that fits, without asking “are you sure?”
## Adding rows
```sql Insert, then look
INSERT INTO products (id, name, category, price)
VALUES (6, 'Ginger Tea', 'tea', 150),
       (7, 'Oat Latte', 'coffee', 340);

SELECT * FROM products WHERE id > 5;
```
Name the columns. Then the statement still works when somebody adds a column to the table. You can also insert the result of a query with `INSERT INTO … SELECT …`.
```task addc | Add the customer with id 50, name Leela, city Goa, who joined on 2026-03-15.
state: SELECT * FROM customers ORDER BY id
hint: INSERT INTO customers (id, name, city, joined_on) VALUES (…). Text and dates go in single quotes.
sol:
INSERT INTO customers (id, name, city, joined_on) VALUES (50, 'Leela', 'Goa', '2026-03-15');
```
## Changing and removing rows
```sql Tea gets 10% more expensive
UPDATE products
SET price = price * 110 / 100
WHERE category = 'tea';

SELECT name, price FROM products;
```
! Without `WHERE`, `UPDATE` changes **every** row and `DELETE` removes **every** row. Nearly every team has a story about this.
Four habits that save you:
- Write the `WHERE` first, as a `SELECT`. Look at the rows, then turn it into an `UPDATE`.
- Start a transaction, make the change, check the number of changed rows, and only then `COMMIT`.
- Use an account that can only read when you only want to look.
- Have a backup, and try out sometimes whether you can restore it.
```task raise | Give everyone in department 2 a raise of 5000.
state: SELECT id, salary FROM employees ORDER BY id
hint: UPDATE employees SET salary = … WHERE …
sol:
UPDATE employees SET salary = salary + 5000 WHERE dept_id = 2;
```
```task cancel | Delete all items that belong to **cancelled** orders. The orders themselves stay.
state: SELECT order_id, product_id FROM order_items ORDER BY order_id, product_id
hint: DELETE FROM order_items WHERE order_id IN (SELECT …)
sol:
DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE status = 'cancelled');
```
## DELETE, TRUNCATE or DROP?
Think of a filing cabinet. `DELETE` takes out chosen papers one by one. `TRUNCATE` empties the whole drawer at once. `DROP` throws away the drawer.
| | `DELETE` | `TRUNCATE` | `DROP` |
|---|---|---|---|
| Removes | the rows you choose | all rows | the table itself |
| `WHERE` | yes | no | no |
| Speed on a big table | slow, row by row | fast | fast |
| Can you undo it before `COMMIT`? | yes | not in MySQL or Oracle; yes in PostgreSQL and SQL Server | not in MySQL or Oracle; yes in PostgreSQL and SQL Server |
| Runs delete triggers | yes | no | no |
| Counter for new ids | goes on | starts again in MySQL and SQL Server; in PostgreSQL only if you ask | gone |
## Insert, or update if it is there
Saving a setting, or counting a visit: if the row is new, add it, and if it exists, change it. This is called an **upsert**. Checking first and then inserting is not safe, because another user can insert between your two steps. One statement does both at once:
```sqlite The PostgreSQL and SQLite way
INSERT INTO products (id, name, category, price)
VALUES (1, 'Masala Tea', 'tea', 130)
ON CONFLICT (id) DO UPDATE SET price = excluded.price;

SELECT id, name, price FROM products WHERE id = 1;
```
MySQL writes `ON DUPLICATE KEY UPDATE` for the same idea. SQL Server and Oracle use `MERGE`.
## Hiding instead of deleting
Many systems never really delete important rows. They set `deleted_at` to the current time and leave those rows out of every query. This is a **soft delete**.
| Good | Bad |
|---|---|
| you can bring things back | every query must remember the filter |
| you keep the history | the table keeps growing |
| other rows still point to something | a unique email stays taken; personal data stays although it was “deleted” |
```task dupes | The newsletter table has the same email several times. Delete the extra rows and keep the one with the **lowest** `id` for each email.
state: SELECT * FROM newsletter ORDER BY id
hint: Find the ids to keep with SELECT MIN(id) … GROUP BY email. Delete all others.
after: A classic interview task. MySQL doesn't let you read the table you are deleting from in this way, so there you wrap the inner query once more: IN (SELECT id FROM (SELECT MIN(id) AS id …) AS keepers).
sol:
DELETE FROM newsletter WHERE id NOT IN (SELECT MIN(id) FROM newsletter GROUP BY email);
```
```quiz You run `DELETE FROM orders` by mistake, inside a transaction. You haven't committed yet. What now?
* `ROLLBACK` brings all rows back | Until COMMIT, nothing is final. That is why careful people start a transaction first.
- The rows are gone for good | That is true only after COMMIT. Many tools commit by themselves after every statement, so check yours.
- Only a backup can help | You need the backup only after the change was committed.
```
?* What is the difference between DELETE, TRUNCATE and DROP?
`DELETE` removes chosen rows, one by one, and can be rolled back. `TRUNCATE` empties the whole table quickly. `DROP` removes the table itself. In MySQL and Oracle, `TRUNCATE` and `DROP` commit at once and can't be rolled back.
?* How do you delete duplicate rows but keep one?
Decide which one to keep, usually the lowest id. Delete rows whose id isn't in `SELECT MIN(id) … GROUP BY email`, or number them with `ROW_NUMBER()` for each email and delete all above 1. Then add a unique constraint.
? What is an upsert?
One statement that inserts a row, or updates it if the key already exists. `ON CONFLICT` in PostgreSQL and SQLite, `ON DUPLICATE KEY UPDATE` in MySQL, `MERGE` elsewhere.
? Why not check with SELECT first, and then INSERT?
Between the two statements, another user can insert the same row. A unique constraint plus an upsert is safe, because the database does it as one step.
? What is a soft delete?
Marking a row as deleted, for example with `deleted_at`, instead of removing it. You can restore it, but every query needs the filter and the table keeps growing.
? How would you delete ten million old rows from a busy table?
In small batches, such as 5,000 rows at a time, with a short break in between. One huge delete holds locks for long and makes the log grow. If the table is split by month, dropping a whole month is even better.
?+ How do you change a column of a huge table without stopping the site?
In small steps that work with both versions of the program: add the new column, write to both, copy the old data in batches, switch the reading, and remove the old column later.
