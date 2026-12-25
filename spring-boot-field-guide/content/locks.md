= There is one last seat in the cinema. Two people look at the screen at the same second. Both see "free". Both press "buy". Who sits there in the evening? If a program isn't prepared for this, both. It never happens in tests. It happens on a busy Saturday.

## The lost update

@demo seats

Two people open the same book in the shop's back office. Both see the price 12. The first makes 15 out of it and saves. The second corrects only the title and saves, with the old price. The 15 is overwritten, and nobody gets a message. That is a **lost update**.

```run The second one wins silently
=== with books
void demo(Books books) {
  Book first = books.findById(1L).get();
  Book second = books.findById(1L).get();     // both have the same state

  first.price = 15;
  books.save(first);

  second.title = "Green tea";
  books.save(second);                         // writes ALL columns, also the old price

  Book now = books.findById(1L).get();
  System.out.println(now.title + " " + now.price);
}
```

## Optimistic locking: @Version

The idea: usually nothing happens. So we don't lock anything. We only **notice** if it happened. Each row gets a number that goes up with every change.

```run The version notices it
@Entity class Seat {
  @Id Long id;
  String guest;
  @Version int version;
}
interface Seats extends JpaRepository<Seat, Long> {}

void demo(Seats seats) {
  Seat asha = seats.findById(1L).get();
  Seat ben = seats.findById(1L).get();        // both see version 0

  asha.guest = "Asha";
  seats.save(asha);
  System.out.println("Asha has the seat");

  ben.guest = "Ben";
  seats.save(ben);
}
=== import.sql
insert into seat (id, guest, version) values (1, null, 0);
```

Look at the `update`: `where id=? and version=?`. If somebody was faster, the version doesn't fit any more, and **zero** rows are changed. Hibernate notices and throws the `ObjectOptimisticLockingFailureException`.

What then? Either try again with fresh data, or tell the person: "Somebody has just changed this. Please look again." In an API that is the status code **409 Conflict**.

> Give every entity that people edit a `@Version`. It costs one column and saves you from silent data loss.

In the web the version must make the whole trip: send it to the browser, and get it back with the change. Otherwise you compare only within your own short transaction.

## Pessimistic locking: lock first

The idea: something will surely happen. So lock the row while reading. All others wait.

```run Reading with a lock
=== with bank
interface LockingAccounts extends JpaRepository<Account, Long> {
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select a from Account a where a.owner = :owner")
  Account lock(String owner);
}
@Service class Cash {
  private final LockingAccounts accounts;
  Cash(LockingAccounts accounts) { this.accounts = accounts; }
  @Transactional
  void take(String owner, int amount) {
    Account a = accounts.lock(owner);         // others wait here until our commit
    if (a.money < amount) throw new IllegalStateException("only " + a.money + " left");
    a.money -= amount;
  }
}
void demo(Cash cash) {
  cash.take("Ben", 30);
  cash.take("Ben", 30);
}
```

`for update` at the end of the select is the lock. It holds until the end of the transaction.

| | Optimistic | Pessimistic |
|---|---|---|
| Lock | none, only a check | a real one in the database |
| Good if | conflicts are rare | conflicts are the rule |
| Price | the loser must repeat | the others wait, danger of deadlock |
| Example | editing texts, profiles | last seats, stock, account |

A **deadlock**: A holds row 1 and wants row 2. B holds row 2 and wants row 1. Both wait forever. The database kills one of them. You prevent it by always locking in the same order, for example by id.

## Often the simplest: let the database calculate

```run One statement, no gap
=== with bank
interface SafeAccounts extends JpaRepository<Account, Long> {
  @Modifying @Transactional
  @Query("update Account a set a.money = a.money - :amount where a.owner = :owner and a.money >= :amount")
  int take(String owner, int amount);
}
void demo(SafeAccounts accounts) {
  System.out.println(accounts.take("Ben", 30) == 1 ? "paid" : "not enough");
  System.out.println(accounts.take("Ben", 30) == 1 ? "paid" : "not enough");
}
```

Checking and changing are one step here. Between them nobody can get in. The number of changed rows is the answer.

And for "each mail address only once" nothing beats a **unique constraint** in the database.

## Isolation levels

How much does one transaction see of the others?

| Level | What can still happen |
|---|---|
| `READ_UNCOMMITTED` | **dirty read**: you see things that are rolled back later |
| `READ_COMMITTED` | **non-repeatable read**: the same row looks different the second time |
| `REPEATABLE_READ` | **phantom**: new rows appear in the same search |
| `SERIALIZABLE` | nothing, as if one after the other. Slower, and some must repeat |

@demo isolation

