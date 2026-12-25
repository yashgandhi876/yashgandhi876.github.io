= You transfer 30 rupees to a friend. The bank takes them away from you. Then the power fails. If nobody has planned for this, the money is gone. A **transaction** ties the steps together: either all of them happen, or none.

## All or nothing

```run The power fails in the middle
=== with bank
@Service class Bank {
  private final Accounts accounts;
  Bank(Accounts accounts) { this.accounts = accounts; }

  @Transactional
  void transfer(String from, String to, int amount) {
    Account a = accounts.findByOwner(from);
    a.money -= amount;
    accounts.flush();                                    // the SQL is really sent
    Account b = accounts.findByOwner(to);
    if (b == null) throw new IllegalArgumentException("nobody is called " + to);
    b.money += amount;
  }
}
void demo(Bank bank, Accounts accounts) {
  try { bank.transfer("Asha", "Zed", 30); }
  catch (IllegalArgumentException e) { System.out.println("failed: " + e.getMessage()); }
  System.out.println("Asha has " + accounts.findByOwner("Asha").money);
}
```

The `update` was sent already. Still Asha has 100. The exception caused a **rollback**, and the database took everything back. Remove `@Transactional`, run again, and 30 are gone.

A [proxy](aop.html) does the work: open the transaction, call your method, then commit, or roll back in case of an exception.

@demo tx

