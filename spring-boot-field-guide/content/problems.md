= A mechanic listens to the engine for a moment and says: "The belt." That isn't magic. They have heard this sound a hundred times. In this chapter you hear the sounds of Spring: the errors that everybody gets, and what they mean.

## How to read a long error

Spring errors are long, because one exception wraps the next one. Don't read from the top. Look for the **last** `Caused by:`. There stands the real reason. Often Boot also writes a short block `APPLICATION FAILED TO START` with `Description` and `Action`. Read that first.

## The usual suspects

| You see | Meaning | Usual reason |
|---|---|---|
| `NoSuchBeanDefinitionException` | nobody of this type is there | annotation missing, or the class lies outside of the scanned package |
| `NoUniqueBeanDefinitionException` | too many of this type | `@Primary` or `@Qualifier` is missing |
| `BeanCurrentlyInCreationException` | A needs B, and B needs A | circular dependency |
| `BindException`, `BindValidationException` | a setting doesn't fit | typo, wrong type, broken rule |
| `Port 8080 was already in use` | another app is there | the old one is still running |
| `LazyInitializationException` | loaded too late | outside of the transaction |
| `TransientPropertyValueException` | refers to something that was never saved | save missing, or cascade |
| `UnexpectedRollbackException` | an inner method failed | exception swallowed |
| `DataIntegrityViolationException` | the database says no | unique, not null, foreign key |
| `405 Method Not Allowed` | the address is right, the method isn't | GET instead of POST |
| `415 Unsupported Media Type` | the body isn't JSON | header `Content-Type` is missing |

@demo doctor

## Seven boxes, seven mistakes

Each of these boxes has a real mistake. Read the code first, guess, and then run it. After that, repair it right there.

```run 1. The app doesn't start
interface Printer { String print(); }
class PaperPrinter implements Printer {
  public String print() { return "paper"; }
}
@Service class Office {
  Office(Printer printer) { System.out.println(printer.print()); }
}
```

```run 2. Hen and egg
@Service class Hen { Hen(Egg egg) {} }
@Service class Egg { Egg(Hen hen) {} }
```

The best cure isn't `@Lazy`. Usually a third thing is hidden in the two, which both of them need. Take it out into its own class.

```run 3. The cache that does nothing
@Configuration @EnableCaching class Conf {}
@Service class Weather {
  String report(String city) { return "In " + city + ": " + load(city); }
  @Cacheable("weather") String load(String city) {
    System.out.println("  loading " + city);
    return "sunny";
  }
}
void demo(Weather w) { w.report("Pune"); w.report("Pune"); }
```

```run 4. Where is my value?
@Component class Shop {
  @Value("${shop.name}") String name;
  Shop() { System.out.println("in the constructor: " + name); }
  @PostConstruct void ready() { System.out.println("in @PostConstruct: " + name); }
}
=== application.yaml
shop:
  name: Corner Shop
```

Fields are filled only **after** the constructor. One more reason for constructor injection.

```run 5. The entry that may not be there twice
@Entity class Member {
  @Id @GeneratedValue Long id;
  @Column(unique = true) String mail;
  Member() {} Member(String mail) { this.mail = mail; }
}
interface Members extends JpaRepository<Member, Long> {}
void demo(Members members) {
  members.save(new Member("a@x.com"));
  try { members.save(new Member("a@x.com")); }
  catch (DataIntegrityViolationException e) { System.out.println("this mail is taken"); }
}
```

That isn't a mistake but the right way: let the database decide, and catch its answer. In the API it becomes a 409.

```run 6. The counter in the singleton
@Service class Basket {
  private final List<String> items = new ArrayList<>();
  void add(String item) { items.add(item); }
  int size() { return items.size(); }
}
@RestController class C {
  private final Basket basket;
  C(Basket basket) { this.basket = basket; }
  @PostMapping("/add/{item}") String add(@PathVariable String item) { basket.add(item); return "you have " + basket.size(); }
}
=== run
POST /add/tea-from-Asha
POST /add/salt-from-Ben
```

Ben has two things in the basket, although only one was added. There is one basket for **all** people. State of a user belongs in the database or in the session.

```run 7. Everything is public, or is it?
@RestController class C {
  @GetMapping("/a") String a() { return "A"; }
  @GetMapping("/a/") String b() { return "B"; }
  @PostMapping("/a") String c(@RequestBody String body) { return "got " + body; }
}
=== run
GET /a
GET /a/
PUT /a
GET /b
```

`/a` and `/a/` are two different addresses since Spring 6. Before, they were the same. Many upgrades stumble over this.

## A plan for the hard cases

1. **Read** the whole message, and the last `Caused by`.
2. **Make it small**: which is the shortest request that shows it?
3. **Look, don't guess**: the start with `--debug` shows the [auto-configuration](auto.html), the SQL log shows the queries, a debugger shows proxies.
4. Change **one** thing at a time.
5. Write a test that fails, then repair.

