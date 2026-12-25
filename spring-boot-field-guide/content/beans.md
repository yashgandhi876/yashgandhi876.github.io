= A cook doesn't build the oven. Somebody puts an oven in the kitchen, and the cook uses it. In the same way your class shouldn't build the things it needs. It says "I need a mailer", and Spring brings one. That is dependency injection.

## The problem with `new`

Look at this class. It creates its own helper.

```show The class builds what it needs
class OrderService {
  private final Mailer mailer = new SmtpMailer("mail.shop.com", 25);
}
```

Now the class is glued to one kind of mailer. You can't send text messages instead. In a test it would send real mails. And if `SmtpMailer` needs one more value, you must change every class that creates one.

The other way: the class only says what it needs. Somebody from outside brings it in.

```run The class asks, Spring brings
interface Mailer { void send(String text); }

@Component
class SmtpMailer implements Mailer {
  public void send(String text) { System.out.println("mail: " + text); }
}

@Service
class OrderService {
  private final Mailer mailer;

  OrderService(Mailer mailer) {          // here Spring puts it in
    this.mailer = mailer;
  }
  void order(String what) { mailer.send("You ordered " + what); }
}

void demo(OrderService orders) {
  orders.order("tea");
}
```

Two names for this, and interviews ask for both:

- **Inversion of control** (IoC) is the idea: not your class decides when things are created, but the framework. "Don't call us, we call you."
- **Dependency injection** (DI) is how Spring does it: what a class depends on is handed in from outside.

In these boxes, a method like `demo` runs after the start. Spring gives it the beans that it asks for.

## Beans and the container

A **bean** is simply an object that Spring created and looks after. The box where they live is the **container**. In code it is called `ApplicationContext`.

@demo wiring

How does an object become a bean? Two ways:

- **Put an annotation on your class**: `@Component`, or one of its friends. Spring finds it by searching (component scan).
- **Write a method with `@Bean`**, for classes that aren't yours, or that need special steps. Such methods stand in a class with `@Configuration`.

```run A bean from a method
class Clock2 {                              // imagine this class is from a library
  private final String zone;
  Clock2(String zone) { this.zone = zone; }
  String zone() { return zone; }
}

@Configuration
class TimeConfig {
  @Bean
  Clock2 indianClock() { return new Clock2("Asia/Kolkata"); }
}

void demo(Clock2 clock) {
  System.out.println(clock.zone());
}
```

| Annotation | Meaning |
|---|---|
| `@Component` | a bean, nothing more said |
| `@Service` | a bean with business rules |
| `@Repository` | a bean that talks to a database. Database errors are turned into Spring's exceptions |
| `@Controller` | a bean that answers web requests with pages |
| `@RestController` | the same, but the return value itself is the answer (usually JSON) |
| `@Configuration` | a bean whose `@Bean` methods make other beans |

`@Service` does nothing that `@Component` doesn't. It is a sign for people. That is still worth something.

## Three ways to inject

```run Constructor, setter, field
@Component class Tea { public String toString() { return "tea"; } }

@Component
class ByConstructor {
  final Tea tea;
  ByConstructor(Tea tea) { this.tea = tea; }
}
@Component
class BySetter {
  Tea tea;
  @Autowired void setTea(Tea tea) { this.tea = tea; }
}
@Component
class ByField {
  @Autowired Tea tea;
}

void demo(ByConstructor a, BySetter b, ByField c) {
  System.out.println(a.tea + " " + b.tea + " " + c.tea);
  System.out.println(a.tea == c.tea);        // the very same object
}
```

> Use the constructor. The field can be `final`, the object is never half ready, and a test can simply write `new OrderService(fakeMailer)`. With one constructor you don't even need `@Autowired`.

Field injection looks short, but it hides things. A class with nine `@Autowired` fields looks harmless. A constructor with nine parameters shouts: "I do too much!"

Watch what happens in a normal test, without Spring:

```run A test needs no Spring
interface Mailer { void send(String text); }
@Component class RealMailer implements Mailer {
  public void send(String text) { System.out.println("REAL MAIL " + text); }
}
@Service class Orders {
  private final Mailer mailer;
  Orders(Mailer mailer) { this.mailer = mailer; }
  void order(String what) { mailer.send(what); }
}

void test() {
  List<String> sent = new ArrayList<>();
  Orders orders = new Orders(text -> sent.add(text));   // a fake, by hand
  orders.order("tea");
  System.out.println(sent);
}
```

