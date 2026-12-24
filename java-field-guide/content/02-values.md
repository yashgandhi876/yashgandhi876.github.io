@chapter values | Values and references | The idea that explains half of Java’s surprises
A variable is a small box. For a **primitive** such as `int`, the value itself is in the box. For an object, the box holds a **reference**: a note that says where the object lives, like a house address on paper.
Copying the note does not copy the house. Two notes can lead to the same house.
@demo memory
@topic The eight primitives
| Type | Size | Holds | Example |
|---|---|---|---|
| `byte` | 8 bits | −128 to 127 | file data |
| `short` | 16 bits | about ±32 thousand | rarely used |
| `int` | 32 bits | about ±2.1 billion | the usual whole number |
| `long` | 64 bits | about ±9.2 quintillion | ids, milliseconds: `5L` |
| `float` | 32 bits | about 7 digits | graphics: `1.5f` |
| `double` | 64 bits | about 15 digits | the usual decimal number |
| `char` | 16 bits | one UTF-16 unit | `'A'` |
| `boolean` | not fixed | `true` or `false` | conditions |
Everything else is a reference type: `String`, arrays, `Integer`, your own classes. Only references can be `null`.
@topic Java always passes by value
When you call a method, Java copies what is in the box. For an object, the copy is a copy of the address. So the method can change the object you both point to, but it cannot make your variable point somewhere else.
```java Three calls, three results
class Cup { int tea = 1; }

static void addOne(int n)    { n = n + 1; }
static void fill(Cup c)      { c.tea = 10; }
static void replace(Cup c)   { c = new Cup(); c.tea = 99; }
---
int n = 5;
addOne(n);
System.out.println(n);          // the method changed its own copy

Cup cup = new Cup();
fill(cup);
System.out.println(cup.tea);    // same cup, so we see the change
replace(cup);
System.out.println(cup.tea);    // only the method's note changed
```
```out
5
10
10
```
> If anyone says “objects are passed by reference in Java”, the `replace` example proves them wrong. It is the address that is passed, by value.
@topic Numbers that surprise people
```java Overflow, division and decimals
int max = Integer.MAX_VALUE;
System.out.println(max + 1);              // wraps around, no error
System.out.println(7 / 2);                // whole numbers drop the rest
System.out.println(7 / 2.0);
System.out.println(-7 % 3);               // the sign follows the left number
System.out.println(0.1 + 0.2);            // binary cannot store 0.1 exactly
System.out.println(1.0 / 0);              // decimals give Infinity; 1 / 0 throws
```
```out
-2147483648
3
3.5
-1
0.30000000000000004
Infinity
```
Use `Math.addExact(a, b)` when an overflow must be an error. For money, use `BigDecimal` made from a **string**, or keep whole paise in a `long`.
```java Money done right
import java.math.BigDecimal;
System.out.println(new BigDecimal(0.1).equals(new BigDecimal("0.1")));   // from a double: already wrong
BigDecimal total = new BigDecimal("0.10").add(new BigDecimal("0.20"));
System.out.println(total);
System.out.println(total.equals(new BigDecimal("0.3")));                 // equals also compares 0.30 with 0.3
System.out.println(total.compareTo(new BigDecimal("0.3")) == 0);         // compareTo compares only the value
```
```out
false
0.30
false
true
```
@topic Wrappers and boxing
Collections hold objects, not primitives, so each primitive has a **wrapper**: `int` has `Integer`. Java converts for you. That is **autoboxing**, and the way back is **unboxing**.
```java Two traps with Integer
Integer a = 127, b = 127, c = 128, d = 128;
System.out.println(a == b);        // small values come from a shared cache
System.out.println(c == d);        // two different objects
System.out.println(c.equals(d));   // the right way

Integer missing = null;
try {
    int n = missing;               // unboxing null
} catch (NullPointerException e) {
    System.out.println("NullPointerException");
}
```
```out
true
false
true
NullPointerException
```
Java keeps one shared `Integer` for each value from −128 to 127. Outside that range you normally get a new object, so `==` compares addresses and fails.
@topic Widening, casting and var
Going from a small box to a bigger box is automatic: `int` to `long` to `double`. Going back can lose data, so Java asks you to write a **cast**.
```java Casting cuts, it does not round
double price = 99.99;
System.out.println((int) price);
System.out.println(Math.round(price));
System.out.println((byte) 200);        // too big for a byte, so it wraps
char letter = 'A';
System.out.println(letter + 1);        // char becomes int in maths
System.out.println((char) (letter + 1));
byte small = 10;
small += 5;                            // fine: += casts for you
System.out.println(small);
```
```out
99
100
-56
66
B
15
```
`var` lets the compiler work out the type: `var names = new ArrayList<String>()`. The type is still fixed forever. It works only for local variables that have a starting value.
@can
- Draw the stack and the heap for `Cup b = a`
- Prove with code that Java passes by value
- Explain why `128 == 128` is false for two `Integer` objects
- Say how you would store money
@qa
?* Is Java pass by value or pass by reference?
Always pass by value. For objects, the value copied is the reference. A method can change the object’s contents, but assigning a new object to its parameter does not affect the caller.
?* What is the difference between int and Integer?
`int` is a primitive: it holds the number, cannot be null, and defaults to 0 in fields. `Integer` is an object around an int: it can be null and works in collections. Compare `Integer` values with `equals`.
?* What are autoboxing and unboxing? What can go wrong?
Automatic conversion between a primitive and its wrapper. Unboxing `null` throws a NullPointerException, `==` compares references, and boxing in a big loop creates many objects.
?* Why does 127 == 127 give true but 128 == 128 give false with Integer?
`Integer.valueOf` returns shared objects for −128 to 127. Bigger values usually get new objects, and `==` checks whether both sides are the same object.
?* Why should you not use double for money?
It stores binary fractions, so 0.1 is only approximate and small errors add up. Use `BigDecimal` with string values, or whole paise or cents in a `long`.
?* What are the default values of variables?
Fields get defaults: 0, 0.0, false, `'\u0000'` or null. Local variables get none, and the compiler refuses to let you read one before you set it.
? What happens when an int overflows?
It wraps from the biggest value to the smallest, silently. Use `long`, or `Math.addExact`, which throws `ArithmeticException`.
? What is the difference between & and && ?
`&&` stops as soon as the left side decides the answer. `&` always evaluates both sides; on whole numbers it works bit by bit.
? What is the difference between i++ and ++i?
Both add one to `i`. `i++` gives back the old value, `++i` gives back the new one.
? Is var dynamic typing?
No. The compiler picks the type once, from the starting value. After that it is as fixed as if you had written it.
