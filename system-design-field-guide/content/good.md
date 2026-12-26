= You want to change the bulb of a lamp. In a good lamp you unscrew it. In a bad one you have to open the wall, because the bulb is soldered to the cable. Both give light today. The difference shows on the day something has to change. That is all “good design” means.

## Two words for everything

**Cohesion**: things inside one class belong together. You want a lot of it. A kitchen drawer with only cutlery.

**Coupling**: how much one class has to know about another. You want little of it. The lamp knows only the socket.

| | High cohesion, low coupling | The opposite |
|---|---|---|
| A small wish | one class changes | seven files change |
| Read it | the name says it all | “… and it also does …” |
| Test it | create, call, compare | first build half the system |

The famous five SOLID rules are ways to get there. They are explained in the [Java guide](../java-field-guide/design.html). Here are the ideas that people forget besides them.

## Tell, don't ask

Don't take the data out of an object, decide, and put it back. Tell the object what you want.

```java First ask, then tell
class Account {
  private int balance;
  Account(int start) { balance = start; }
  int getBalance() { return balance; }
  void setBalance(int b) { balance = b; }
  // better: the rule lives where the data lives
  boolean withdraw(int amount) {
    if (amount <= 0 || amount > balance) return false;
    balance -= amount;
    return true;
  }
}

void main() {
  Account a = new Account(100);
  // ask: every caller must know the rule. This one forgot it.
  a.setBalance(a.getBalance() - 150);
  System.out.println("asked: " + a.getBalance());

  Account b = new Account(100);
  System.out.println("told: " + b.withdraw(150) + ", still " + b.getBalance());
}
===
asked: -50
told: false, still 100
```

If you write `getX()`, then an `if`, then `setX()`, the `if` is in the wrong class.

## Talk only to your friends

`order.getCustomer().getAddress().getCity().getZip()` knows four classes. If one of them changes, this line breaks. Better: `order.deliveryZip()`. This is the **law of Demeter**: only talk to your direct neighbours, and don't reach through them.

## Has a, rather than is a

Inheritance looks handy: `Robot extends Dog`, because both walk. Then comes a robot on wheels. And a dog that barks but is a toy. Soon you have `BarkingWheeledToyRobot`.

**Composition over inheritance**: build things from exchangeable parts.

```java Parts instead of a family tree
interface Moves { String move(); }
interface Speaks { String speak(); }

record Toy(String name, Moves legs, Speaks voice) {
  String play() { return name + " " + legs.move() + " and " + voice.speak(); }
}

void main() {
  Moves walk = () -> "walks", roll = () -> "rolls";
  Speaks bark = () -> "barks", beep = () -> "beeps";
  System.out.println(new Toy("Rex", walk, bark).play());
  System.out.println(new Toy("R2", roll, beep).play());
  System.out.println(new Toy("RoboDog", roll, bark).play());
}
===
Rex walks and barks
R2 rolls and beeps
RoboDog rolls and barks
```

Two ways to move and two voices make four toys, with four small pieces. With inheritance you need a class for each combination. Take inheritance only if the child is **really always** a kind of the parent.

## Three short words, and where they go wrong

| Word | Means | Taken too far |
|---|---|---|
| **DRY** | don't repeat yourself: each **rule** lives in one place | two things that look alike by chance are glued together, and later need twelve `if`s |
| **KISS** | keep it simple | “simple” becomes “everything in one method” |
| **YAGNI** | you aren't gonna need it: don't build for a maybe | needed borders are left out as well |

> Two equal lines are fine. Three times the same **rule** is a class or a method. Wait for the third time. Then you know what is really common.

## Smells

You can't always say at once what is wrong. But you can smell it.

```sort smell | What is the name of the smell?
A class with 60 methods and the name `OrderManager` => God class | It knows and does everything. Cut it by responsibility.
`send(true, false, true, null)` => Boolean trap | Nobody can read what is meant. Use an enum, a builder or separate methods.
The same `switch (type)` in seven places => Missing polymorphism | A new type means seven changes. Let each type be a class.
A phone number is a `String` everywhere, checked in nine places => Primitive obsession | A small class `PhoneNumber` checks once, when it is made.
A method that uses only getters of another class => Feature envy | It wants to live over there. Move it.
```

## Make wrong states impossible

The best check is the one that you don't need. If a `Seat` can only be created by a `Hall`, there is no seat without a hall. If `Money` holds amount **and** currency, nobody adds rupees to dollars by mistake.

