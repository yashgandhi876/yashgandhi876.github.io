@chapter lambdas | Lambdas and Optional | Passing behaviour around like a value
Sometimes you want to hand someone **instructions** instead of data: “sort them like this”, “do this when it is done”. A **lambda** is a short way to write such instructions.
```java Four ways to say the same thing
import java.util.*;
---
List<String> names = new ArrayList<>(List.of("Zoya", "Li", "Amit"));

names.sort(new Comparator<String>() {                                  // 1. the old way
    @Override public int compare(String a, String b) { return Integer.compare(a.length(), b.length()); }
});
names.sort((String a, String b) -> Integer.compare(a.length(), b.length()));   // 2. a lambda
names.sort((a, b) -> Integer.compare(a.length(), b.length()));                 // 3. types worked out for you
names.sort(Comparator.comparingInt(String::length));                           // 4. a method reference
System.out.println(names);
```
```out
[Li, Zoya, Amit]
```
@topic Functional interfaces
A lambda needs a type. That type is any interface with exactly **one abstract method**. Java already has the common ones:
| Interface | Takes | Gives | Example |
|---|---|---|---|
| `Predicate<T>` | T | boolean | `s -> s.isEmpty()` |
| `Function<T, R>` | T | R | `s -> s.length()` |
| `Consumer<T>` | T | nothing | `s -> System.out.println(s)` |
| `Supplier<T>` | nothing | T | `() -> new ArrayList<>()` |
| `UnaryOperator<T>` | T | T | `s -> s.trim()` |
| `BinaryOperator<T>` | two T | T | `(a, b) -> a + b` |
```java Small functions fit together
import java.util.function.*;
---
Function<Integer, Integer> plusTax = p -> p + p * 18 / 100;
Function<Integer, String> label = p -> "₹" + p;
System.out.println(plusTax.andThen(label).apply(100));

Predicate<String> empty = String::isBlank;
System.out.println(empty.negate().or(s -> s == null).test("tea"));
```
```out
₹118
true
```
@topic The “effectively final” rule
A lambda may use a local variable only if it never changes after it is set.
```java!error This does not compile
int count = 0;
Runnable r = () -> count++;      // error: must be final or effectively final
```
Why? The lambda may run later, even in another thread, when the method is long gone. So it keeps a **copy** of the variable. If either side could change its copy, they would disagree. Fields may change, because they live on the heap.
@topic this inside a lambda
In a lambda, `this` is the object around it. In an anonymous class, `this` is the anonymous object itself.
@topic Optional: a box that may be empty
An `Optional` in a return type says “there may be no answer”, and the caller has to think about it. It replaces returning `null`.
```java Using Optional well
import java.util.*;
record User(String name, String email) {}

static Optional<User> find(String name) {
    return "Rhea".equals(name) ? Optional.of(new User("Rhea", "rhea@tea.example")) : Optional.empty();
}
---
System.out.println(find("Rhea").map(User::email).orElse("no email"));
System.out.println(find("Zed").map(User::email).orElse("no email"));
find("Rhea").ifPresentOrElse(u -> System.out.println("Hi " + u.name()), () -> System.out.println("Who?"));
try {
    find("Zed").orElseThrow(() -> new NoSuchElementException("No user Zed"));
} catch (NoSuchElementException e) {
    System.out.println(e.getMessage());
}
```
```out
rhea@tea.example
no email
Hi Rhea
No user Zed
```
- Use it for return values. Not for fields, parameters or lists: return an empty list instead.
- Do not call `get()` without checking. It is the same trap as null.
- `orElse(make())` always runs `make()`. `orElseGet(() -> make())` runs it only when the box is empty.
@can
- Turn an anonymous class into a lambda, and then into a method reference
- Name four functional interfaces with what they take and give
- Explain why captured variables must not change
@qa
?* What is a lambda expression?
A short way to write a function that can be passed around. Its type is a functional interface, and its body becomes that interface’s one abstract method.
?* What is a functional interface?
An interface with exactly one abstract method. It may also have default and static methods. `@FunctionalInterface` makes the compiler check it. Examples: `Runnable`, `Comparator`, `Predicate`.
?* What is Optional, and how should it be used?
A container that holds one value or nothing. Use it as a return type to make “nothing found” visible. Prefer `map`, `orElse` and `orElseThrow` over `isPresent` with `get`.
?* What does effectively final mean?
The variable is never given a second value, even if you did not write `final`. Lambdas and inner classes can only use such local variables, because they keep a copy.
? Lambda vs anonymous class?
A lambda works only for functional interfaces, has no `this` of its own and makes no extra class file. An anonymous class can have fields and several methods.
? What kinds of method reference are there?
Static `Integer::parseInt`, on one object `System.out::println`, on whichever object comes in `String::length`, and constructor `ArrayList::new`.
? orElse vs orElseGet?
The argument of `orElse` is always worked out, even when the value is there. `orElseGet` takes a supplier that runs only when needed. It matters when the fallback is slow or changes something.
? Why were default methods added to interfaces?
So that interfaces such as `List` could get new methods like `forEach` without breaking every class that already implemented them.
? Can a lambda throw a checked exception?
Only if the interface’s method declares it. `Callable` does, `Function` does not. Otherwise catch it inside and wrap it in an unchecked exception.
