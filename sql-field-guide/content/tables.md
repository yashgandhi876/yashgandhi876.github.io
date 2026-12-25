= A database is a set of tables that many people and programs can use at the same time. You say **what** you want in SQL, and the database works out **how** to find it.
## Why not just a spreadsheet?
A tea shop can start with a spreadsheet of orders. It works with one person and a hundred rows. Then two people edit the same cell, somebody types “pune” instead of “Pune”, the file has a million rows, and the power goes out in the middle of saving.
A database solves exactly those problems:
| Problem | What the database does |
|---|---|
| Two people change the same thing | It makes them take turns, so no change is lost |
| Wrong or missing values | It refuses rows that break your rules |
| Millions of rows | It finds one row without reading them all |
| A crash halfway | It undoes the half-finished work |
You will meet each of these ideas in its own chapter.
## Tables, rows and columns
@fig table
A **table** holds one kind of thing, such as customers. Each **row** is one customer. Each **column** is one fact about every customer, and has a **type**: a number, a text, a date. The **primary key** is the column that tells rows apart, here `id`. Names can repeat, ids can't.
A database like this is called **relational**, because rows in one table can point to rows in another. An order doesn't repeat Rhea's name and city. It only says `customer_id = 1`.
@fig shop
This small shop is used in the whole guide, together with a small office (`employees` and `departments`) for the classic interview questions. You can open all the tables at any time with the button at the top of each chapter.
## Your first query
```sql Everything in one table
SELECT * FROM customers;
```
`SELECT` says which columns you want, and `FROM` says which table. The star means “all columns”. Press **Edit**, change something, and press **Run**. You can't break anything, because every run starts with fresh tables.
```sql Only two columns
SELECT name, city FROM customers;
```
> In real code, name the columns instead of using `*`. You move less data, and nothing breaks when somebody adds a column.
```task first | Show the `name` and `price` of every product.
hint: Two column names after SELECT, separated by a comma. The table is called products.
after: You just read two columns from five rows.
sol:
SELECT name, price FROM products;
```
## You say what, not how
In most languages you write the steps: loop over the list, check each item, collect the matches. SQL is different. You describe the result, and a part of the database called the **query planner** chooses the steps. The same query may read the whole table today and use a shortcut tomorrow, when the table has grown. The answer stays the same.
That is why SQL has lasted since the 1970s: the questions stay the same while the engine underneath keeps improving.
## The five families of commands
| Family | Commands | What it is for |
|---|---|---|
| Asking (DQL) | `SELECT` | read rows |
| Changing rows (DML) | `INSERT`, `UPDATE`, `DELETE` | change the data |
| Changing structure (DDL) | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` | change the tables themselves |
| Permissions (DCL) | `GRANT`, `REVOKE` | say who may do what |
| Transactions (TCL) | `COMMIT`, `ROLLBACK` | keep or undo a group of changes |
## MySQL, PostgreSQL, SQLite and the others
SQL is the language. MySQL, PostgreSQL, SQLite, Oracle and SQL Server are programs that speak it, each with a small accent. About nine tenths of what you learn here is the same everywhere. Where they differ, this guide says so.
The database in this page is SQLite, which is small enough to run in your browser. The queries here were also run on MySQL 8 and PostgreSQL 16, and gave the same results, unless a box says otherwise.
```quiz What does a primary key promise?
* Every row has a value there, and no two rows have the same one | That is why other tables can safely point to it.
- The rows are stored in alphabetical order | Order is never promised unless you write ORDER BY.
- The column is a number | It is often a number, but a code or a text can be a primary key too.
```
?* What is SQL, and what is a relational database?
A relational database keeps data in tables, and rows in one table can point to rows in another through keys. SQL is the language for asking questions of it and changing it. You describe the result you want, and the database decides how to get it.
?* What is the difference between SQL and MySQL?
SQL is the language. MySQL is one program that understands it. PostgreSQL, Oracle, SQL Server and SQLite are others.
? What are DDL, DML, DCL and TCL?
DDL changes structure: `CREATE`, `ALTER`, `DROP`. DML changes rows: `INSERT`, `UPDATE`, `DELETE`. DCL is about permissions: `GRANT`, `REVOKE`. TCL controls transactions: `COMMIT`, `ROLLBACK`. Many people call `SELECT` DQL.
? Why is SELECT * a bad habit in production code?
It reads and sends columns nobody needs, it can stop the database from answering out of an index alone, and the program may break when columns are added or reordered. It is fine for looking around by hand.
? What does it mean that SQL is declarative?
You say what result you want, not the steps to get it. The query planner picks the steps, using the size of the tables and the indexes it has.
? SQL or NoSQL: how do you choose?
Choose SQL when the data has clear relationships and must stay correct, such as orders and money. Choose a document, key-value or wide-column store when the shape varies a lot, or when you need one simple kind of access at very large scale. Many systems use both.
?+ When would you not use a relational database?
For a cache, a search index, or huge streams of simple events, a specialised store is often a better fit. For most business data, a relational database is a safe first choice.
