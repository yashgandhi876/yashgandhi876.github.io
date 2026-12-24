@chapter oop | Classes and objects | The four pillars, without the textbook voice
A **class** is a drawing of a house. An **object** is a house built from it. One drawing, many houses, and each house has its own furniture.
| Pillar | Plain words | In code |
|---|---|---|
| Encapsulation | Keep your things in a locked drawer; offer a counter for requests | `private` fields, public methods that check |
| Abstraction | Drive a car without knowing the engine | An interface or a simple method that hides hard work |
| Inheritance | A child gets the parent’s traits | `class Dog extends Animal` |
| Polymorphism | Say “speak” and each animal answers in its own way | One call, and the object decides what happens |
@topic A class that protects itself
```java Account.java
class Account {
    private static int opened = 0;      // one box shared by all accounts
    private final String owner;         // set once, never changes
    private long paise;                 // only this class can touch it

    Account(String owner) {
        this.owner = owner;
        opened++;
    }
    void deposit(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be positive");
        paise += amount;
    }
    long balance()       { return paise; }
    static int opened()  { return opened; }
}
---
Account a = new Account("Rhea");
Account b = new Account("Amit");
a.deposit(50_000);
System.out.println(a.balance() + " " + b.balance() + " " + Account.opened());
try {
    a.deposit(-1);
} catch (IllegalArgumentException e) {
    System.out.println(e.getMessage());
}
```
```out
50000 0 2
Amount must be positive
```
Because `paise` is private, no other code can make the balance wrong. That is the real point of encapsulation. A setter for every field would throw it away.
@topic Who can see what
| Modifier | Same class | Same package | Subclass elsewhere | Everyone |
|---|---|---|---|---|
| `private` | Yes | No | No | No |
| none (package-private) | Yes | Yes | No | No |
| `protected` | Yes | Yes | Yes | No |
| `public` | Yes | Yes | Yes | Yes |
@topic Who answers the call?
This is the question behind many trick questions. Two different things decide:
- **The object** decides which **overridden instance method** runs. This happens while the program runs.
- **The variable’s type** decides everything else: overloads, static methods and fields. The compiler settles these.
@demo dispatch
| | Overriding | Overloading |
|---|---|---|
| Where | Child class | Usually the same class |
| Parameters | The same | Different |
| Decided | While running, by the object | By the compiler, from declared types |
| Return type | The same or a subtype | Anything |
Always write `@Override`. If you mistype the name, the compiler tells you instead of quietly making a new method.
@topic In what order does a new object start?
```java Parent first, then child
class Parent {
    static { System.out.println("1 parent static"); }
    { System.out.println("3 parent block"); }
    Parent() { System.out.println("4 parent constructor"); }
}
class Child extends Parent {
    static { System.out.println("2 child static"); }
    { System.out.println("5 child block"); }
    Child() { System.out.println("6 child constructor"); }
}
---
new Child();
System.out.println("second time:");
new Child();
```
```out
1 parent static
2 child static
3 parent block
4 parent constructor
5 child block
6 child constructor
second time:
3 parent block
4 parent constructor
5 child block
6 child constructor
```
Static parts run once, when the class is first used. The rest runs for every object.
> Never call a method that a child can override from a constructor. The child’s fields are not set yet, so it sees 0 and null.
@topic Interface or abstract class?
An **interface** says what something can do. An **abstract class** is a half-built class that shares code and fields with its children.
```java Both together
interface Payment {
    void pay(long paise);
    default void receipt() { System.out.println("Receipt sent"); }     // Java 8
}
abstract class Online implements Payment {
    private final String id;                    // state: an interface cannot have this
    Online(String id) { this.id = id; }
    String id() { return id; }
}
class Upi extends Online {
    Upi(String id) { super(id); }
    @Override public void pay(long paise) { System.out.println(id() + " paid " + paise / 100 + " rupees"); }
}
---
Payment p = new Upi("rhea@upi");
p.pay(25_000);
p.receipt();
```
```out
rhea@upi paid 250 rupees
Receipt sent
```
| | Interface | Abstract class |
|---|---|---|
| How many | A class can implement many | A class can extend one |
| Fields | Only constants | Any fields |
| Constructor | No | Yes |
| Choose it when | Different things share an ability | Close relatives share code and data |
@topic Prefer “has a” over “is a”
Inheritance ties a child to every detail of its parent. Often it is better to **hold** another object and use it. This is called **composition**. A `Car` has an `Engine`; it is not one.
```java Swap a part without touching the class
import java.util.function.LongUnaryOperator;
class Checkout {
    private final LongUnaryOperator discount;                       // has a discount rule
    Checkout(LongUnaryOperator discount) { this.discount = discount; }
    long total(long paise) { return discount.applyAsLong(paise); }
}
---
System.out.println(new Checkout(p -> p).total(1000));
System.out.println(new Checkout(p -> p * 80 / 100).total(1000));    // festival rule, no subclass needed
```
```out
1000
800
```
@can
- Explain each pillar with one example that is not an animal
- Predict which method runs when the variable type and the object type differ
- Give the start-up order of static blocks, instance blocks and constructors
- Choose between an interface and an abstract class, and defend it
@qa
?* Explain the four pillars of OOP.
Encapsulation keeps data private behind methods that protect it. Abstraction shows what something does and hides how. Inheritance reuses and extends a parent class. Polymorphism lets one call behave differently for different objects. Give one example from your own project for each.
?* What is the difference between overloading and overriding?
Overloading: same name, different parameters, chosen by the compiler. Overriding: a child replaces a parent’s method with the same signature, chosen at run time by the object.
?* Abstract class or interface: when do you use which?
Use an interface for an ability that unrelated classes can share, and because a class can implement many. Use an abstract class when close relatives share fields, constructors and code. Since Java 8 interfaces can have default methods, but still no instance fields.
?* Can you override a static, private or final method?
No. A static method in the child **hides** the parent’s; the variable’s type decides which runs. A private method is not visible to the child. A final method may not be overridden, and the compiler says so.
?* Why does Java not allow a class to extend two classes?
If both parents had the same method or field, it would be unclear which one the child gets (the diamond problem). With interfaces, if two default methods clash, the compiler makes you override it. You can pick one with `A.super.hello()`.
?* What does final mean on a variable, a method and a class?
A final variable is assigned once. A final method cannot be overridden. A final class cannot be extended, like `String`. A final reference can still point to an object whose contents change.
?* What is the difference between this and super?
`this` is the current object; `this(...)` calls another constructor of the same class. `super` reaches the parent’s methods and fields; `super(...)` calls the parent’s constructor.
?* What does static mean?
It belongs to the class, not to one object. There is one copy, and you can use it without an object. A static method cannot use `this` or instance fields directly.
? What is composition, and why prefer it over inheritance?
A class holds other objects and passes work to them. You can swap parts, test them alone, and the class does not break when a parent’s inner details change.
? What is a covariant return type?
An overriding method may return a more specific type. If the parent returns `Animal`, the child may return `Dog`.
? Can a constructor be private? Why would you do that?
Yes. It stops others from calling `new`. It is used for singletons, for classes with only static helpers, and when you offer factory methods such as `Money.of(...)`.
? What is coupling, and what is cohesion?
Coupling is how much classes depend on each other; keep it low. Cohesion is how well the parts of one class belong together; keep it high.
? What are the kinds of nested class?
Static nested (no link to an outer object), inner (holds a link to its outer object), local (inside a method) and anonymous (no name, made on the spot). Prefer static nested unless you need the outer object.
