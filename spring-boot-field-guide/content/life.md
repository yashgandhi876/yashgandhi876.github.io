= A bean has a life, like an employee. Hired, given a desk, introduced to the team, at work, and one day a goodbye with the keys handed back. At some of these moments Spring lets you say something.

## From birth to goodbye

```run All the moments, in order
@Component
class Phone {
  Phone() { System.out.println("1 constructor"); }

  @Autowired
  void setLine(Line line) { System.out.println("2 dependencies come in"); }

  @PostConstruct
  void ready() { System.out.println("3 @PostConstruct: everything is there"); }

  @PreDestroy
  void bye() { System.out.println("4 @PreDestroy: clean up"); }
}
@Component class Line {}

void work(Phone phone) { System.out.println("... at work ..."); }
```

- `@PostConstruct` is for things that need the injected parts, such as loading a small list or checking settings.
- `@PreDestroy` is for giving things back: close a connection, send the last messages.

@demo life

! `@PreDestroy` only runs if the app stops in an orderly way. After `kill -9` or a power cut nobody says goodbye. Never rely on it for saving important data.

Between step 3 and "at work" something else happens. Spring may put the bean into a wrapper, a **proxy**, for example if it has `@Transactional` methods. The chapter about [proxies](aop.html) shows how.

## Something to do at the start

```run After everything is ready
@Component
class Welcome implements CommandLineRunner {
  public void run(String... args) {
    System.out.println("runner, with " + args.length + " arguments");
  }
}
@Component
class Listener {
  @EventListener
  void on(ApplicationReadyEvent e) { System.out.println("ready for requests"); }
}
=== args
import --fast=true
```

A `CommandLineRunner` runs once, after all beans exist. If it throws an exception, the app stops. That is good for "without this it makes no sense to start". Don't do long work here, because the app only counts as ready afterwards.

## Scopes: how many objects?

A **scope** says how long an object lives, and who shares it.

| Scope | One object per | Example |
|---|---|---|
| `singleton` (normal) | container | services, repositories |
| `prototype` | request to the container | an object with its own state, made fresh |
| `request` | web request | the user of this request |
| `session` | login session | a shopping basket |

```run Singleton and prototype
@Component class Shared { }
@Component @Scope("prototype") class Fresh { }

void demo(ApplicationContext context) {
  System.out.println(context.getBean(Shared.class) == context.getBean(Shared.class));
  System.out.println(context.getBean(Fresh.class) == context.getBean(Fresh.class));
}
```

## The famous trap: prototype inside a singleton

```run Not as fresh as you think
@Component @Scope("prototype")
class Ticket {
  static int count = 0;
  final int number = ++count;
}
@Service
class Desk {
  private final Ticket ticket;
  Desk(Ticket ticket) { this.ticket = ticket; }
  int next() { return ticket.number; }
}
void demo(Desk desk) {
  System.out.println(desk.next() + " " + desk.next() + " " + desk.next());
}
```

Always the same number. `Desk` is created **once**, so a `Ticket` is injected **once**. The word prototype doesn't mean "new for every call". It means "new each time somebody asks the container".

So ask the container each time:

```run Ask again for each ticket
@Component @Scope("prototype")
class Ticket {
  static int count = 0;
  final int number = ++count;
}
@Service
class Desk {
  private final ObjectProvider<Ticket> tickets;
  Desk(ObjectProvider<Ticket> tickets) { this.tickets = tickets; }
  int next() { return tickets.getObject().number; }
}
void demo(Desk desk) {
  System.out.println(desk.next() + " " + desk.next() + " " + desk.next());
}
```

For `request` and `session` Spring solves the same problem in another way. `@RequestScope` injects a stand-in. With every call the stand-in looks for the object of the current request.

```run One object per request
@Component @RequestScope
class Basket {
  private int items;
  public int add() { return ++items; }
}
@RestController class Shop {
  private final Basket basket;
  Shop(Basket basket) { this.basket = basket; }
  @GetMapping("/add") String add() { basket.add(); return "items: " + basket.add(); }
}
=== run
GET /add
GET /add
```

Both requests say 2. The second one got a new basket.

! Spring doesn't call `@PreDestroy` on prototype beans. It hands them over and forgets them. If such an object holds something open, you must close it yourself.