```problem money | Money that can't be mixed up | medium
Finish the record `Money`. A negative amount throws an `IllegalArgumentException`. `plus` adds two amounts of the same currency. For different ones it throws an `IllegalArgumentException` too. The method `sum` below shows how it is used.
fn: String sum(List<String> parts)
test: ["100 INR", "50 INR"] => "150 INR"
test: ["100 INR", "5 USD"] => "not possible"
test: ["100 INR", "-5 INR"] => "not possible"
test: ["7 EUR"] => "7 EUR"
hint: In a record you can write a compact constructor: Money { if (…) throw …; }
hint: plus returns a new Money. Nothing is changed.
after: Now the check stands in one place, and no part of the program can get around it.
start:
record Money(int amount, String currency) {
  Money plus(Money other) { return new Money(amount + other.amount, currency); }
}

String sum(List<String> parts) {
  try {
    Money total = null;
    for (String p : parts) {
      String[] a = p.split(" ");
      Money m = new Money(Integer.parseInt(a[0]), a[1]);
      total = total == null ? m : total.plus(m);
    }
    return total.amount() + " " + total.currency();
  } catch (IllegalArgumentException e) { return "not possible"; }
}
java:
record Money(int amount, String currency) {
  Money {
    if (amount < 0) throw new IllegalArgumentException("negative");
  }
  Money plus(Money other) {
    if (!currency.equals(other.currency)) throw new IllegalArgumentException("different currencies");
    return new Money(amount + other.amount, currency);
  }
}

String sum(List<String> parts) {
  try {
    Money total = null;
    for (String p : parts) {
      String[] a = p.split(" ");
      Money m = new Money(Integer.parseInt(a[0]), a[1]);
      total = total == null ? m : total.plus(m);
    }
    return total.amount() + " " + total.currency();
  } catch (IllegalArgumentException e) { return "not possible"; }
}
```

## Repair it

```problem polite | From getters to a method | medium
`checkout` does everything itself, and `Cart` is only a bag of data. Move the rules into `Cart`, so that `checkout` only says `cart.add(…)` and `cart.total()`. The rules: from 3 pieces of the same thing on, that line costs 10% less. The result is in whole rupees, cut off. An amount of 0 or less is ignored.
fn: int checkout(int[] prices, int[] counts)
test: [100, 50], [1, 2] => 200
test: [100], [3] => 270
test: [100, 10], [0, 1] => 10
test: [99, 5], [3, 3] => 280
hint: Cart can have an inner record Line(int price, int count) with a method cost().
hint: Work in tenths or percent: price * count * 90 / 100. Cut off only at the end: add up hundredths first.
after: The discount now belongs to the line, the sum to the cart. The next rule has an obvious place.
start:
class Cart {
  List<int[]> lines = new ArrayList<>();
}

int checkout(int[] prices, int[] counts) {
  Cart cart = new Cart();
  // use cart.add(price, count) and cart.total()
  return 0;
}
java:
class Cart {
  private record Line(int price, int count) {
    int hundredths() { return price * count * (count >= 3 ? 90 : 100); }
  }
  private final List<Line> lines = new ArrayList<>();
  void add(int price, int count) {
    if (count > 0) lines.add(new Line(price, count));
  }
  int total() {
    int sum = 0;
    for (Line l : lines) sum += l.hundredths();
    return sum / 100;
  }
}

int checkout(int[] prices, int[] counts) {
  Cart cart = new Cart();
  for (int i = 0; i < prices.length; i++) cart.add(prices[i], counts[i]);
  return cart.total();
}
```

```quiz Two classes both have a method with the same five lines: one calculates the age of a user, one the age of a machine. A colleague wants a common parent class `HasAge`. Good?
- Yes, DRY demands it | DRY is about knowledge in one place. A helper does that without a family tree.
- Yes, inheritance is always better than copying | It is the strongest coupling there is.
* Better a small helper method, or leave it | A user and a machine have nothing in common. A shared parent would tie them together for ever.
```

?* What are cohesion and coupling?
Cohesion: how well the things inside a class belong together, high is good. Coupling: how much classes depend on each other, low is good. Together they decide how many places I have to touch for one change.

?* Why prefer composition over inheritance?
Inheritance ties the child to all details of the parent, can't be changed while running, and combinations need more and more classes. With composition I put exchangeable parts together. I use inheritance only for a real “is a” that holds in every case.

?* What is the law of Demeter?
Talk only to direct neighbours. No chains such as `a.getB().getC().doIt()`, because then I depend on the inside of B too.

? What does “tell, don't ask” mean?
Give the order to the object that has the data, instead of fetching the data and deciding outside. So a rule stands in one place and can't be forgotten.

? What is a code smell? Name some.
A sign that something may be wrong in the design: god class, long method, the same switch in many places, long lists of parameters, primitive values where a small class belongs, a method that only uses another class.

? When is repeating code better?
When two places are only alike by chance and will change for different reasons. A wrong abstraction costs more than two copies.

?+ How do you improve old code without breaking it?
First tests that hold on to today's behaviour. Then small steps, each with green tests: rename, extract, move. Never new features and rebuilding in the same step.

?+ How do you know that a design is over-engineered?
Interfaces with a single implementation, layers that only pass on, settings nobody uses, and a simple wish that needs many files. I ask: which change is made easier by this? If nobody can name one, it goes.