```quiz In the log: `Consider defining a bean of type 'app.orders.Prices'`. The class has `@Service`. What do you check first?
* Does it lie below the package of the main class? | Right. Boot scans only from the main class downwards. A class in a neighbouring package is never seen.
- Is the database running? | That has nothing to do with it. No bean, not a broken one.
- Is the constructor public? | It doesn't have to be.
```

```task m1 | This app doesn't start. Find the **two** mistakes and repair them. The output should be `rate 5`.
hint: Read the message, repair, run again. One class has no annotation. One setting is spelled differently.
start:
class Rates {
  private final int rate;
  Rates(@Value("${bank.rate}") int rate) { this.rate = rate; }
  int rate() { return rate; }
}
@Component class Board {
  private final Rates rates;
  Board(Rates rates) { this.rates = rates; }
  void show() { System.out.println("rate " + rates.rate()); }
}
=== application.yaml
bank:
  rates: 5
sol:
@Component class Rates {
  private final int rate;
  Rates(@Value("${bank.rate}") int rate) { this.rate = rate; }
  int rate() { return rate; }
}
@Component class Board {
  private final Rates rates;
  Board(Rates rates) { this.rates = rates; }
  void show() { System.out.println("rate " + rates.rate()); }
}
=== application.yaml
bank:
  rate: 5
check:
void check(Board b) { b.show(); }
```

```task m2 | The nightly job should raise the price of each book in its **own** transaction, so that one bad book doesn't spoil the others. At the moment nothing is saved at all. Repair it by using a second bean.
hint: raiseOne is called from the same class. Move it into its own @Service.
start:
=== with books
@Service class Night {
  private final Books books;
  Night(Books books) { this.books = books; }

  void run() {
    for (long id = 1; id <= 5; id++) {
      try { raiseOne(id); }
      catch (IllegalStateException e) { System.out.println("skipped " + id); }
    }
  }
  @Transactional
  void raiseOne(Long id) {
    Book b = books.findById(id).orElseThrow();
    if (b.sold) throw new IllegalStateException("already sold");
    b.price += 1;
  }
}
sol:
=== with books
@Service class Raiser {
  private final Books books;
  Raiser(Books books) { this.books = books; }
  @Transactional
  void raiseOne(Long id) {
    Book b = books.findById(id).orElseThrow();
    if (b.sold) throw new IllegalStateException("already sold");
    b.price += 1;
  }
}
@Service class Night {
  private final Raiser raiser;
  Night(Raiser raiser) { this.raiser = raiser; }

  void run() {
    for (long id = 1; id <= 5; id++) {
      try { raiser.raiseOne(id); }
      catch (IllegalStateException e) { System.out.println("skipped " + id); }
    }
  }
}
check:
void check(Night n, Books books) {
  n.run();
  System.out.println(books.findAll(Sort.by("id")).stream().map(b -> b.price).toList());
}
```

?* Your app doesn't start. How do you go about it?
I read Boot's failure report with description and action, then the last `Caused by`. Most of the time it is a missing or a double bean, a wrong setting, a port in use, or the database. With `--debug` I see which auto-configurations took effect.

?* What do you do about a circular dependency?
Since Boot 2.6 it is refused by default. I look for the third responsibility and move it out, or turn a direct call into an event. `@Lazy` or allowing cycles only hides the problem.

?* A `@Transactional` method doesn't save. What do you check?
Is it called from inside the same class? Is it public and not final? Is the object a bean or made with `new`? Was the entity managed, or detached? Is `readOnly` set? Was an exception swallowed? Does the test roll back?

? The app works on your computer, but not in production. What are common reasons?
Other profile or other settings, other data volume, another database than H2, missing rights, time zone, several instances with jobs or caches in memory, network and timeouts.

? You see `Connection is not available, request timed out`. What now?
The pool is empty. Look at who holds connections: slow queries, web calls inside transactions, open session in view, `REQUIRES_NEW` in many threads. Thread dump and Hikari's leak detection show the place. Making the pool bigger comes last.

? How do you find a memory leak?
Compare heap dumps or look at the biggest holders. In Spring apps often: maps in singletons, caches without a limit, `ThreadLocal`s, and prototype beans held by singletons.

?+ How do you upgrade a big app from Boot 3 to Boot 4?
First to the newest 3.5, and remove everything marked as deprecated there. Then 4: Java 17 or newer, Jackson 3 with new package names, Hibernate 7, split starters, Undertow is gone. OpenRewrite does a lot of the typing. Good tests decide how well you sleep.

?+ A request takes 2 seconds, but only at midday. How do you find the reason?
Compare the traces of slow and fast requests. Is the time spent in the query, in waiting for a connection, in another service, or in garbage collection? Load at midday points to a queue: pool, threads or locks. The metrics for pending connections and p99 show which one.
