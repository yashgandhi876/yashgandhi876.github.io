= A parent can say “every payment can be paid”, and each child decides how. The caller doesn’t need to know which child it has. That is **polymorphism**, and it is the reason why inheritance and interfaces exist.

```java One call, three answers
interface Animal { String speak(); }
class Dog implements Animal { public String speak() { return "Woof"; } }
class Cat implements Animal { public String speak() { return "Meow"; } }
class Puppy extends Dog {
    @Override public String speak() { return super.speak().toLowerCase(); }    // the parent’s answer, changed
}

void main() {
    for (Animal a : List.of(new Dog(), new Cat(), new Puppy())) System.out.print(a.speak() + " ");
}
===
Woof Meow woof 
```

`extends` takes over everything from one parent class. `implements` promises to have the methods of an interface. `super` reaches the parent.

## Who answers the call?

This is the question behind many trick questions. Two different things decide:

- **The object** decides which **overridden instance method** runs. This happens while the program runs.
- **The variable’s type** decides everything else: overloads, static methods and fields. The compiler settles these.

@demo dispatch

|  | Overriding | Overloading |
|---|---|---|
| Where | Child class | Usually the same class |
| Parameters | The same | Different |
| Decided | While running, by the object | By the compiler, from declared types |
| Return type | The same or a subtype | Anything |

Always write `@Override`. If you mistype the name, the compiler tells you instead of quietly making a new method.

## In what order does a new object start?

@demo initorder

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

void main() {
    new Child();
    System.out.println("second time:");
    new Child();
}
===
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

## Interface or abstract class?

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

void main() {
    Payment p = new Upi("rhea@upi");
    p.pay(25_000);
    p.receipt();
}
===
rhea@upi paid 250 rupees
Receipt sent
```

|  | Interface | Abstract class |
|---|---|---|
| How many | A class can implement many | A class can extend one |
| Fields | Only constants | Any fields |
| Constructor | No | Yes |
| Choose it when | Different things share an ability | Close relatives share code and data |

## Prefer “has a” over “is a”

Inheritance ties a child to every detail of its parent. Often it is better to **hold** another object and use it. This is called **composition**. A `Car` has an `Engine`; it is not one.

```java Swap a part without touching the class
class Checkout {
    private final LongUnaryOperator discount;                       // has a discount rule
    Checkout(LongUnaryOperator discount) { this.discount = discount; }
    long total(long paise) { return discount.applyAsLong(paise); }
}

void main() {
    System.out.println(new Checkout(p -> p).total(1000));
    System.out.println(new Checkout(p -> p * 80 / 100).total(1000));    // festival rule, no subclass needed
}
===
1000
800
```

## Practice

```problem notify | One call for all channels | medium
Finish the classes. `sendAll` returns the answers of all channels, joined with a comma and a space. A `Mail` answers `mail: ` and the text, an `Sms` answers `sms: ` and at most the first 5 characters. A new channel must not change `sendAll`.
fn: String sendAll(String text)
test: "hi" => "mail: hi, sms: hi"
test: "tea time" => "mail: tea time, sms: tea t"
test: "" => "mail: , sms: "
hint: Both classes implement Channel. The method in the class must be public.
hint: text.substring(0, Math.min(5, text.length()))
after: sendAll knows only the interface. That is polymorphism at work.
start:
interface Channel { String send(String text); }
class Mail implements Channel {
  public String send(String text) { return "?"; }
}
class Sms implements Channel {
  public String send(String text) { return "?"; }
}

String sendAll(String text) {
  List<String> r = new ArrayList<>();
  for (Channel c : List.of(new Mail(), new Sms())) r.add(c.send(text));
  return String.join(", ", r);
}
java:
interface Channel { String send(String text); }
class Mail implements Channel {
  public String send(String text) { return "mail: " + text; }
}
class Sms implements Channel {
  public String send(String text) { return "sms: " + text.substring(0, Math.min(5, text.length())); }
}

