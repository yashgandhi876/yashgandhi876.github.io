= A **class** is a drawing of a house. An **object** is a house built from it. One drawing, many houses, and each house has its own furniture.

| Pillar | Plain words | In code |
|---|---|---|
| Encapsulation | Keep your things in a locked drawer; offer a counter for requests | `private` fields, public methods that check |
| Abstraction | Drive a car without knowing the engine | An interface or a simple method that hides hard work |
| Inheritance | A child gets the parent’s traits | `class Dog extends Animal` |
| Polymorphism | Say “speak” and each animal answers in its own way | One call, and the object decides what happens |

## A class that protects itself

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

void main() {
    Account a = new Account("Rhea");
    Account b = new Account("Amit");
    a.deposit(50_000);
    System.out.println(a.balance() + " " + b.balance() + " " + Account.opened());
    try {
        a.deposit(-1);
    } catch (IllegalArgumentException e) {
        System.out.println(e.getMessage());
    }
}
===
50000 0 2
Amount must be positive
```

Because `paise` is private, no other code can make the balance wrong. That is the real point of encapsulation. A setter for every field would throw it away.

## Who can see what

| Modifier | Same class | Same package | Subclass elsewhere | Everyone |
|---|---|---|---|---|
| `private` | Yes | No | No | No |
| none (package-private) | Yes | Yes | No | No |
| `protected` | Yes | Yes | Yes | No |
| `public` | Yes | Yes | Yes | Yes |

## Practice

```problem account | An account that can’t go wrong | medium
Write the class. `deposit` ignores amounts that aren’t positive. `withdraw` returns false and changes nothing if the amount isn’t positive or there is too little money.
cls: Account
op: Account(String owner)
op: void deposit(int amount)
op: boolean withdraw(int amount)
op: int balance()
op: String owner()
test: Account("Rhea"); deposit(100); withdraw(30); balance(); withdraw(100); balance() => [true, 70, false, 70]
test: Account("Amit"); deposit(-5); balance(); owner() => [0, "Amit"]
test: Account("Zoya"); deposit(10); withdraw(-10); balance(); withdraw(10); balance() => [false, 10, true, 0]
hint: Two private fields: owner and balance.
hint: In withdraw, check first. Change the balance only at the end.
after: Nobody can set the balance from outside. Every way in checks first. That is encapsulation.
java:
class Account {
  private final String owner;
  private int balance;

  Account(String owner) {
    this.owner = owner;
  }
  void deposit(int amount) {
    if (amount > 0) balance += amount;
  }
  boolean withdraw(int amount) {
    if (amount <= 0 || amount > balance) return false;
    balance -= amount;
    return true;
  }
  int balance() {
    return balance;
  }
  String owner() {
    return owner;
  }
}
```

```problem ticket | Give every ticket its number | medium
`make(n)` creates n tickets and returns their numbers. The first ticket ever has number 1, the next one 2, and so on. The start code gives every ticket the number 1. Repair it.
fn: List<Integer> make(int n)
test: 3 => [1, 2, 3]
test: 1 => [1]
test: 0 => []
hint: The start code also calls Ticket.reset(), which doesn’t exist yet. It sets the counter back to 1.
hint: The counter must belong to the class, not to each ticket: static.
after: A static field exists once for the whole class, so all tickets share the counter.
start:
class Ticket {
  private int next = 1;
  private final int number;
  Ticket() {
    number = next++;
  }
  int number() { return number; }
}

List<Integer> make(int n) {
  Ticket.reset();
  List<Integer> r = new ArrayList<>();
  for (int i = 0; i < n; i++) r.add(new Ticket().number());
  return r;
}
java:
class Ticket {
  private static int next = 1;
  private final int number;
  Ticket() {
    number = next++;
  }
  static void reset() { next = 1; }
  int number() { return number; }
}

List<Integer> make(int n) {
  Ticket.reset();
  List<Integer> r = new ArrayList<>();
  for (int i = 0; i < n; i++) r.add(new Ticket().number());
  return r;
}
```

```quiz A static method wants to read an instance field. What happens?
* The compiler refuses | Right. A static method belongs to the class. It has no object, so whose field should it read?
- It reads the field of the first object | There is no such rule. Without an object there is no field.
- It gets 0 or null | That would be a silent bug. Java stops you while compiling.
```

?* Explain the four pillars of OOP.
Encapsulation keeps data private behind methods that protect it. Abstraction shows what something does and hides how. Inheritance reuses and extends a parent class. Polymorphism lets one call behave differently for different objects. Give one example from your own project for each.

?* What does final mean on a variable, a method and a class?
A final variable is assigned once. A final method cannot be overridden. A final class cannot be extended, like `String`. A final reference can still point to an object whose contents change.

?* What is the difference between this and super?
`this` is the current object; `this(...)` calls another constructor of the same class. `super` reaches the parent’s methods and fields; `super(...)` calls the parent’s constructor.

?* What does static mean?
It belongs to the class, not to one object. There is one copy, and you can use it without an object. A static method cannot use `this` or instance fields directly.

? Can a constructor be private? Why would you do that?
Yes. It stops others from calling `new`. It is used for singletons, for classes with only static helpers, and when you offer factory methods such as `Money.of(...)`.

? What is coupling, and what is cohesion?
Coupling is how much classes depend on each other; keep it low. Cohesion is how well the parts of one class belong together; keep it high.

? What are the kinds of nested class?
Static nested (no link to an outer object), inner (holds a link to its outer object), local (inside a method) and anonymous (no name, made on the spot). Prefer static nested unless you need the outer object.

?+ When is a getter for every field a bad idea?
When it gives away the inside. If callers read the balance, calculate and set it again, the rules are spread over the whole program. Offer `deposit` and `withdraw` instead.

?+ Can you call a static method on a null reference?
Yes, `Account a = null; a.opened();` works, because the compiler uses only the type. It is confusing, so always write `Account.opened()`.
