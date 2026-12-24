@chapter exceptions | Exceptions | Failing clearly instead of quietly
An exception is a fire alarm. The normal work stops, and Java walks back through the methods that called each other until someone handles it. If nobody does, the thread ends and prints a **stack trace**.
@tree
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
@topic Checked or unchecked?
**Checked** means: this can go wrong even if your code is perfect, for example a missing file. The compiler makes you catch it or declare it with `throws`.
**Unchecked** means: someone wrote a bug, for example a wrong argument. You fix the code instead of catching it.
Many modern teams and Spring use unchecked exceptions almost everywhere, and handle them in one place.
@topic try, catch, finally
`finally` runs whether or not something went wrong. Step through it, and watch what happens to the return value.
@demo finally
> Never `return` from `finally`. It throws away the real result, and even swallows an exception.
@topic Closing things safely
Files, connections and streams must be closed. **try-with-resources** closes them for you, in the opposite order, even when something fails.
```java Closed in reverse, before the catch
class Door implements AutoCloseable {
    private final String name;
    Door(String name) { this.name = name; System.out.println("open " + name); }
    @Override public void close() { System.out.println("close " + name); }
}
---
try (Door a = new Door("A"); Door b = new Door("B")) {
    System.out.println("inside");
    throw new IllegalStateException("oops");
} catch (IllegalStateException e) {
    System.out.println("caught " + e.getMessage());
} finally {
    System.out.println("finally");
}
```
```out
open A
open B
inside
close B
close A
caught oops
finally
```
@topic Your own exception, with its cause
```java Keep the original reason
class OrderFailed extends RuntimeException {
    OrderFailed(String message, Throwable cause) { super(message, cause); }
}

static int parseQty(String text) {
    try {
        return Integer.parseInt(text);
    } catch (NumberFormatException e) {
        throw new OrderFailed("Bad quantity: " + text, e);      // pass e on, do not lose it
    }
}
---
try {
    parseQty("two");
} catch (OrderFailed e) {
    System.out.println(e.getMessage());
    System.out.println(e.getCause().getClass().getSimpleName());
}
```
```out
Bad quantity: two
NumberFormatException
```
@topic Good habits
- Catch only what you can really handle. Otherwise let it travel up.
- Never leave a `catch` block empty. The bug is still there, only silent.
- Log it **or** throw it again, not both, or every failure shows up twice.
- Say what was wrong in the message: “Bad quantity: two” beats “Error”.
- Check arguments early: `Objects.requireNonNull(order, "order")`.
- Read a stack trace from the top, then look for the last “Caused by”.
@can
- Place five exceptions in the tree from memory
- Explain what `finally` does to a return value
- Write try-with-resources for two resources and give the closing order
@qa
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
