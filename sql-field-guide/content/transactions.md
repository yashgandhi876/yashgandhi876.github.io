= A transaction is a promise: **all of it, or none of it**. If you send ₹500 to a friend, the money can't leave your account without arriving in theirs.
## Why it is needed
Sending money takes two changes: minus 500 here, plus 500 there. If the power goes out between them, ₹500 has disappeared. A transaction ties the two together. `COMMIT` keeps both, and `ROLLBACK`, or a crash, undoes both.
```sql Changed our mind: nothing happened
BEGIN;
UPDATE employees SET salary = 0;
ROLLBACK;

SELECT name, salary FROM employees WHERE id = 1;
```
## ACID, with the money transfer
| Letter | Promise | In the example |
|---|---|---|
| **A**tomicity | all or nothing | both accounts change, or neither |
| **C**onsistency | the rules still hold afterwards | no balance below zero, if you made that a rule |
| **I**solation | people working at the same time don't disturb each other | nobody sees the money missing halfway |
| **D**urability | once it says “done”, it stays done | a power cut one second later changes nothing |
How can it promise that? Before the database changes the table, it writes what it is going to do into a **log** on disk. After a crash it reads the log, finishes what was committed and undoes the rest. This is called a write-ahead log. You keep a cooking recipe next to you in the same way: if the phone rings, you know which step you were at.
## Two people at the same time
Isolation is the hard one. Play both people, step by step. Then choose a stricter level and play the same story again.
@demo sessions
| Problem | What happens |
|---|---|
| Dirty read | you see a change that isn't final, and it is taken back |
| Non-repeatable read | you read the same row twice and get two answers |
| Phantom read | you ask the same question twice, and a new row has appeared |
| Lost update | two people read 10, both write 9, and one sale is forgotten |
## Isolation levels
A stricter level is safer, but transactions wait more, or fail and have to be tried again.
| Level | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| Read uncommitted | possible | possible | possible |
| Read committed | no | possible | possible |
| Repeatable read | no | no | possible |
| Serializable | no | no | no |
This table is what the SQL standard allows. Real databases are often stricter. In PostgreSQL, `READ UNCOMMITTED` behaves like `READ COMMITTED`, and repeatable read shows no phantoms either. MySQL's normal reads at repeatable read also come from one fixed picture of the data.
The default is **read committed** in PostgreSQL, Oracle and SQL Server, and **repeatable read** in MySQL.
## Reading without waiting: MVCC
In early databases, a reader had to wait for a writer. Today most keep **several versions** of a row. While somebody changes a row, you still see the old version, as if you had a photo of the table from the moment you started. This is MVCC, multi-version concurrency control. Readers don't block writers, and writers don't block readers. Two **writers** of the same row still have to wait for each other.
The old versions must be cleaned up later. That is what `VACUUM` does in PostgreSQL. A transaction that stays open for hours stops the cleaning, so keep them short.
## How to prevent a lost update
| Way | How | Good when |
|---|---|---|
| One statement | `UPDATE products SET stock = stock - 1 WHERE id = 1 AND stock > 0` | the new value can be calculated in SQL. Try this first |
| Pessimistic lock | `SELECT … FOR UPDATE` locks the row until you commit | conflicts happen often |
| Optimistic lock | keep a `version` number: `UPDATE … WHERE id = 1 AND version = 7`. If 0 rows changed, somebody was faster, so read again | conflicts are rare, or a person edits a form for minutes |
Pessimistic is locking the meeting room door. Optimistic is walking in and checking whether somebody changed the whiteboard in the meantime.
## Deadlock: both wait forever
@fig deadlock
Transaction 1 has locked Rhea's row and wants Amit's. Transaction 2 has locked Amit's row and wants Rhea's. Neither can go on. The database notices the circle, picks one of them, and rolls it back with an error.
How to avoid it:
- Always lock rows in the **same order**, for example by the lower id first. Then a circle can't form.
- Keep transactions short. Never wait for a person or a web service inside one.
- Be ready to try again. A deadlock isn't a disaster, it is an error you should expect and repeat.
```quiz Two people buy the last ticket at the same moment. Both programs read `stock = 1`, both then write `stock = 0`. What is this called?
* A lost update | The second write covers the first one. Let the database subtract, with `stock = stock - 1 WHERE stock > 0`.
- A dirty read | Nobody saw a change that was taken back.
- A deadlock | Nobody is waiting for the other.
```
?* What is a transaction?
A group of statements that succeed or fail together. `COMMIT` makes the changes final, `ROLLBACK` undoes them all.
?* Explain ACID.
Atomicity: all or nothing. Consistency: the rules hold before and after. Isolation: concurrent transactions don't disturb each other. Durability: committed data survives a crash. Use a money transfer as your example.
?* What are the isolation levels?
Read uncommitted, read committed, repeatable read and serializable. Each one prevents more: first dirty reads, then non-repeatable reads, then phantoms. Stricter levels cost more waiting or more retries. PostgreSQL's default is read committed, MySQL's is repeatable read.
?* What is a deadlock, and how do you prevent it?
Two transactions each hold a lock that the other one needs. The database cancels one of them. Lock in the same order everywhere, keep transactions short, and retry the cancelled one.
? What is the difference between a dirty read, a non-repeatable read and a phantom?
Dirty: you read data that was never committed. Non-repeatable: the same row has a different value the second time. Phantom: the same search returns new rows the second time.
? What is the difference between optimistic and pessimistic locking?
Pessimistic locks the row first, so others wait. Optimistic doesn't lock, but checks a version number when saving and fails if somebody was faster. Choose optimistic when conflicts are rare.
? Two users buy the last item at the same time. How do you handle it?
With one conditional statement: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0`. If no row changed, it is sold out. Do it in the same transaction as creating the order.
? What is MVCC?
The database keeps several versions of a row, so readers see a consistent older version while somebody writes. Readers and writers don't block each other.
?+ Shared lock or exclusive lock?
Many transactions can hold a shared lock on a row, to read it safely. Only one can hold an exclusive lock, to change it, and nobody else can lock the row meanwhile.
?+ Why are long transactions a problem?
They hold locks, so others wait. They also force the database to keep old row versions, so tables grow. Never call another service or wait for a user inside one.
?+ How does the database survive a power cut?
It writes changes to a log on disk before it says “committed”. At the next start it repeats what was committed and undoes what wasn't.
