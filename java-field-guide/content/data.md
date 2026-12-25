= Much of old Java code is boxes that only carry data. A **record** (Java 16) writes the constructor, the getters, `equals`, `hashCode` and `toString` for you.

```java One line instead of forty
record Point(int x, int y) {
    Point {                                       // runs before the fields are set
        if (x < 0 || y < 0) throw new IllegalArgumentException("No negatives");
    }
    double distance() { return Math.sqrt(x * x + y * y); }
}

void main() {
    Point p = new Point(3, 4);
    System.out.println(p);
    System.out.println(p.x() + " " + p.distance());
    System.out.println(p.equals(new Point(3, 4)));
}
===
Point[x=3, y=4]
3 5.0
true
```

A record is **shallowly** immutable. Its fields cannot be set again, but a list inside can still change. Copy it in the constructor: `items = List.copyOf(items);`.

## Enums are real classes

An **enum** is a fixed set of named objects. Each one can have fields and methods. That removes many `if` chains.

```java Each size knows its price
enum Size {
    SMALL(20), MEDIUM(30), LARGE(40);
    private final int rupees;
    Size(int rupees) { this.rupees = rupees; }
    int priceFor(int cups) { return rupees * cups; }
}

void main() {
    System.out.println(Size.LARGE.priceFor(3));
    System.out.println(Size.valueOf("SMALL").ordinal());
    for (Size s : Size.values()) System.out.print(s + " ");
}
===
120
0
SMALL MEDIUM LARGE 
```

Compare enums with `==`: there is only one object for each constant. For maps and sets of enums, use `EnumMap` and `EnumSet`, which are small and fast. Never save `ordinal()` in a database, because adding a constant in the middle shifts the numbers.

## Switch that gives an answer

The arrow form (Java 14) has no fall-through and returns a value.

```java Old and new switch
int day = 6;
switch (day) {
    case 6: System.out.print("Saturday ");       // no break, so it keeps falling
    case 7: System.out.print("Sunday ");
    default: System.out.println("Weekday");
}
String kind = switch (day) {
    case 6, 7 -> "Weekend";
    default -> "Weekday";
};
System.out.println(kind);
===
Saturday Sunday Weekday
Weekend
```

## Sealed types and patterns

A **sealed** interface (Java 17) lists who may implement it. The compiler then knows every case. With pattern matching (Java 21) a switch can check the type and take the record apart in one step.

```java The compiler checks that you covered everything
sealed interface Shape permits Circle, Rect {}
record Circle(double r) implements Shape {}
record Rect(double w, double h) implements Shape {}

String describe(Shape s) {
    return switch (s) {
        case Circle(double r) when r > 100 -> "huge circle";
        case Circle(double r)              -> "circle, area " + Math.round(Math.PI * r * r);
        case Rect(double w, double h)      -> "rectangle, area " + Math.round(w * h);
    };                                      // no default needed
}

void main() {
    System.out.println(describe(new Circle(2)));
    System.out.println(describe(new Rect(3, 4)));
    System.out.println(describe(new Circle(500)));
}
===
circle, area 13
rectangle, area 12
huge circle
```

Add a `Triangle` later and every such switch stops compiling until you handle it. That is a gift: the compiler makes your to-do list. If you write `default`, you lose it.

## What came in which version

| Version | What people use from it |
|---|---|
| 8 (LTS) | Lambdas, streams, `Optional`, `java.time`, default methods |
| 9 to 11 (LTS) | `List.of`, `var`, `HttpClient`, `isBlank`, `java Main.java` |
| 12 to 17 (LTS) | Switch expressions, text blocks, records, `instanceof` patterns, sealed types |
| 18 to 21 (LTS) | Virtual threads, switch patterns, record patterns, `getFirst` and `getLast` |
| 22 to 25 (LTS) | `_` for unused variables, stream gatherers, short `main`, scoped values, no more pinning in `synchronized` |
| 26 and 27 | Small steps between LTS versions. Structured concurrency is still a preview |

A **preview** feature may still change, and needs `--enable-preview`. Do not build your product on it.

## Practice

```problem money | A record that checks itself | easy
Write a record `Price` with `int rupees` and `int paise`. Paise from 0 to 99 are allowed, and rupees may not be negative. Otherwise throw an `IllegalArgumentException`. Then `price(5, 50)` gives the text `Price[rupees=5, paise=50]`, and wrong values give `wrong`.
fn: String price(int rupees, int paise)
test: 5, 50 => "Price[rupees=5, paise=50]"
test: 0, 0 => "Price[rupees=0, paise=0]"
test: 5, 100 => "wrong"
test: -1, 0 => "wrong"
hint: The check goes into the compact constructor: Price { … }
hint: Records already have a good toString().
after: No wrong price can ever exist, because every way to make one goes through the check.
start:
// write the record here

String price(int rupees, int paise) {
  try {
    return new Price(rupees, paise).toString();
  } catch (IllegalArgumentException e) {
    return "wrong";
  }
}
java:
record Price(int rupees, int paise) {
  Price {
    if (rupees < 0 || paise < 0 || paise > 99) throw new IllegalArgumentException("Not a price");
  }
}

String price(int rupees, int paise) {
  try {
    return new Price(rupees, paise).toString();
  } catch (IllegalArgumentException e) {
    return "wrong";
  }
}
```

