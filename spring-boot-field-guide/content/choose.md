= You ask in the office: "Is there a driver?" If exactly one person stands up, fine. If nobody does, you have a problem. If three stand up, you also have a problem: which one? Spring has the same three cases.

## Nobody there

```run No bean of this type
interface Payment { void pay(int amount); }

@Service
class Checkout {
  Checkout(Payment payment) {}
}
```

The app doesn't start. Read the message slowly, it says everything: no bean of type `app.Payment`, one was expected. Either the class that should do it has no annotation, or it sits in a package that Spring doesn't search.

## Too many there

```run Two beans fit
interface Payment { String name(); }
@Component class Card implements Payment { public String name() { return "card"; } }
@Component class Cash implements Payment { public String name() { return "cash"; } }

@Service
class Checkout {
  Checkout(Payment payment) {}
}
```

Spring doesn't guess. You must help it. Four ways:

```run Four ways to choose
interface Payment { String name(); }
@Component @Primary class Card implements Payment { public String name() { return "card"; } }
@Component class Cash implements Payment { public String name() { return "cash"; } }
@Component("later") class Invoice implements Payment { public String name() { return "invoice"; } }

@Component class A {
  A(Payment p) { System.out.println("A: " + p.name()); }                        // the @Primary one
}
@Component class B {
  B(@Qualifier("cash") Payment p) { System.out.println("B: " + p.name()); }     // by bean name
}
@Component class C {
  C(List<Payment> all) { System.out.println("C: " + all.size() + " ways"); }    // all of them
}
@Component class D {
  D(Map<String, Payment> all) { System.out.println("D: " + all.keySet()); }     // all, with their names
}
```

- `@Primary`: "If nobody says more, take me."
- `@Qualifier("cash")`: "I want exactly this one." It wins over `@Primary`.
- `List<Payment>`: "Give me all."
- `Map<String, Payment>`: "Give me all, with names."

The name of a bean is the class name with a small first letter: `Cash` becomes `cash`. For a `@Bean` method it is the method name.

@demo chooser

There is also a silent rule: if several beans fit and none is `@Primary`, Spring looks at the **name of the parameter**. `Checkout(Payment cash)` would get the bean `cash`. It is handy, but somebody who renames the parameter changes the program. Better say it with `@Qualifier`.

## A list instead of a long `if`

A very useful trick. Every kind of payment is one class. The checkout asks the list who can do it. A new kind needs only a new class, nothing else changes. In books this is the **strategy pattern**.

```run New kinds without changing old code
interface Shipping { boolean fits(int grams); int price(); }
@Component @Order(1) class Letter implements Shipping {
  public boolean fits(int grams) { return grams <= 100; }
  public int price() { return 2; }
}
@Component @Order(2) class Parcel implements Shipping {
  public boolean fits(int grams) { return true; }
  public int price() { return 7; }
}
@Service class ShippingService {
  private final List<Shipping> ways;
  ShippingService(List<Shipping> ways) { this.ways = ways; }
  int price(int grams) {
    return ways.stream().filter(w -> w.fits(grams)).findFirst().orElseThrow().price();
  }
}
void demo(ShippingService s) {
  System.out.println(s.price(50) + " " + s.price(900));
}
```

`@Order` decides the order in the list. A small number comes first.

## When it may be missing

```run Optional helpers
interface Coupons { int off(); }

@Service class Price {
  private final ObjectProvider<Coupons> coupons;
  Price(ObjectProvider<Coupons> coupons) { this.coupons = coupons; }
  int of(int price) {
    Coupons c = coupons.getIfAvailable();
    return c == null ? price : price - c.off();
  }
}
@Service class Stats {
  Stats(Optional<Coupons> c) { System.out.println("coupons there? " + c.isPresent()); }
}
void demo(Price p) { System.out.println(p.of(100)); }
```

## Two that wait for each other

```run A circle
@Service class Orders { Orders(Customers c) {} }
@Service class Customers { Customers(Orders o) {} }
```

To build `Orders`, Spring needs `Customers`. To build `Customers`, it needs `Orders`. Nobody can begin. This is a **circular dependency**.

! `@Lazy` on one of the parameters makes the error go away. Spring then puts in a stand-in that looks for the real bean later. But the circle in your design is still there. Usually a piece of code wants to become a third class that both can use.

```run The clean way: a third class
@Service class Orders { Orders(Discounts d) {} }
@Service class Customers { Customers(Discounts d) {} }
@Service class Discounts { Discounts() { System.out.println("one place for the shared rule"); } }
```