PostgreSQL and Oracle start with `READ_COMMITTED`, MySQL with `REPEATABLE_READ`. In Spring: `@Transactional(isolation = Isolation.SERIALIZABLE)`. Most people stay with the default and use `@Version` or a lock where it matters.

! `synchronized` in Java doesn't help here. It works only within **one** running app. In production you have several.

```quiz 5,000 people want 100 tickets at the same second. Which way fits worst?
* `@Version` with trying again | Right, it fits worst. Almost all of them collide, repeat, and collide again.
- One `update … where stock > 0` | That fits very well. Short and without a gap.
- `select … for update` | It works. They wait in line, but nobody gets too much.
```

```task lo1 | Two people edit the same note, and the second overwrites the first in silence. Make the second one fail.
hint: One field with @Version.
start:
@Entity class Note {
  @Id @GeneratedValue Long id;
  String text;
}
interface Notes extends JpaRepository<Note, Long> {}
sol:
@Entity class Note {
  @Id @GeneratedValue Long id;
  String text;
  @Version int version;
}
interface Notes extends JpaRepository<Note, Long> {}
check:
void check(Notes notes) {
  Note n = new Note(); n.text = "a"; notes.save(n);
  Note one = notes.findById(1L).get(), two = notes.findById(1L).get();
  one.text = "one"; notes.save(one);
  two.text = "two";
  try { notes.save(two); System.out.println("overwritten"); }
  catch (ObjectOptimisticLockingFailureException e) { System.out.println("conflict"); }
}
```

```task lo2 | `sell` reads, checks and writes. In between, somebody else can come. Make it **one** update statement in the repository. `sell` returns `true` if a ticket was sold. The stock must never go below zero.
hint: update Ticket t set t.stock = t.stock - 1 where t.id = :id and t.stock > 0, with @Modifying and @Transactional. It returns the number of changed rows.
start:
@Entity class Ticket { @Id Long id; int stock; }
interface Tickets extends JpaRepository<Ticket, Long> {

}
@Service class Sales {
  private final Tickets tickets;
  Sales(Tickets tickets) { this.tickets = tickets; }
  boolean sell(Long id) {
    Ticket t = tickets.findById(id).orElseThrow();
    if (t.stock == 0) return false;
    t.stock--;
    tickets.save(t);
    return true;
  }
}
=== import.sql
insert into ticket (id, stock) values (1, 2);
sol:
@Entity class Ticket { @Id Long id; int stock; }
interface Tickets extends JpaRepository<Ticket, Long> {
  @Modifying @Transactional
  @Query("update Ticket t set t.stock = t.stock - 1 where t.id = :id and t.stock > 0")
  int takeOne(Long id);
}
@Service class Sales {
  private final Tickets tickets;
  Sales(Tickets tickets) { this.tickets = tickets; }
  boolean sell(Long id) { return tickets.takeOne(id) == 1; }
}
=== import.sql
insert into ticket (id, stock) values (1, 2);
check:
void check(Sales s) { System.out.println(s.sell(1L) + " " + s.sell(1L) + " " + s.sell(1L)); }
```

?* What is optimistic locking, and how does it work in JPA?
No row is locked. A field with `@Version` goes up with every update, and the update has `where version = ?`. If no row fits, somebody else was faster, and there is an `OptimisticLockException`. In Spring it arrives as `ObjectOptimisticLockingFailureException`.

?* Optimistic or pessimistic: when which?
Optimistic if conflicts are rare and somebody can try again. Pessimistic if conflicts are likely, or repeating is expensive. For counters and stock, an atomic update is often the best.

?* What isolation levels are there?
READ_UNCOMMITTED, READ_COMMITTED, REPEATABLE_READ, SERIALIZABLE. From one to the next, dirty reads, non-repeatable reads and phantoms disappear. The price is less at the same time.

? How do you prevent a double booking?
At least with a unique constraint, for example on (show, seat). It holds, no matter what the code does. In addition, a version or a lock for a friendly message.

? What is a deadlock, and what do you do about it?
Two transactions each wait for a lock of the other. The database ends one with an error. Always lock in the same order, keep transactions short, and repeat the failed one.

? What do you do after an `OptimisticLockException`?
The transaction is lost. Either repeat the **whole** service method with fresh data, for example with `@Retryable` outside of the transaction, or report 409 to the user.

?+ Why isn't `synchronized` enough?
It works in one JVM only. With two instances of the app each has its own lock. Besides, the lock is often released before the transaction commits, because the proxy commits after the method has returned.

?+ How do several workers take jobs from one table without getting the same one?
With `select … for update skip locked limit 1`. Locked rows are skipped, so each worker gets another job. In JPA: PESSIMISTIC_WRITE with the lock timeout -2.
