= A cook doesn't walk to the cellar for every single onion. They bring the whole net. And what is needed all the time lies next to the stove. That is all there is to a fast app: fewer trips, less luggage, and the frequent things close by.

## First measure, then change

Most slow Spring apps are slow because of the database. And there it is nearly always one of these:

| Problem | Sign | Cure |
|---|---|---|
| N+1 | many short equal queries | `join fetch`, projection, see [loading](loading.html) |
| missing index | one slow query, and slower with each month | an index on the columns in `where` and `join` |
| too much data | huge lists, a lot of memory | pages, projections |
| pool is empty | everything waits, although the database is bored | shorter transactions |
| the same question again and again | equal queries, equal answers | a cache |

Turn on the SQL log, look at one request, and count. That takes five minutes and finds more than a day of guessing.

## Inserts in packs

1,000 `insert`s are 1,000 trips. With JDBC batches 50 of them travel together.

```show Batches
spring:
  jpa:
    properties:
      hibernate:
        jdbc.batch_size: 50        # 50 statements per trip
        order_inserts: true        # equal ones next to each other
```

@demo batch

Works only if the ids come from a **sequence**. With `IDENTITY` Hibernate must send each insert at once, to learn the id. And for sequences it gets 50 ids in advance, so it doesn't have to ask each time:

```run Three inserts, two questions for ids
@Entity class Line {
  @Id @GeneratedValue Long id;
}
void demo(EntityManager em, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    for (int i = 1; i <= 3; i++) em.persist(new Line());
    System.out.println("now the inserts:");
  });
}
```

At the first persist Hibernate gets a number, at the second it fills its supply up to 50. After that it is quiet for a long time.

## The connection pool

Opening a connection to the database is expensive. So an app keeps some of them open and lends them out. This is the **pool**, in Boot it is **HikariCP**. By default it has **10** connections.

@demo pool

Ten? With 200 threads? Yes. If a query takes 5 milliseconds, one connection can do 200 per second, ten can do 2,000. A bigger pool often makes it slower, because the database has only a few cores.

The pool runs dry when connections are held too long: slow queries, or somebody calls a web service in the middle of a transaction. Then you read `Connection is not available, request timed out after 30000ms`. The answer isn't "make it bigger", but "who holds it for so long?".

## Cache: remember the answer

```run The second time is free
@Configuration @EnableCaching class CacheConfig {}

@Service class Rates {
  @Cacheable("rates")
  int rate(String currency) {
    System.out.println("  asking the bank for " + currency);
    return 88;
  }
  @CacheEvict(value = "rates", key = "#currency")
  void changed(String currency) { System.out.println("  throwing away " + currency); }
}
void demo(Rates rates) {
  System.out.println(rates.rate("USD"));
  System.out.println(rates.rate("USD"));
  rates.changed("USD");
  System.out.println(rates.rate("USD"));
}
```

At the second call the method didn't run at all. The [proxy](aop.html) had the answer already.

- `@Cacheable`: if it is there, take it. Otherwise run the method and remember.
- `@CacheEvict`: throw it away.
- `@CachePut`: always run, and store the result.

There are two hard questions about caches. **When** is an entry too old? And **who** throws it away when the data changes? Always give entries a maximum age, so that a mistake heals by itself.

The simple cache in memory exists once per running app. With three instances you have three, and they can say different things. A shared one is Redis, see the [Redis guide](../redis-field-guide/).

! Don't put entities into a cache. They are detached, drag lazy relations along, and are shared by many threads. Cache DTOs.

## Hibernate's second-level cache

The desk (first level) belongs to one transaction. The **second-level cache** belongs to the whole app: `findById` looks there first. It fits data such as countries and categories, which is read often and hardly changes. You need `@Cache` on the entity and a cache provider. Many teams leave it out and cache on the service level, because there you see what happens.

## Doing things at the same time

If an answer needs three things from three slow systems, don't wait one after the other:

```run Three at once
@Configuration @EnableAsync class AsyncConfig {}

@Service class Slow {
  @Async CompletableFuture<Integer> price() { return CompletableFuture.completedFuture(10); }
  @Async CompletableFuture<Integer> tax()   { return CompletableFuture.completedFuture(2); }
}
void demo(Slow slow) throws Exception {
  CompletableFuture<Integer> price = slow.price();       // both are running now
  CompletableFuture<Integer> tax = slow.tax();
  System.out.println(price.get() + tax.get());
}
```

