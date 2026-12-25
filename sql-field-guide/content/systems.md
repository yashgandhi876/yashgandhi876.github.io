= Your queries are right. Now a million people use them, some of them with bad intentions. This chapter is about the ideas that keep a real database safe and quick.
## SQL injection
Many programs build a query by gluing text together. Then a user can type a piece of SQL, and the database obeys it. Try to log in without knowing the password.
@demo injection
The cure is to send the query and the values **separately**, with placeholders. The database first understands the question and only then puts the value in. Whatever the user types stays a value and never becomes a command. This is called a **prepared statement** or a parameterised query.
| Protection | Why |
|---|---|
| placeholders, always | the real cure |
| an account with few rights | a break-in can do less |
| checking input | fewer mistakes, but **not** enough by itself |
~ “I never build SQL by joining strings with user input. I use parameters, so input is always treated as data.”
## The N+1 problem
A page shows 100 orders with the customer's name. The program first asks for the orders, and then asks for each customer, one by one. That is 1 + 100 = 101 trips to the database. Each takes only 2 milliseconds, but together that is a fifth of a second for something one join does in one trip.
It is like going to the shop for each egg separately. Tools that hide SQL from you, called ORMs, often do this without telling you.
@fig nplus
You find it by counting queries, not by looking for slow ones: each of them is fast. You fix it with a join, or with one second query that uses `IN (…)`.
## Connections are expensive
Opening a connection means greeting, checking the password and reserving memory. So programs keep some connections open and lend them out. This is a **connection pool**, like the trolleys at a supermarket. If all are in use, you wait.
Bigger isn't always better. A database with 8 processor cores can't do 500 things at once. A small pool with a short queue is often faster than a large pool in which everybody is slow.
## Turning pages
| | `LIMIT 20 OFFSET 100000` | `WHERE id > 100020 ORDER BY id LIMIT 20` |
|---|---|---|
| Work | reads 100,020 rows, throws away 100,000 | jumps there with the index |
| A new row appears meanwhile | you may see a row twice or miss one | stable |
| Jump to page 57 | easy | not possible, only next and previous |
The second way is called **keyset** or cursor pagination. Endless lists in apps work like this.
## Views, procedures and triggers
| Thing | What it is | Use it for | Careful |
|---|---|---|---|
| View | a saved query that looks like a table | hiding a complicated join; showing only some columns | it runs the query every time |
| Materialised view | a view whose result is stored | heavy reports | it is old until you refresh it |
| Stored procedure | a program inside the database | many steps close to the data | harder to test and to keep versions of |
| Trigger | code that runs by itself on insert, update or delete | keeping a history of changes | invisible: people forget it is there |
```sql A view is a query with a name
CREATE VIEW paid_orders AS
SELECT o.id, c.name, o.total
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'paid';

SELECT name, SUM(total) AS money FROM paid_orders GROUP BY name ORDER BY money DESC;
```
## When one machine isn't enough
Go step by step. Each step is harder to undo than the one before.
1. **Better queries and indexes.** Nearly always the cheapest win.
2. **A bigger machine.** Simple, up to a limit. This is vertical scaling.
3. **A cache** such as Redis, for answers that many people need.
4. **Read replicas.** Copies that only answer reading queries. They are a moment behind, so somebody may save something and not see it at once. This is called replication lag.
5. **Partitioning.** One big table is cut into pieces inside the same database, for example one for each month.
6. **Sharding.** The rows are spread over several machines, for example by customer. Now a join or a transaction across machines becomes hard, so choose the dividing column very carefully.
```quiz A page got slow. The log shows 201 queries of 1 ms each for one page view. What is the first thing to fix?
* The number of queries, with a join or one `IN` query | This is the N+1 problem: each query is fast, but there are too many trips.
- Add an index | Each query already takes 1 ms, so an index has little left to win.
- Buy a bigger database server | The time is lost on the way there and back, not inside the database.
```
?* What is SQL injection, and how do you prevent it?
User input is glued into a query and becomes part of the command, so an attacker can read or change data. Prevent it with parameterised queries, and give the database account only the rights it needs.
?* What is a view? How is it different from a table?
A saved query that you can use like a table. It stores no rows of its own, so it always shows current data. A materialised view does store its result and has to be refreshed.
?* What is the N+1 query problem?
One query for a list, then one more for every item in it. Fix it with a join or by loading all related rows in one query. ORMs cause it when they load related data lazily.
? What is a stored procedure? How is it different from a function?
Both are code stored in the database. A function returns a value and can be used inside a query. A procedure is called by itself, can do many steps, and in many databases can control transactions.
? What is a trigger?
Code that runs by itself when rows are inserted, updated or deleted. It is good for audit logs. It is easy to forget, and slows down every write.
? What is a connection pool, and why use one?
A set of open connections that requests borrow and give back. Opening a new connection for every request is slow, and too many connections overload the database.
? OFFSET or keyset pagination?
`OFFSET` is simple and can jump to any page, but gets slower the further you go. Keyset uses the last value seen, `WHERE id > ?`, and stays fast, but only goes to the next or previous page.
? What is the difference between OLTP and OLAP?
OLTP is daily work: many small, quick reads and writes, such as orders. OLAP is analysis: few, very large queries over history. They like different designs, so companies often copy the data into a separate warehouse.
? What is the difference between partitioning and sharding?
Partitioning splits a table into pieces inside one database. Sharding spreads the rows over several database servers. Sharding scales writes, but joins and transactions across shards are hard.
?+ A user saves their profile and the old one is still shown. What happened?
The write went to the main database, and the next read came from a replica that was slightly behind. Read your own changes from the main database for a short time, or wait until the replica has caught up.
?+ How do you choose a shard key?
Choose something that is in almost every query, spreads data and traffic evenly, and never changes. The customer id is often good. The date is bad, because all new rows would go to one server.