String sendAll(String text) {
  List<String> r = new ArrayList<>();
  for (Channel c : List.of(new Mail(), new Sms())) r.add(c.send(text));
  return String.join(", ", r);
}
```

```problem shapes | An abstract parent | medium
Every `Shape` can say its area. `Square` and `Rect` calculate it. `label()` stands only once, in the parent, and gives for example `Square 9`.
fn: String label(String kind, int a, int b)
test: "square", 3, 0 => "Square 9"
test: "rect", 2, 5 => "Rect 10"
test: "square", 1, 9 => "Square 1"
hint: abstract int area(); in the parent, and a constructor that takes the name.
hint: In the child: super("Square");
after: The parent has the steps, the child fills the gap. This pattern is called template method.
start:
abstract class Shape {
  private final String name;
  Shape(String name) { this.name = name; }
  abstract int area();
  String label() { return name + " " + area(); }
}
// Square and Rect here

String label(String kind, int a, int b) {
  Shape s = kind.equals("square") ? new Square(a) : new Rect(a, b);
  return s.label();
}
java:
abstract class Shape {
  private final String name;
  Shape(String name) { this.name = name; }
  abstract int area();
  String label() { return name + " " + area(); }
}
class Square extends Shape {
  private final int side;
  Square(int side) { super("Square"); this.side = side; }
  @Override int area() { return side * side; }
}
class Rect extends Shape {
  private final int w, h;
  Rect(int w, int h) { super("Rect"); this.w = w; this.h = h; }
  @Override int area() { return w * h; }
}

String label(String kind, int a, int b) {
  Shape s = kind.equals("square") ? new Square(a) : new Rect(a, b);
  return s.label();
}
```

```quiz class Stack extends ArrayList<String>. Why is that a bad idea?
* Callers can also use add(0, …) and break the order | Right. The child gets every method of the parent, also the wrong ones. Hold a list inside instead.
- It doesn’t compile | It compiles. Java’s own old Stack class made this mistake with Vector.
- It is slower | Speed isn’t the problem here.
```

?* What is the difference between overloading and overriding?
Overloading: same name, different parameters, chosen by the compiler. Overriding: a child replaces a parent’s method with the same signature, chosen at run time by the object.

?* Abstract class or interface: when do you use which?
Use an interface for an ability that unrelated classes can share, and because a class can implement many. Use an abstract class when close relatives share fields, constructors and code. Since Java 8 interfaces can have default methods, but still no instance fields.

?* Can you override a static, private or final method?
No. A static method in the child **hides** the parent’s; the variable’s type decides which runs. A private method is not visible to the child. A final method may not be overridden, and the compiler says so.

?* Why does Java not allow a class to extend two classes?
If both parents had the same method or field, it would be unclear which one the child gets (the diamond problem). With interfaces, if two default methods clash, the compiler makes you override it. You can pick one with `A.super.hello()`.

? What is composition, and why prefer it over inheritance?
A class holds other objects and passes work to them. You can swap parts, test them alone, and the class does not break when a parent’s inner details change.

? What is a covariant return type?
An overriding method may return a more specific type. If the parent returns `Animal`, the child may return `Dog`.

?* What is polymorphism? Give an example.
One call, many behaviours. `for (Channel c : channels) c.send(text)` works for mail, SMS and every channel you add later. The object decides at run time which method runs.

?* What can an interface contain today?
Abstract methods, default methods with a body, static methods, private methods (since Java 9) and constants. No instance fields and no constructor.

? What does @Override do?
It asks the compiler to check that you really override something. A typo in the name then becomes an error, not a second method.

?+ Two interfaces have the same default method. What happens?
A class that implements both must override it, or it doesn’t compile. Inside you can choose one with `A.super.hello()`.

?+ What is the Liskov substitution principle?
Wherever the parent works, every child must work too. A `ReadOnlyList` that throws in `add` breaks it, because callers of a list expect that `add` works.
