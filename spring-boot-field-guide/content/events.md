= At school a bell rings. It doesn't know who is listening. Children run out, teachers drink tea, the cook puts the soup on the table. Nobody had to give the bell a list. An **event** in Spring is such a bell.

## The chain reaction

A new customer signs up. A mail should go out, points should be added, the statistics should count. Without events `SignUp` knows all of them:

```show Everything hangs on everything
class SignUp {
  SignUp(Mailer mailer, Points points, Stats stats, Crm crm, …) { … }
}
```

With events it only says what happened:

```run One bell, two listeners
record CustomerJoined(String name) {}

@Service class SignUp {
  private final ApplicationEventPublisher events;
  SignUp(ApplicationEventPublisher events) { this.events = events; }
  void join(String name) {
    System.out.println(name + " is saved");
    events.publishEvent(new CustomerJoined(name));
    System.out.println("join is done");
  }
}
@Component class Mailer {
  @EventListener void welcome(CustomerJoined e) { System.out.println("  mail to " + e.name()); }
}
@Component class Points {
  @EventListener void start(CustomerJoined e) { System.out.println("  10 points for " + e.name()); }
}
void demo(SignUp signUp) { signUp.join("Asha"); }
```

If something new is to happen tomorrow, you write a new listener. `SignUp` stays as it is.

Look at the order. "join is done" comes **last**. Events in Spring are normally ordinary method calls: the same thread, one after the other. If a listener throws an exception, `join` gets it.

@demo events

## Only when it is really certain

The mail goes out, and then the transaction is rolled back. Now there is a mail about a customer who doesn't exist. For this there is `@TransactionalEventListener`. It waits for the commit.

```run Before and after the commit
=== with bank
record Paid(String who, int amount) {}

@Service class Cash {
  private final Accounts accounts; private final ApplicationEventPublisher events;
  Cash(Accounts accounts, ApplicationEventPublisher events) { this.accounts = accounts; this.events = events; }
  @Transactional
  void pay(String who, int amount) {
    Account a = accounts.findByOwner(who);
    events.publishEvent(new Paid(who, amount));
    if (a.money < amount) throw new IllegalStateException("not enough");
    a.money -= amount;
  }
}
@Component class Listener {
  @EventListener void now(Paid p) { System.out.println("at once:      " + p); }
  @TransactionalEventListener void later(Paid p) { System.out.println("after commit: " + p); }
}
void works(Cash cash) { cash.pay("Asha", 30); }
void fails(Cash cash) { cash.pay("Ben", 999); }
```

At Ben, only the hasty listener spoke. The careful one kept quiet, because there was no commit.

! In a listener after the commit the old transaction is already over. If you want to write to the database there, you need a new one: `REQUIRES_NEW`.

## In the background: @Async

```run The caller doesn't wait
@Configuration @EnableAsync class AsyncConfig {}

@Service class Reports {
  @Async void build(String name) throws InterruptedException {
    Thread.sleep(50);
    System.out.println("report " + name + " is ready");
  }
}
void demo(Reports reports) throws Exception {
  reports.build("sales");
  System.out.println("thank you, you will hear from us");
  Thread.sleep(150);
}
```

What you need to know about `@Async`:

- It is a [proxy](aop.html) again: a call from the same class runs normally, without a second thread.
- An exception in a `void` method reaches nobody. It only goes into the log. With `CompletableFuture` as the return type you get it back.
- Transaction and logged-in user **don't** go along into the other thread.
- When the app stops, waiting jobs are lost. What must not get lost belongs into a queue such as Kafka, or into a table.

## At fixed times: @Scheduled

```show Three ways
@Scheduled(fixedDelay = 60_000)              // one minute after the END of the last run
@Scheduled(fixedRate = 60_000)               // every minute, counted from the start
@Scheduled(cron = "0 30 6 * * MON-FRI")      // Monday to Friday at 6:30
```

The cron line in Spring has **six** fields: second, minute, hour, day, month, weekday.

@demo cron

! If your app runs three times, the job also runs three times. Three bills for each customer. Use a lock in the database (ShedLock), or let the job run outside, for example as a Kubernetes CronJob.

## Trying again

A network has hiccups. A second try often helps.

```run The third time works
@Configuration @EnableResilientMethods class ResilienceConfig {}

@Service class Weather {
  int calls = 0;
  @Retryable(maxRetries = 3, delay = 10)
  String today() {
    calls++;
    System.out.println("call " + calls);
    if (calls < 3) throw new IllegalStateException("no answer");
    return "sunny";
  }
}
void demo(Weather weather) { System.out.println(weather.today()); }
```

Since Spring 7 this is built in. Before, you needed the extra project Spring Retry. Two rules:

1. Only repeat what may happen twice. Repeating a payment needs an idempotency key.
2. Wait longer each time (`multiplier = 2`), and mix in a bit of chance (`jitter`). Otherwise all clients come back at the same moment.

If the other side is down for longer, trying again only makes it worse. Then a **circuit breaker** helps: after many errors it opens and answers "no" at once, and lets one test through now and then. Resilience4j brings it.