The four promises of a database are called **ACID**: **A**tomic (all or nothing), **C**onsistent (rules hold), **I**solated (others don't see half-done work), **D**urable (what is committed stays).

## The trap with checked exceptions

```run Which exception rolls back?
=== with bank
class TooPoor extends Exception {}                       // checked: extends Exception

@Service class Bank {
  private final Accounts accounts;
  Bank(Accounts accounts) { this.accounts = accounts; }

  @Transactional
  void pay() throws TooPoor {
    accounts.findByOwner("Ben").money = 0;
    throw new TooPoor();
  }
  @Transactional(rollbackFor = Exception.class)
  void paySafe() throws TooPoor {
    accounts.findByOwner("Asha").money = 0;
    throw new TooPoor();
  }
}
void demo(Bank bank, Accounts accounts) {
  try { bank.pay(); } catch (TooPoor e) { System.out.println("Ben: too poor"); }
  try { bank.paySafe(); } catch (TooPoor e) { System.out.println("Asha: too poor"); }
  System.out.println(accounts.findByOwner("Ben").money + " " + accounts.findByOwner("Asha").money);
}
```

Ben's money is gone, although there was an exception. The rule from old times:

| Exception | What happens |
|---|---|
| `RuntimeException`, `Error` | rollback |
| checked `Exception` | **commit!** |

> Use unchecked exceptions for business errors. Then the trap doesn't exist. Otherwise write `rollbackFor`.

## Transactions inside transactions: propagation

A method with `@Transactional` calls another one, in a different bean. A new transaction or the same one?

@demo propagation

| Value | If one is running | If none is running |
|---|---|---|
| `REQUIRED` (normal) | join it | start one |
| `REQUIRES_NEW` | pause it, start **another** one | start one |
| `SUPPORTS` | join it | go on without |
| `MANDATORY` | join it | exception |
| `NOT_SUPPORTED` | pause it, go on without | go on without |
| `NEVER` | exception | go on without |

You need the first two. A typical case for `REQUIRES_NEW`: an audit entry that must stay, even if the main job fails.

```run The entry survives
=== with bank
@Entity class Entry {
  @Id @GeneratedValue Long id; String text;
  Entry() {} Entry(String text) { this.text = text; }
}
interface Entries extends JpaRepository<Entry, Long> {}

@Service class Audit {
  private final Entries entries;
  Audit(Entries entries) { this.entries = entries; }
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  void write(String text) { entries.save(new Entry(text)); }
}
@Service class Bank {
  private final Accounts accounts; private final Audit audit;
  Bank(Accounts accounts, Audit audit) { this.accounts = accounts; this.audit = audit; }
  @Transactional
  void rob() {
    accounts.findByOwner("Asha").money = 0;
    audit.write("somebody tried it");
    throw new IllegalStateException("alarm");
  }
}
void demo(Bank bank, Accounts accounts, Entries entries) {
  try { bank.rob(); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
  System.out.println("money " + accounts.findByOwner("Asha").money + ", entries " + entries.count());
}
```

! `REQUIRES_NEW` needs a **second** database connection while the first one waits. If ten threads do that with a pool of ten, all wait for each other.

## "Rolled back, although I caught it"

```run Caught, and still broken
=== with bank
@Service class Bonus {
  @Transactional void give() { throw new IllegalStateException("no bonus today"); }
}
@Service class Salary {
  private final Bonus bonus; private final Accounts accounts;
  Salary(Bonus bonus, Accounts accounts) { this.bonus = bonus; this.accounts = accounts; }
  @Transactional
  void pay() {
    accounts.findByOwner("Ben").money += 100;
    try { bonus.give(); } catch (IllegalStateException e) { System.out.println("never mind"); }
  }
}
void demo(Salary salary) { salary.pay(); }
```

`give` takes part in the **same** transaction. Its proxy saw the exception first and marked the transaction: "only rollback possible". Afterwards `pay` wants to commit. It can't, and you get the `UnexpectedRollbackException`. Cure: `REQUIRES_NEW` for `give`, or no `@Transactional` there, or don't throw.

## Rules of thumb

1. `@Transactional` belongs on **service methods**: one method, one business action.
2. For reading: `@Transactional(readOnly = true)`.
3. **Keep it short.** No calls to other systems inside. If a payment provider takes 5 seconds, your connection is blocked for 5 seconds, and a rollback can't take a payment back.
4. Mails and messages only **after** the commit. See [events](events.html).

```quiz A `@Transactional` method saves an order and then calls `mailer.send()`. Afterwards the commit fails. What does the customer have?
* A mail for an order that doesn't exist | Right. A mail can't be rolled back. Send it after the commit.
- No mail, because of the rollback | A rollback only works for the database.
- An order without a mail | The other way round: the order is gone, the mail is out.
```

```task x1 | If the second account is missing, the money is lost. Make `move` all or nothing. The exception should still come out.
hint: One annotation. The exception is a RuntimeException.
start:
=== with bank
@Service class Bank {
  private final Accounts accounts;
  Bank(Accounts accounts) { this.accounts = accounts; }

  void move(String from, String to, int amount) {
    Account a = accounts.findByOwner(from);
    a.money -= amount;
    accounts.save(a);
    Account b = accounts.findByOwner(to);
    b.money += amount;
    accounts.save(b);
  }
}
sol:
=== with bank
@Service class Bank {
  private final Accounts accounts;
  Bank(Accounts accounts) { this.accounts = accounts; }

  @Transactional
  void move(String from, String to, int amount) {
    Account a = accounts.findByOwner(from);
    a.money -= amount;
    accounts.save(a);
    Account b = accounts.findByOwner(to);
    b.money += amount;
    accounts.save(b);
  }
}
check:
void check(Bank bank, Accounts a) {
  try { bank.move("Asha", "Nobody", 10); } catch (RuntimeException e) { System.out.println("failed"); }
  System.out.println(a.findByOwner("Asha").money);
  bank.move("Asha", "Ben", 10);
  System.out.println(a.findByOwner("Asha").money + " " + a.findByOwner("Ben").money);
}
```

```task x2 | The bonus may fail, but the salary must arrive. Repair it with the right propagation at `give`.
hint: @Transactional(propagation = Propagation.REQUIRES_NEW)
start:
=== with bank
@Service class Bonus {
  @Transactional
  void give() { throw new IllegalStateException("no bonus"); }
}
@Service class Salary {
  private final Bonus bonus;
  private final Accounts accounts;
  Salary(Bonus bonus, Accounts accounts) { this.bonus = bonus; this.accounts = accounts; }
  @Transactional
  void pay() {
    accounts.findByOwner("Ben").money += 100;
    try { bonus.give(); } catch (IllegalStateException e) { System.out.println("without bonus"); }
  }
}
sol:
=== with bank
@Service class Bonus {
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  void give() { throw new IllegalStateException("no bonus"); }
}
@Service class Salary {
  private final Bonus bonus;
  private final Accounts accounts;
  Salary(Bonus bonus, Accounts accounts) { this.bonus = bonus; this.accounts = accounts; }
  @Transactional
  void pay() {
    accounts.findByOwner("Ben").money += 100;
    try { bonus.give(); } catch (IllegalStateException e) { System.out.println("without bonus"); }
  }
}
check:
void check(Salary s, Accounts a) { s.pay(); System.out.println(a.findByOwner("Ben").money); }
```

~ "`@Transactional` works with a proxy. It commits at the end and rolls back on unchecked exceptions. The four usual mistakes: a call in the same class, a checked exception, a swallowed exception, and slow calls to other systems inside."

?* How does `@Transactional` work?
A proxy in front of the bean opens a transaction via the transaction manager and binds the connection to the thread. Then it calls the method. If it returns normally, it commits. On a RuntimeException or Error it rolls back.

?* When does `@Transactional` not work?
When the method is called from inside the same class, when it is private or final, when the object isn't a Spring bean, when the exception is caught inside, or when it is a checked exception and `rollbackFor` is missing. And in another thread the transaction isn't there.

?* Explain `REQUIRED` and `REQUIRES_NEW`.
REQUIRED joins a running transaction or starts one. Everything succeeds or fails together. REQUIRES_NEW pauses the running one and uses its own, with its own connection. It is committed independently, for example for audit entries.

?* For which exceptions is there a rollback?
By default for RuntimeException and Error. Not for checked exceptions. It can be changed with `rollbackFor` and `noRollbackFor`.

? What is ACID?
Atomic: all or nothing. Consistent: the rules of the database hold before and after. Isolated: running transactions don't disturb each other. Durable: committed data survives a crash.

? What does `readOnly = true` do?
Hibernate doesn't flush and keeps no snapshots, which saves memory and time. The driver can get the hint, and a routing data source can send the query to a replica. It isn't a strict protection against writing in every database.

? What is an `UnexpectedRollbackException`?
An inner method in the same transaction threw an exception, and marked the transaction as rollback-only. The outer one caught it and wanted to commit. The commit fails with this exception.

?+ How do you save to the database and send a message to Kafka, so that both or none happen?
There is no shared transaction for it. The usual way is the **outbox**: write the message as a row into a table, in the same transaction. A separate job sends the rows and may send twice, so the receiver must be able to live with duplicates.

?+ How do you do a transaction across several services?
With a **saga**: each service has its own local transaction. If a later step fails, the earlier ones are undone by opposite actions, for example refund. For a while the state is in between, and the business must know that.

?+ What is `NESTED`?
A save point in the same transaction. Only the inner part can be rolled back. It works with plain JDBC. The JPA transaction manager refuses it by default.
