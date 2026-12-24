@chapter design | Clean design in Java | SOLID and the patterns they ask about
@topic SOLID without the big words
| Letter | Name | In plain words |
|---|---|---|
| S | Single responsibility | One class, one reason to change. The bill class should not also send emails |
| O | Open/closed | Add new behaviour with a new class, not by editing ten old ones |
| L | Liskov substitution | A child must work wherever the parent works. A `Penguin` that throws in `fly()` breaks this |
| I | Interface segregation | Several small interfaces beat one giant one |
| D | Dependency inversion | Depend on an interface that you are given, not on a class you create inside |
@topic Strategy: swap the rule
You have several ways to do one thing. In Java, a lambda or a small interface is enough.
```java Delivery price
import java.util.*;
import java.util.function.IntUnaryOperator;
---
Map<String, IntUnaryOperator> delivery = Map.of(
        "bike", km -> 10 + 5 * km,
        "van", km -> 50 + 3 * km);
System.out.println(delivery.get("bike").applyAsInt(4));
System.out.println(delivery.get("van").applyAsInt(4));
```
```out
30
62
```
A new kind of delivery is one more line, and no `if` chain grows. That is also the O in SOLID.
@topic Builder: many optional parts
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
---
System.out.println(Pizza.size("large").cheese().build());
```
```out
large cheese=true olives=false
```
@topic Singleton: exactly one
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
---
System.out.println(Config.INSTANCE.city());
System.out.println(Lazy.get() == Lazy.get());
System.out.println(Checked.get() == Checked.get());
```
```out
Pune
true
true
```
Without `volatile`, another thread could see the object before its constructor has finished. In Spring you rarely write any of these: a bean is a singleton by default.
@topic More patterns, and where Java uses them
| Pattern | Idea | You have already used it |
|---|---|---|
| Factory method | A method picks and makes the object | `List.of()`, `LocalDate.of()` |
| Decorator | Wrap an object to add something | `new BufferedReader(new FileReader(f))` |
| Adapter | Make one shape fit another | `Arrays.asList(array)` |
| Observer | Tell everyone who signed up | Button listeners, Spring events |
| Template method | The parent has the steps, the child fills the gaps | `AbstractList` |
| Proxy | A stand-in that does extra work first | `@Transactional` in Spring |
@topic Testing in one screen
A good unit test has three parts: **prepare**, **do**, **check**. Pass dependencies in through the constructor, so that a test can hand in a fake.
```java The same idea without any library
import java.util.*;
interface Mailer { void send(String to); }
class SignUp {
    private final Mailer mailer;
    SignUp(Mailer mailer) { this.mailer = mailer; }        // given from outside: easy to test
    void register(String email) {
        if (!email.contains("@")) throw new IllegalArgumentException("Bad email");
        mailer.send(email);
    }
}
---
List<String> sent = new ArrayList<>();                     // prepare: a fake mailer
SignUp signUp = new SignUp(sent::add);
signUp.register("rhea@tea.example");                       // do
System.out.println(sent.equals(List.of("rhea@tea.example")) ? "PASS" : "FAIL");   // check
```
```out
PASS
```
In a project you would use JUnit for the checks and Mockito for the fakes.
@can
- Explain each SOLID letter with your own example
- Write a thread-safe singleton and say why `volatile` matters
- Refactor an `if` chain into a strategy
@qa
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
? What is the difference between a mock and a stub?
A stub gives prepared answers. A mock also checks that it was called in the way you expected.
? What makes code hard to test?
Creating dependencies inside with `new`, static calls, hidden clocks and randomness, and methods that do many things. Pass these in instead: for time, pass a `Clock`.
