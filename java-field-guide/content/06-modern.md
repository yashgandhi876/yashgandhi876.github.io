@chapter data | Records, enums and pattern matching | Say more with less code
Much of old Java code is boxes that only carry data. A **record** (Java 16) writes the constructor, the getters, `equals`, `hashCode` and `toString` for you.
```java One line instead of forty
record Point(int x, int y) {
    Point {                                       // runs before the fields are set
        if (x < 0 || y < 0) throw new IllegalArgumentException("No negatives");
    }
    double distance() { return Math.sqrt(x * x + y * y); }
}
---
Point p = new Point(3, 4);
System.out.println(p);
System.out.println(p.x() + " " + p.distance());
System.out.println(p.equals(new Point(3, 4)));
```
```out
Point[x=3, y=4]
3 5.0
true
```
A record is **shallowly** immutable. Its fields cannot be set again, but a list inside can still change. Copy it in the constructor: `items = List.copyOf(items);`.
@topic Enums are real classes
An **enum** is a fixed set of named objects. Each one can have fields and methods. That removes many `if` chains.
```java Each size knows its price
enum Size {
    SMALL(20), MEDIUM(30), LARGE(40);
    private final int rupees;
    Size(int rupees) { this.rupees = rupees; }
    int priceFor(int cups) { return rupees * cups; }
}
---
System.out.println(Size.LARGE.priceFor(3));
System.out.println(Size.valueOf("SMALL").ordinal());
for (Size s : Size.values()) System.out.print(s + " ");
```
```out
120
0
SMALL MEDIUM LARGE 
```
Compare enums with `==`: there is only one object for each constant. For maps and sets of enums, use `EnumMap` and `EnumSet`, which are small and fast. Never save `ordinal()` in a database, because adding a constant in the middle shifts the numbers.
@topic Switch that gives an answer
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
```
```out
Saturday Sunday Weekday
Weekend
```
@topic Sealed types and patterns
A **sealed** interface (Java 17) lists who may implement it. The compiler then knows every case. With pattern matching (Java 21) a switch can check the type and take the record apart in one step.
```java The compiler checks that you covered everything
sealed interface Shape permits Circle, Rect {}
record Circle(double r) implements Shape {}
record Rect(double w, double h) implements Shape {}

static String describe(Shape s) {
    return switch (s) {
        case Circle(double r) when r > 100 -> "huge circle";
        case Circle(double r)              -> "circle, area " + Math.round(Math.PI * r * r);
        case Rect(double w, double h)      -> "rectangle, area " + Math.round(w * h);
    };                                      // no default needed
}
---
System.out.println(describe(new Circle(2)));
System.out.println(describe(new Rect(3, 4)));
System.out.println(describe(new Circle(500)));
```
```out
circle, area 13
rectangle, area 12
huge circle
```
Add a `Triangle` later and every such switch stops compiling until you handle it. That is a gift: the compiler makes your to-do list. If you write `default`, you lose it.
@topic What came in which version
| Version | What people use from it |
|---|---|
| 8 (LTS) | Lambdas, streams, `Optional`, `java.time`, default methods |
| 9 to 11 (LTS) | `List.of`, `var`, `HttpClient`, `isBlank`, `java Main.java` |
| 12 to 17 (LTS) | Switch expressions, text blocks, records, `instanceof` patterns, sealed types |
| 18 to 21 (LTS) | Virtual threads, switch patterns, record patterns, `getFirst` and `getLast` |
| 22 to 25 (LTS) | `_` for unused variables, stream gatherers, short `main`, scoped values, no more pinning in `synchronized` |
| 26 and 27 | Small steps between LTS versions. Structured concurrency is still a preview |
A **preview** feature may still change, and needs `--enable-preview`. Do not build your product on it.
@can
- Turn a class with three fields into a record, and say what you lose
- Explain why a sealed type removes the need for `default`
- Name two features from Java 17, 21 and 25
@qa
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
