= An exception is a fire alarm. The normal work stops, and Java walks back through the methods that called each other until someone handles it. If nobody does, the thread ends and prints a **stack trace**.

```tree
- Throwable: everything that can be thrown
-- Error: the JVM is in trouble; do not catch it
--- OutOfMemoryError
--- StackOverflowError
-- Exception: **checked**, the compiler makes you deal with it
--- IOException
--- SQLException
--- RuntimeException: **unchecked**, usually a bug in the code
---- NullPointerException
---- IllegalArgumentException
---- IndexOutOfBoundsException
```

@demo travel

## Checked or unchecked?

**Checked** means: this can go wrong even if your code is perfect, for example a missing file. The compiler makes you catch it or declare it with `throws`.

**Unchecked** means: someone wrote a bug, for example a wrong argument. You fix the code instead of catching it.

Many modern teams and Spring use unchecked exceptions almost everywhere, and handle them in one place.

## try, catch, finally

`finally` runs whether or not something went wrong. Step through it, and watch what happens to the return value.

@demo finally

> Never `return` from `finally`. It throws away the real result, and even swallows an exception.

## Closing things safely

Files, connections and streams must be closed. **try-with-resources** closes them for you, in the opposite order, even when something fails.

```java Closed in reverse, before the catch
class Door implements AutoCloseable {
    private final String name;
    Door(String name) { this.name = name; System.out.println("open " + name); }
    @Override public void close() { System.out.println("close " + name); }
}

void main() {
    try (Door a = new Door("A"); Door b = new Door("B")) {
        System.out.println("inside");
        throw new IllegalStateException("oops");
    } catch (IllegalStateException e) {
        System.out.println("caught " + e.getMessage());
    } finally {
        System.out.println("finally");
    }
}
===
open A
open B
inside
close B
close A
caught oops
finally
```

## Your own exception, with its cause

```java Keep the original reason
class OrderFailed extends RuntimeException {
    OrderFailed(String message, Throwable cause) { super(message, cause); }
}

int parseQty(String text) {
    try {
        return Integer.parseInt(text);
    } catch (NumberFormatException e) {
        throw new OrderFailed("Bad quantity: " + text, e);      // pass e on, do not lose it
    }
}

void main() {
    try {
        parseQty("two");
    } catch (OrderFailed e) {
        System.out.println(e.getMessage());
        System.out.println(e.getCause().getClass().getSimpleName());
    }
}
===
Bad quantity: two
NumberFormatException
```

## Good habits

- Catch only what you can really handle. Otherwise let it travel up.
- Never leave a `catch` block empty. The bug is still there, only silent.
- Log it **or** throw it again, not both, or every failure shows up twice.
- Say what was wrong in the message: “Bad quantity: two” beats “Error”.
- Check arguments early: `Objects.requireNonNull(order, "order")`.
- Read a stack trace from the top, then look for the last “Caused by”.

## Practice

```problem parse | A number, or something else | easy
Return the number in the text. If it isn’t a number, return `other`.
fn: int number(String text, int other)
test: "42", 0 => 42
test: "4x", 7 => 7
test: "", -1 => -1
test: "-3", 0 => -3
hint: Integer.parseInt throws a NumberFormatException.
hint: Return other in the catch block.
after: Catch the exact exception, not Exception. Otherwise you also hide real bugs.
java:
int number(String text, int other) {
  try {
    return Integer.parseInt(text);
  } catch (NumberFormatException e) {
    return other;
  }
}
```

```problem retry | Try again, but not forever | medium
`Shop.call()` fails a few times before it works. Try at most `max` times. Return its answer, or `gave up after 3` with the right number if it never worked.
fn: String order(int failures, int max)
test: 0, 3 => "tea"
test: 2, 3 => "tea"
test: 3, 3 => "gave up after 3"
test: 5, 1 => "gave up after 1"
hint: A for loop with try inside, not a loop inside try.
hint: return in the try block ends the loop at once.
after: Real programs also wait a little longer after each failure, and only try again what is safe to do twice.
start:
class Shop {
  private int failures;
  Shop(int failures) { this.failures = failures; }
  String call() {
    if (failures-- > 0) throw new IllegalStateException("busy");
    return "tea";
  }
}

String order(int failures, int max) {
  Shop shop = new Shop(failures);
  return shop.call();
}
java:
class Shop {
  private int failures;
  Shop(int failures) { this.failures = failures; }
  String call() {
    if (failures-- > 0) throw new IllegalStateException("busy");
    return "tea";
  }
}

String order(int failures, int max) {
  Shop shop = new Shop(failures);
  for (int i = 0; i < max; i++) {
    try {
      return shop.call();
    } catch (IllegalStateException e) {
      // try again
    }
  }
  return "gave up after " + max;
}
```

```problem ownex | Say what is wrong | medium
Make your own unchecked exception `NotEnoughMoney`. `pay` throws it with the message `5 missing` if five are missing. `buy` returns the money that is left, or the message.
fn: String buy(int money, int price)
test: 20, 15 => "5 left"
test: 10, 15 => "5 missing"
test: 15, 15 => "0 left"
hint: class NotEnoughMoney extends RuntimeException { … super(message) }
hint: In buy, catch your exception and return e.getMessage().
after: A name and a clear message help the person who reads the log at night.
start:
// your exception here

int pay(int money, int price) {
  // throw it here if the money is not enough
  return money - price;
}

String buy(int money, int price) {
  return pay(money, price) + " left";
}
java:
class NotEnoughMoney extends RuntimeException {
  NotEnoughMoney(int missing) { super(missing + " missing"); }
}

int pay(int money, int price) {
  if (price > money) throw new NotEnoughMoney(price - money);
  return money - price;
}

String buy(int money, int price) {
  try {
    return pay(money, price) + " left";
  } catch (NotEnoughMoney e) {
    return e.getMessage();
  }
}
```

?* What is the difference between checked and unchecked exceptions?
Checked exceptions extend `Exception` but not `RuntimeException`; the compiler makes you catch or declare them. Unchecked ones extend `RuntimeException` and usually show a bug. Errors are also unchecked.

?* What is the difference between throw and throws?
`throw` raises one exception now. `throws`, in the method header, warns callers which checked exceptions may come out.

?* final, finally and finalize?
`final` stops changes: to a variable, a method or a class. `finally` is the block that runs after try and catch. `finalize` was a clean-up method called by the garbage collector; it is deprecated for removal, so use try-with-resources.

?* Does finally always run? What if there is a return in try?
It runs even after a `return`: the value is worked out, then `finally` runs, then the method returns. It does not run if the JVM stops, for example with `System.exit()` or a crash.

?* What is try-with-resources?
A try that declares objects which implement `AutoCloseable`. They are closed automatically in reverse order. If closing fails too, that second exception is attached as **suppressed** instead of hiding the first.

? What is the difference between Error and Exception?
An `Error` is a serious JVM problem such as no memory left. An `Exception` is something a program may recover from.

? Can you catch several exceptions in one block?
Yes: `catch (IOException | SQLException e)`. They must not be parent and child. With separate blocks, put the more specific one first, or it does not compile.

? NoClassDefFoundError vs ClassNotFoundException?
`ClassNotFoundException` comes when you load a class by name and it is missing. `NoClassDefFoundError` comes when code was compiled with a class that is missing, or that failed to start, at run time.

? How do you find the cause of a NullPointerException?
Read the message. Since Java 14 it says exactly what was null, for example: Cannot invoke "String.length()" because "name" is null.

? Which exceptions may an overriding method throw?
It may not add new or broader checked exceptions. It may throw fewer, narrower ones, or any unchecked one.