```quiz After an order a mail should go out. Which is the safest way?
* Write a row into an outbox table in the same transaction, and a job sends it | Right. Even if the server falls over right after the commit, the row is still there.
- @EventListener | It sends even if the order is rolled back.
- @TransactionalEventListener with @Async | Good in most cases. But if the app dies between commit and mail, the mail is lost.
```

```task v1 | Replace the direct call: `Shop.buy` should publish the event `Bought(item)`, and `Stock` should listen for it. `Shop` must no longer know `Stock`.
hint: ApplicationEventPublisher in the constructor, publishEvent(new Bought(item)), and @EventListener in Stock.
test: not Shop\(Stock | Shop must not get Stock any more.
start:
record Bought(String item) {}
@Component class Stock {
  void takeOut(String item) { System.out.println("one " + item + " less"); }
}
@Service class Shop {
  private final Stock stock;
  Shop(Stock stock) { this.stock = stock; }
  void buy(String item) {
    System.out.println("sold " + item);
    stock.takeOut(item);
  }
}
sol:
record Bought(String item) {}
@Component class Stock {
  @EventListener
  void takeOut(Bought e) { System.out.println("one " + e.item() + " less"); }
}
@Service class Shop {
  private final ApplicationEventPublisher events;
  Shop(ApplicationEventPublisher events) { this.events = events; }
  void buy(String item) {
    System.out.println("sold " + item);
    events.publishEvent(new Bought(item));
  }
}
check:
void check(Shop s) { s.buy("tea"); }
void two(ApplicationEventPublisher p) { p.publishEvent(new Bought("salt")); }
```

```task v2 | The mail goes out although the order fails. Send it only after a successful commit.
hint: @TransactionalEventListener instead of @EventListener
start:
=== with bank
record Ordered(String who) {}
@Service class Orders {
  private final Accounts accounts;
  private final ApplicationEventPublisher events;
  Orders(Accounts accounts, ApplicationEventPublisher events) { this.accounts = accounts; this.events = events; }
  @Transactional
  void order(String who, int price) {
    Account a = accounts.findByOwner(who);
    a.money -= price;
    events.publishEvent(new Ordered(who));
    if (a.money < 0) throw new IllegalStateException("no money");
  }
}
@Component class Mailer {
  @EventListener void send(Ordered o) { System.out.println("mail to " + o.who()); }
}
sol:
=== with bank
record Ordered(String who) {}
@Service class Orders {
  private final Accounts accounts;
  private final ApplicationEventPublisher events;
  Orders(Accounts accounts, ApplicationEventPublisher events) { this.accounts = accounts; this.events = events; }
  @Transactional
  void order(String who, int price) {
    Account a = accounts.findByOwner(who);
    a.money -= price;
    events.publishEvent(new Ordered(who));
    if (a.money < 0) throw new IllegalStateException("no money");
  }
}
@Component class Mailer {
  @TransactionalEventListener void send(Ordered o) { System.out.println("mail to " + o.who()); }
}
check:
void check(Orders o) {
  o.order("Asha", 10);
  try { o.order("Ben", 500); } catch (IllegalStateException e) { System.out.println("failed"); }
}
```

?* How do events work in Spring?
A bean publishes an object with `ApplicationEventPublisher`. All methods with `@EventListener` whose parameter fits are called. By default in the same thread and in the same transaction, one after the other. That loosens the coupling between parts of an app.

?* What does `@TransactionalEventListener` do?
It holds the event back until a certain moment of the transaction, normally after the commit. So mails or messages only go out if the data is really stored. Without a running transaction the listener isn't called at all, unless you set `fallbackExecution`.

?* How does `@Async` work, and what are the traps?
A proxy hands the method to a thread pool. Traps: inner calls, lost exceptions with `void`, no transaction, no security context in the new thread, and lost jobs when stopping. In Boot the pool uses 8 threads with an endless queue, or virtual threads if they are switched on.

? What is the difference between `fixedRate` and `fixedDelay`?
`fixedRate` counts from start to start, `fixedDelay` from the end to the next start. By default there is only one thread for all jobs. One slow job delays all the others.

? How do you stop a scheduled job from running on every instance?
With a lock in the database, for example ShedLock, with Quartz in a cluster, or by moving the job out, for example to a Kubernetes CronJob.

? Spring events or Kafka?
Spring events stay inside one app and in memory. If the app dies, they are gone. Kafka stores messages, connects several services, and can repeat them. For the way in between there is the outbox, or the event registry of Spring Modulith.

?+ When is trying again harmful?
If the action isn't idempotent, if the error is permanent (400, wrong password), or if the other side is overloaded. Then use a limit, growing pauses with jitter, and a circuit breaker.

?+ What is backpressure on `@Async`?
Tasks come in faster than they are done. With an endless queue memory grows until it bursts. Set a limit for the queue and decide what happens when it is full, for example the caller does it itself (`CallerRunsPolicy`). Spring 7 also has `@ConcurrencyLimit`.
