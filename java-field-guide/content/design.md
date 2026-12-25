## SOLID without the big words

| Letter | Name | In plain words |
|---|---|---|
| S | Single responsibility | One class, one reason to change. The bill class should not also send emails |
| O | Open/closed | Add new behaviour with a new class, not by editing ten old ones |
| L | Liskov substitution | A child must work wherever the parent works. A `Penguin` that throws in `fly()` breaks this |
| I | Interface segregation | Several small interfaces beat one giant one |
| D | Dependency inversion | Depend on an interface that you are given, not on a class you create inside |

## Strategy: swap the rule

You have several ways to do one thing. In Java, a lambda or a small interface is enough.

```java Delivery price
Map<String, IntUnaryOperator> delivery = Map.of(
        "bike", km -> 10 + 5 * km,
        "van", km -> 50 + 3 * km);
System.out.println(delivery.get("bike").applyAsInt(4));
System.out.println(delivery.get("van").applyAsInt(4));
===
30
62
```

A new kind of delivery is one more line, and no `if` chain grows. That is also the O in SOLID.

## Builder: many optional parts

```java Readable, and safe to share afterwards
class Pizza {
    private final String size;
    private final boolean cheese, olives;
    private Pizza(Builder b) { size = b.size; cheese = b.cheese; olives = b.olives; }
    static Builder size(String size) { return new Builder(size); }
    @Override public String toString() { return size + " cheese=" + cheese + " olives=" + olives; }

    static class Builder {
        private final String size;
        private boolean cheese, olives;
        private Builder(String size) { this.size = size; }
        Builder cheese() { cheese = true; return this; }
        Builder olives() { olives = true; return this; }
        Pizza build() { return new Pizza(this); }
    }
}

void main() {
    System.out.println(Pizza.size("large").cheese().build());
}
===
large cheese=true olives=false
```

## Singleton: exactly one

```java Three safe ways
enum Config {                                    // simplest and safest
    INSTANCE;
    String city() { return "Pune"; }
}
class Lazy {                                     // made on first use; class loading is thread-safe
    private Lazy() {}
    private static class Holder { static final Lazy IT = new Lazy(); }
    static Lazy get() { return Holder.IT; }
}
class Checked {                                  // double-checked locking: volatile is required
    private static volatile Checked it;
    private Checked() {}
    static Checked get() {
        if (it == null) {
            synchronized (Checked.class) {
                if (it == null) it = new Checked();
            }
        }
        return it;
    }
}

void main() {
    System.out.println(Config.INSTANCE.city());
    System.out.println(Lazy.get() == Lazy.get());
    System.out.println(Checked.get() == Checked.get());
}
===
Pune
true
true
```

Without `volatile`, another thread could see the object before its constructor has finished. In Spring you rarely write any of these: a bean is a singleton by default.

## More patterns, and where Java uses them

| Pattern | Idea | You have already used it |
|---|---|---|
| Factory method | A method picks and makes the object | `List.of()`, `LocalDate.of()` |
| Decorator | Wrap an object to add something | `new BufferedReader(new FileReader(f))` |
| Adapter | Make one shape fit another | `Arrays.asList(array)` |
| Observer | Tell everyone who signed up | Button listeners, Spring events |
| Template method | The parent has the steps, the child fills the gaps | `AbstractList` |
| Proxy | A stand-in that does extra work first | `@Transactional` in Spring |

## Practice

```problem ship | From if to strategy | medium
Return the delivery price. `bike`: 10 + 5 per km. `van`: 50 + 3 per km. `walk`: free. For an unknown kind return -1. Use a map of small functions, no `if` chain.
fn: int price(String kind, int km)
test: "bike", 4 => 30
test: "van", 4 => 62
test: "walk", 9 => 0
test: "rocket", 1 => -1
hint: Map<String, Function<Integer, Integer>>
hint: getOrDefault(kind, d -> -1).apply(km)
after: Open for new kinds, closed for changes: that is the O in SOLID.
java:
int price(String kind, int km) {
  Map<String, Function<Integer, Integer>> prices = Map.of(
      "bike", d -> 10 + 5 * d,
      "van", d -> 50 + 3 * d,
      "walk", d -> 0);
  return prices.getOrDefault(kind, d -> -1).apply(km);
}
```