```quiz A page is slow. The log shows one query with 3 seconds: `select … from orders where customer_id = ?` on 40 million rows. What do you do first?
* An index on `customer_id` | Right. Without it the database reads the whole table each time. With it, a few pages.
- A cache | It hides the problem. The first call for each customer stays slow.
- A bigger connection pool | Then more slow queries run at once, and it gets worse.
```

```task s1 | `load` is expensive and is called all the time with the same id. Let the result be remembered, and thrown away when `rename` is called for this id.
hint: @Cacheable("names") and @CacheEvict(value = "names", key = "#id"). And @EnableCaching on a configuration class.
start:
@Service class Names {
  private final Map<Integer, String> rows = new HashMap<>(Map.of(1, "Asha"));

  String load(int id) {
    System.out.println("loading " + id);
    return rows.get(id);
  }
  void rename(int id, String name) { rows.put(id, name); }
}
sol:
@Configuration @EnableCaching class CacheConfig {}
@Service class Names {
  private final Map<Integer, String> rows = new HashMap<>(Map.of(1, "Asha"));

  @Cacheable("names")
  String load(int id) {
    System.out.println("loading " + id);
    return rows.get(id);
  }
  @CacheEvict(value = "names", key = "#id")
  void rename(int id, String name) { rows.put(id, name); }
}
check:
void check(Names n) {
  n.load(1); System.out.println(n.load(1));
  n.rename(1, "Ben");
  System.out.println(n.load(1));
}
```

```task s2 | `report` loads all books with all columns, only to add up the prices. Let the database do it: **one** query that returns one number.
hint: @Query("select sum(b.price) from Book b") long total();
start:
=== with books
interface Shop extends JpaRepository<Book, Long> {}
@Service class Report {
  private final Shop shop;
  Report(Shop shop) { this.shop = shop; }
  long report() {
    long sum = 0;
    for (Book b : shop.findAll()) sum += b.price;
    return sum;
  }
}
sol:
=== with books
interface Shop extends JpaRepository<Book, Long> {
  @Query("select sum(b.price) from Book b") long total();
}
@Service class Report {
  private final Shop shop;
  Report(Shop shop) { this.shop = shop; }
  long report() { return shop.total(); }
}
check:
void check(Report r) { System.out.println(r.report()); }
```

?* An endpoint is slow. How do you go about it?
Measure first: traces or logs show where the time goes. Count the SQL statements, look at the slowest with `explain`. Usual findings are N+1, a missing index, too many rows, or waiting for a connection. Change one thing, and measure again.

?* How does caching with `@Cacheable` work?
A proxy makes a key out of the arguments and looks into the cache. On a hit the method isn't called. Otherwise the result is stored. Calls from the same class bypass the proxy, and so the cache.

?* What is the difference between first-level and second-level cache?
The first level is the persistence context, one per transaction, always there. The second level is shared by all sessions, optional, and needs a provider. In addition there is the query cache, which only remembers ids and rarely pays off.

? How big should a connection pool be?
Smaller than most think. A known starting point from PostgreSQL is cores times two plus the number of disks. Then measure. And count all instances together: 20 apps with 10 each are 200 connections.

? What happens when the pool is exhausted?
Threads wait, by default up to 30 seconds, then there is an exception. Reasons are long transactions, calls to other systems inside of them, open session in view, or connections that were never given back. Hikari's leak detection helps to find them.

? Why do batch inserts not work with IDENTITY?
The id is made by the insert itself. Hibernate needs it at once for the persistence context, so it can't collect inserts.

?+ Many requests miss the same expired cache entry at once. What happens?
All of them go to the database together, a cache stampede. `@Cacheable(sync = true)` lets one thread per app load, and the others wait. Also useful: spread out the expiry times, or refresh before they end.

?+ How do you make a Spring Boot app start faster?
Leave out starters you don't need, the AOT cache of the JVM (Java 24 and newer), Spring AOT, or a native image with GraalVM. Native starts in a fraction of a second, but building takes long, and reflection must be announced. Mostly worth it for functions that start often.