```quiz A singleton gets a prototype bean through its constructor. How many objects of the prototype does this singleton use in its life?
* Exactly one | Right. Injection happens once, when the singleton is created.
- A new one per method call | Only if you ask the container each time, for example with ObjectProvider.
- One per thread | There is no such scope unless you write it yourself.
```

```task l1 | `Menu` should load its dishes from `Kitchen` as soon as everything is there, and print `closed` when the app stops.
hint: One method with @PostConstruct, one with @PreDestroy.
start:
@Component class Kitchen {
  List<String> dishes() { return List.of("dal", "rice"); }
}
@Component class Menu {
  private final Kitchen kitchen;
  List<String> dishes = new ArrayList<>();
  Menu(Kitchen kitchen) { this.kitchen = kitchen; }

  void load() { dishes.addAll(kitchen.dishes()); }
  void close() { System.out.println("closed"); }
}
sol:
@Component class Kitchen {
  List<String> dishes() { return List.of("dal", "rice"); }
}
@Component class Menu {
  private final Kitchen kitchen;
  List<String> dishes = new ArrayList<>();
  Menu(Kitchen kitchen) { this.kitchen = kitchen; }

  @PostConstruct
  void load() { dishes.addAll(kitchen.dishes()); }
  @PreDestroy
  void close() { System.out.println("closed"); }
}
check:
void check(Menu m) { System.out.println(m.dishes); }
```

```task l2 | Every order needs its own `Receipt`. At the moment all lines land on one receipt. Repair it without `new Receipt()`.
hint: @Scope("prototype") on Receipt, and ObjectProvider<Receipt> in the service.
test: not new Receipt | Let Spring create the receipt.
start:
@Component
class Receipt {
  private final List<String> lines = new ArrayList<>();
  Receipt add(String line) { lines.add(line); return this; }
  public String toString() { return lines.toString(); }
}
@Service
class Shop {
  private final Receipt receipt;
  Shop(Receipt receipt) { this.receipt = receipt; }
  Receipt buy(String what) { return receipt.add(what); }
}
sol:
@Component @Scope("prototype")
class Receipt {
  private final List<String> lines = new ArrayList<>();
  Receipt add(String line) { lines.add(line); return this; }
  public String toString() { return lines.toString(); }
}
@Service
class Shop {
  private final ObjectProvider<Receipt> receipts;
  Shop(ObjectProvider<Receipt> receipts) { this.receipts = receipts; }
  Receipt buy(String what) { return receipts.getObject().add(what); }
}
check:
void check(Shop s) { System.out.println(s.buy("tea")); System.out.println(s.buy("milk")); }
```

?* What scopes does Spring have?
Singleton (one per container, the default) and prototype (a new one each time the container is asked). In web apps also request, session, application and websocket.

?* Describe the life of a bean.
Spring creates it with the constructor, injects the remaining dependencies, calls the `Aware` methods, then `@PostConstruct` and `afterPropertiesSet`. Bean post-processors can wrap it in a proxy. Then it is in use. When the container closes, `@PreDestroy` and `destroy` are called.

?* What happens if you inject a prototype bean into a singleton?
The singleton gets one object and keeps it. For a fresh one per use, inject `ObjectProvider<X>` and call `getObject()`, or use a `@Lookup` method.

? Is a Spring singleton the same as the singleton pattern?
No. The pattern means one object per class in the whole program, protected by a private constructor. A Spring singleton is one object per bean and per container. There can be two beans of the same class, and in a test you can create as many as you like.

? Why not do the work in the constructor instead of `@PostConstruct`?
With constructor injection you often can. But dependencies that come by setter or field aren't there yet in the constructor. And constructors that do heavy work make tests difficult.

? How does a request-scoped bean get into a singleton controller?
As a proxy. The controller holds a stand-in forever. With each call the stand-in finds the real object that belongs to the current request.

?+ What is a `BeanPostProcessor`?
A bean that may look at every other bean while it is created, before and after its init methods, and may exchange it. Much of Spring works like that: `@Autowired`, `@PostConstruct`, and the proxies for `@Transactional` and `@Async`.

?+ `CommandLineRunner`, `@PostConstruct` or `ApplicationReadyEvent`: which one for what?
`@PostConstruct` for the bean itself, when only its dependencies are needed. The runner for a job at the start that may use everything, and whose failure should stop the app. The ready event for things that should begin when requests are already accepted, for example warming up a cache.