## One object for all

Normally there is **one** object of each bean, and everybody shares it. That is called singleton scope. You saw it above: `a.tea == c.tea` was `true`.

! Because everybody shares it, never keep the data of one user in a field of a bean. Two requests at the same time would overwrite each other. Keep such data in local variables and parameters.

```quiz A `@Service` has the field `private String currentUser;`, set at the start of each request. What can happen?
* User A sees data of user B | Right. There is one object, but many threads. B's request overwrites the field while A's is still running.
- Nothing, every request has its own service object | No. By default there is exactly one object for all requests.
- Spring reports an error at the start | Spring can't know what the field means. It says nothing, and that makes the mistake dangerous.
```

```task d1 | `Greeter` builds its `Clock` itself. Change it so that Spring brings the `Clock` in through the constructor. The field should be `final`.
hint: Remove "= new Clock()". Add a constructor Greeter(Clock clock). Clock must become a bean.
test: not new Clock | Greeter should not build the clock itself.
test: has final Clock | Make the field final.
start:
class Clock {
  String now() { return "10:00"; }
}
@Service
class Greeter {
  private Clock clock = new Clock();
  String greet() { return "Hello, it is " + clock.now(); }
}
sol:
@Component
class Clock {
  String now() { return "10:00"; }
}
@Service
class Greeter {
  private final Clock clock;
  Greeter(Clock clock) { this.clock = clock; }
  String greet() { return "Hello, it is " + clock.now(); }
}
check:
void check(Greeter g, Clock c) { System.out.println(g.greet()); }
```

```task d2 | `Printer` comes from a library, so you can't put an annotation on it. Make a bean of it with the paper size `A4`.
hint: A class with @Configuration, and in it a method with @Bean that returns new Printer("A4").
start:
class Printer {
  private final String paper;
  Printer(String paper) { this.paper = paper; }
  String paper() { return paper; }
}

sol:
class Printer {
  private final String paper;
  Printer(String paper) { this.paper = paper; }
  String paper() { return paper; }
}
@Configuration
class PrinterConfig {
  @Bean
  Printer printer() { return new Printer("A4"); }
}
check:
void check(Printer p) { System.out.println(p.paper()); }
```

~ "Inversion of control means the container creates and connects my objects. Dependency injection is how: a class names what it needs in the constructor. That makes it loosely coupled and easy to test."

?* What is dependency injection, and why is it useful?
A class doesn't create the objects it needs. They are handed in, usually through the constructor. So the class depends on an interface and not on one implementation. You can exchange parts, share one object, and give fakes in tests.

?* What is inversion of control?
Normally your code creates objects and calls libraries. With IoC the framework is in charge: it creates your objects, connects them, and calls your methods at the right time. Dependency injection is the most common form of it.

?* What is a bean?
An object that is created, connected and managed by the Spring container. You get one through an annotation such as `@Component` on a class, or through a `@Bean` method.

?* Which kind of injection do you prefer, and why?
Constructor injection. Fields can be final, the object can't exist without its dependencies, circular dependencies show up at the start, and tests can call the constructor without Spring. Setter injection fits optional things. Field injection I avoid.

?* What is the difference between `@Component` and `@Bean`?
`@Component` stands on a class of mine and is found by scanning. `@Bean` stands on a method, and the returned object becomes the bean. I use `@Bean` for classes from libraries and when creating the object needs code.

?* What is the difference between `@Component`, `@Service`, `@Repository` and `@Controller`?
All of them make a bean. `@Service` only documents the role. `@Repository` also switches on the translation of database exceptions into Spring's `DataAccessException` family. `@Controller` is found by Spring's web part, which looks there for request mappings.

? Difference between `BeanFactory` and `ApplicationContext`?
`BeanFactory` is the basic container and creates beans when they are asked for. `ApplicationContext` builds on it: it creates singletons at the start, and adds events, messages in several languages, and access to settings. In practice you always use the `ApplicationContext`.

? Is `@Autowired` needed on a constructor?
Not if the class has only one constructor. With several constructors you mark the one that Spring should use.

? Is a singleton bean thread-safe?
Not by itself. Spring only makes sure there is one object. If it has no fields that change, it is safe. If it has, you need the same care as in any Java program with threads.

?+ Why does Spring create all beans at the start and not when they are first used?
Mistakes show up immediately: a missing bean or a wrong setting stops the start and not a customer's order on Saturday night. And the first request isn't slow. With `@Lazy` you can change it for single beans.
