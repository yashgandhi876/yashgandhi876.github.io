= A variable is a small box. For a **primitive** such as `int`, the value itself is in the box. For an object, the box holds a **reference**: a note that says where the object lives, like a house address on paper.

Copying the note does not copy the house. Two notes can lead to the same house.

@demo memory

## The eight primitives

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

## Java always passes by value

When you call a method, Java copies what is in the box. For an object, the copy is a copy of the address. So the method can change the object you both point to, but it cannot make your variable point somewhere else.

```java Three calls, three results
class Cup { int tea = 1; }

void addOne(int n)    { n = n + 1; }
void fill(Cup c)      { c.tea = 10; }
void replace(Cup c)   { c = new Cup(); c.tea = 99; }

void main() {
    int n = 5;
    addOne(n);
    System.out.println(n);          // the method changed its own copy

    Cup cup = new Cup();
    fill(cup);
    System.out.println(cup.tea);    // same cup, so we see the change
    replace(cup);
    System.out.println(cup.tea);    // only the method's note changed
}
===
5
10
10
```

> If anyone says “objects are passed by reference in Java”, the `replace` example proves them wrong. It is the address that is passed, by value.

## Numbers that surprise people

```java Overflow, division and decimals
int max = Integer.MAX_VALUE;
System.out.println(max + 1);              // wraps around, no error
System.out.println(7 / 2);                // whole numbers drop the rest
System.out.println(7 / 2.0);
System.out.println(-7 % 3);               // the sign follows the left number
System.out.println(0.1 + 0.2);            // binary cannot store 0.1 exactly
System.out.println(1.0 / 0);              // decimals give Infinity; 1 / 0 throws
===
-2147483648
3
3.5
-1
0.30000000000000004
Infinity
```

Use `Math.addExact(a, b)` when an overflow must be an error. For money, use `BigDecimal` made from a **string**, or keep whole paise in a `long`.

@demo money

```java Money done right
System.out.println(new BigDecimal(0.1).equals(new BigDecimal("0.1")));   // from a double: already wrong
BigDecimal total = new BigDecimal("0.10").add(new BigDecimal("0.20"));
System.out.println(total);
System.out.println(total.equals(new BigDecimal("0.3")));                 // equals also compares 0.30 with 0.3
System.out.println(total.compareTo(new BigDecimal("0.3")) == 0);         // compareTo compares only the value
===
false
0.30
false
true
```

## Wrappers and boxing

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
===
true
false
true
NullPointerException
```

Java keeps one shared `Integer` for each value from −128 to 127. Outside that range you normally get a new object, so `==` compares addresses and fails.

## Widening, casting and var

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
===
99
100
-56
66
B
15
```

`var` lets the compiler work out the type: `var names = new ArrayList<String>()`. The type is still fixed forever. It works only for local variables that have a starting value.

## Practice

```problem same | Are the two numbers the same? | easy
Two boxed numbers may be null. Return true if both hold the same value, or if both are null. `==` would be wrong here.
fn: boolean same(Integer a, Integer b)
test: 5, 5 => true
test: 1000, 1000 => true
test: 1000, 1001 => false
test: null, 3 => false
test: null, null => true
hint: a.equals(b) throws an exception if a is null.
hint: Objects.equals(a, b) looks at null first.
after: Objects.equals handles null on both sides.
java:
boolean same(Integer a, Integer b) {
  return Objects.equals(a, b);
}
```

```problem bill | Add up a bill | medium
The prices are texts such as `19.90`. Return the exact sum as text. With `double`, three times 0.10 would already be wrong.
fn: String bill(List<String> prices)
test: ["0.10", "0.10", "0.10"] => "0.30"
test: ["19.90", "5.05"] => "24.95"
test: [] => "0"
hint: Start with BigDecimal.ZERO.
hint: add gives back a new object. Keep it: sum = sum.add(…).
after: BigDecimal never changes. That is why you must keep the result of add.
java:
String bill(List<String> prices) {
  BigDecimal sum = BigDecimal.ZERO;
  for (String p : prices) sum = sum.add(new BigDecimal(p));
  return sum.toString();
}
```

```problem safeadd | Notice the overflow | medium
Return `a + b`. If the result doesn’t fit in an int, return the biggest int, or the smallest one if both numbers are negative.
fn: int add(int a, int b)
test: 2, 3 => 5
test: 2147483647, 1 => 2147483647
test: -2147483648, -5 => -2147483648
test: -7, 7 => 0
hint: Calculate in a bigger box: (long) a + b.
hint: Then compare with Integer.MAX_VALUE and Integer.MIN_VALUE.
after: The cast must stand before the sum. (long) (a + b) would be too late.
java:
int add(int a, int b) {
  long sum = (long) a + b;
  if (sum > Integer.MAX_VALUE) return Integer.MAX_VALUE;
  if (sum < Integer.MIN_VALUE) return Integer.MIN_VALUE;
  return (int) sum;
}
```

```quiz A method gets a list and calls list.add("x"). Another one does list = new ArrayList<>(). What does the caller see?
* Only the added "x" | Right. Both methods got a copy of the address. The first one changed the shared list, the second one only its own note.
- Both changes | The second method only changed its own variable.
- Nothing, because Java passes by value | The value that is passed is an address. It leads to the same list.
```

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