```problem light | Traffic light | easy
Make an enum `Light` with `RED`, `GREEN` and `YELLOW`, and a method `next()`. After red comes green, then yellow, then red again. `after(start, steps)` returns the name after so many steps.
fn: String after(String start, int steps)
test: "RED", 1 => "GREEN"
test: "GREEN", 1 => "YELLOW"
test: "YELLOW", 1 => "RED"
test: "RED", 7 => "GREEN"
hint: Light.valueOf("RED") gives the constant for a text.
hint: In next(): switch (this) { case RED -> GREEN; … }
after: The switch needs no default, because the compiler knows all three lights.
java:
enum Light {
  RED, GREEN, YELLOW;
  Light next() {
    return switch (this) {
      case RED -> GREEN;
      case GREEN -> YELLOW;
      case YELLOW -> RED;
    };
  }
}

String after(String start, int steps) {
  Light light = Light.valueOf(start);
  for (int i = 0; i < steps; i++) light = light.next();
  return light.name();
}
```

```problem parcel | Three kinds of delivery | medium
Finish `cost`. A `Letter` costs 10. A `Box` costs 20 per kilo, and 50 more if it is heavier than 10 kilos. A `Pickup` costs nothing. Use a switch with patterns.
fn: int price(String kind, int kilos)
test: "letter", 0 => 10
test: "box", 3 => 60
test: "box", 11 => 270
test: "pickup", 5 => 0
hint: case Box(int kilos) when kilos > 10 -> …
hint: The case with when must stand before the general case.
after: Because Parcel is sealed, a new kind of parcel would stop this switch from compiling until you handle it.
start:
sealed interface Parcel permits Letter, Box, Pickup {}
record Letter() implements Parcel {}
record Box(int kilos) implements Parcel {}
record Pickup() implements Parcel {}

int cost(Parcel p) {
  return 0; // your switch
}

int price(String kind, int kilos) {
  return cost(kind.equals("letter") ? new Letter() : kind.equals("box") ? new Box(kilos) : new Pickup());
}
java:
sealed interface Parcel permits Letter, Box, Pickup {}
record Letter() implements Parcel {}
record Box(int kilos) implements Parcel {}
record Pickup() implements Parcel {}

int cost(Parcel p) {
  return switch (p) {
    case Letter l -> 10;
    case Box(int kilos) when kilos > 10 -> kilos * 20 + 50;
    case Box(int kilos) -> kilos * 20;
    case Pickup x -> 0;
  };
}

int price(String kind, int kilos) {
  return cost(kind.equals("letter") ? new Letter() : kind.equals("box") ? new Box(kilos) : new Pickup());
}
```

?* What is a record? When would you not use one?
A short way to write an immutable data class. Do not use one when the object must change, must extend a class, or must hide its fields. JPA entities are a common example: they need a no-argument constructor and changeable fields.

?* What is an enum? Can it have methods and constructors?
A class with a fixed set of instances. Yes: fields, methods, constructors (always private) and even a different method body for each constant. It can implement interfaces but cannot extend a class.

?* What are sealed classes?
Classes or interfaces that name which types may extend them, using `permits`. Each child must be `final`, `sealed` or `non-sealed`. They model a closed list of choices, and make a switch complete without `default`.

?* What is new in Java 17 and 21?
17 brought sealed types, and it was the first LTS with records, text blocks and `instanceof` patterns. 21 brought virtual threads, pattern matching for switch, record patterns and sequenced collections. Say which one you have really used.

? What is pattern matching for instanceof?
`if (o instanceof String s)` checks the type and gives you the variable `s` in one step, so no cast is needed.

? What is a compact constructor?
A record constructor without a parameter list. You check or tidy the values there; the fields are set for you at the end.

? Why is an enum a good singleton?
The JVM creates each constant exactly once, safely with threads, and neither serialization nor reflection can make a second one.

? What does yield do?
It returns a value from a block inside a switch expression: `case 1 -> { log(); yield "one"; }`.

? What is a preview feature?
A finished but not yet permanent feature, released to collect opinions. It is off by default and may change or disappear in the next version.