```problem builder | Write a builder | medium
Finish `MailBuilder`, so that the calls can be chained. The subject is `(no subject)` if nobody sets one. `build()` returns `to | subject | urgent` or without the last part.
fn: String mail(String to, String subject, boolean urgent)
test: "rhea", "Tea?", true => "rhea | Tea? | urgent"
test: "amit", "Hi", false => "amit | Hi"
test: "zoya", "", false => "zoya | (no subject)"
hint: Each setter changes a field and returns this.
hint: The field subject begins with "(no subject)".
after: The caller reads like a sentence, and only names what is needed.
start:
class MailBuilder {
  private final String to;
  MailBuilder(String to) { this.to = to; }
  // subject(String), urgent(), build()
}

String mail(String to, String subject, boolean urgent) {
  MailBuilder b = new MailBuilder(to);
  if (!subject.isEmpty()) b = b.subject(subject);
  if (urgent) b = b.urgent();
  return b.build();
}
java:
class MailBuilder {
  private final String to;
  private String subject = "(no subject)";
  private boolean urgent;
  MailBuilder(String to) { this.to = to; }
  MailBuilder subject(String s) { subject = s; return this; }
  MailBuilder urgent() { urgent = true; return this; }
  String build() { return to + " | " + subject + (urgent ? " | urgent" : ""); }
}

String mail(String to, String subject, boolean urgent) {
  MailBuilder b = new MailBuilder(to);
  if (!subject.isEmpty()) b = b.subject(subject);
  if (urgent) b = b.urgent();
  return b.build();
}
```

```problem observer | Tell everybody | medium
Finish `Bell`. Everyone who joined hears each ring, in the order they joined. Who leaves hears nothing any more.
fn: List<String> day(List<String> steps)
test: ["join Rhea", "ring", "join Amit", "ring"] => ["Rhea", "Rhea", "Amit"]
test: ["ring"] => []
test: ["join Rhea", "leave Rhea", "ring"] => []
hint: Keep the listeners in a LinkedHashMap from the name to a Runnable.
hint: ring() goes over all values and calls run().
after: The bell doesn’t know who listens or what they do. Forgotten listeners are also a classic memory leak.
start:
class Bell {
  void join(String name, Runnable r) { }
  void leave(String name) { }
  void ring() { }
}

List<String> day(List<String> steps) {
  List<String> heard = new ArrayList<>();
  Bell bell = new Bell();
  for (String s : steps) {
    String[] p = s.split(" ");
    if (p[0].equals("join")) bell.join(p[1], () -> heard.add(p[1]));
    else if (p[0].equals("leave")) bell.leave(p[1]);
    else bell.ring();
  }
  return heard;
}
java:
class Bell {
  private final Map<String, Runnable> listeners = new LinkedHashMap<>();
  void join(String name, Runnable r) { listeners.put(name, r); }
  void leave(String name) { listeners.remove(name); }
  void ring() { for (Runnable r : listeners.values()) r.run(); }
}

List<String> day(List<String> steps) {
  List<String> heard = new ArrayList<>();
  Bell bell = new Bell();
  for (String s : steps) {
    String[] p = s.split(" ");
    if (p[0].equals("join")) bell.join(p[1], () -> heard.add(p[1]));
    else if (p[0].equals("leave")) bell.leave(p[1]);
    else bell.ring();
  }
  return heard;
}
```

?* Explain the SOLID principles.
One reason to change, open to extension but closed to edits, children that can replace parents, small interfaces, and depending on abstractions. Pick two and tell a story from your own code; that beats reciting five.

?* How do you write a thread-safe singleton?
Best with an enum of one constant. Or with a static holder class, or double-checked locking with a `volatile` field. Say also that singletons make testing harder, and that dependency injection is often better.

?* Which design patterns have you used?
Choose ones you can show: strategy for pricing rules, builder for objects with many options, factory for creation. Say the problem first, then the pattern, then the result.

?* What is dependency injection?
A class receives the things it needs, usually through its constructor, instead of creating them. It is easier to test and to change. Spring does the passing for you.

? What is a builder good for?
Objects with many optional values. It is easier to read than a constructor with eight parameters, and the final object can still be immutable.

? Strategy vs state pattern?
Both hand work to a swappable object. With strategy, the caller picks the rule. With state, the object moves from one state to the next by itself.

?+ Is a singleton a bad pattern?
It is easy to misuse. It is a hidden global variable, and tests influence each other. Better: make one object at the start and pass it to those who need it. A Spring bean works like that.

?+ What is the difference between a factory and a builder?
A factory decides which kind of object you get. A builder puts one object together step by step, when it has many optional parts.