```quiz There are the beans `card` (`@Primary`) and `cash`. A constructor says `Shop(@Qualifier("cash") Payment p)`. What comes in?
* `cash` | Right. A qualifier is a clear wish. `@Primary` is only for the case that nobody said more.
- `card`, because of `@Primary` | `@Primary` only decides if there is no qualifier.
- The app doesn't start | It would, if there were neither `@Primary` nor a qualifier nor a fitting name.
```

```task q1 | The app doesn't start. Two senders fit. `Alarm` should get the `sms` sender, without changing the two sender classes.
hint: @Qualifier("sms") in front of the parameter.
test: not @Primary | Leave the two sender classes as they are. Say it in Alarm.
start:
interface Sender { String send(); }
@Component class Mail implements Sender { public String send() { return "mail"; } }
@Component class Sms implements Sender { public String send() { return "sms"; } }

@Service class Alarm {
  final Sender sender;
  Alarm(Sender sender) { this.sender = sender; }
}
sol:
interface Sender { String send(); }
@Component class Mail implements Sender { public String send() { return "mail"; } }
@Component class Sms implements Sender { public String send() { return "sms"; } }

@Service class Alarm {
  final Sender sender;
  Alarm(@Qualifier("sms") Sender sender) { this.sender = sender; }
}
check:
void check(Alarm a) { System.out.println(a.sender.send()); }
```

```task q2 | Write `Checker` with a method `boolean ok(String password)`. It is `true` if **all** rules say yes. Use every `Rule` bean, also ones that are added later.
hint: Take a List<Rule> in the constructor. Then rules.stream().allMatch(...).
start:
interface Rule { boolean ok(String password); }
@Component class LongEnough implements Rule {
  public boolean ok(String p) { return p.length() >= 8; }
}
@Component class NotObvious implements Rule {
  public boolean ok(String p) { return !p.contains("1234"); }
}

@Service class Checker {
  boolean ok(String password) { return true; }
}
sol:
interface Rule { boolean ok(String password); }
@Component class LongEnough implements Rule {
  public boolean ok(String p) { return p.length() >= 8; }
}
@Component class NotObvious implements Rule {
  public boolean ok(String p) { return !p.contains("1234"); }
}

@Service class Checker {
  private final List<Rule> rules;
  Checker(List<Rule> rules) { this.rules = rules; }
  boolean ok(String password) { return rules.stream().allMatch(r -> r.ok(password)); }
}
check:
@Component class NoSpaces implements Rule { public boolean ok(String p) { return !p.contains(" "); } }
void check(Checker c) {
  System.out.println(c.ok("sunshine"));
  System.out.println(c.ok("sun"));
  System.out.println(c.ok("sun12345"));
  System.out.println(c.ok("sun shine"));
}
```

?* Two beans have the same type. How does Spring choose?
A `@Qualifier` at the place of injection wins. Without one, the bean with `@Primary` is taken. Without that, Spring compares the parameter name with the bean names. If nothing helps, the start fails with `NoUniqueBeanDefinitionException`.

?* What is the difference between `@Primary` and `@Qualifier`?
`@Primary` stands on the bean: "I am the normal choice." `@Qualifier` stands where you inject: "I want this one here." The qualifier wins.

?* What is a circular dependency, and what do you do about it?
Bean A needs B, and B needs A. With constructor injection neither can be created. Since Boot 2.6 it is forbidden by default also for field injection. The good answer is to change the design: pull the common part into a third bean, or let one side send an event. `@Lazy` is a patch.

? How do you inject all implementations of an interface?
Ask for a `List<X>` or a `Map<String, X>`. In the map the keys are the bean names. `@Order` sorts the list. It is an elegant way to write the strategy pattern.

? How do you handle a dependency that may be missing?
`ObjectProvider<X>` with `getIfAvailable()`, or an `Optional<X>` parameter. `@Autowired(required = false)` works on fields and setters. Often a default bean that does nothing is even simpler.

? Can you write your own qualifier?
Yes, an annotation of yours that carries `@Qualifier`, for example `@Fast`. You put it on the bean and on the parameter. The compiler then finds typing mistakes, which it can't do with a text.

?+ How does `@Lazy` break the circle?
Spring injects a proxy, an empty stand-in object, instead of the real bean. Only the first call of a method looks for the real bean. At that time both beans exist.

?+ Someone wrote `context.getBean(Payment.class)` in a service. What do you think?
It works, but it hides what the class needs, and it ties the class to Spring. That is the service locator pattern. Better to name the dependency in the constructor. In framework code or for prototype beans it can be fine, and there `ObjectProvider` is nicer.
