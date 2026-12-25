Read this the evening before.
## The language
- `.java` → `javac` → bytecode → the JVM runs it and turns hot methods into machine code.
- Java always passes a copy of the value. For an object, that is a copy of the way to it.
- `int / int` cuts off. `int` overflows without a word. Money: `BigDecimal` from a String, or whole paise.
- A `String` never changes. Compare with `equals`. Build in a loop with `StringBuilder`.
- `==` asks: the same object? `equals` asks: the same content?
- Equal objects must have the same `hashCode`. Fields used there should not change.
- Overloading: chosen by the compiler from the declared types. Overriding: chosen at run time from the real object. Static methods and fields are never overridden.
- Start order: static parent, static child, then parent fields and constructor, then child fields and constructor.
## Class, interface, record, enum, sealed
| Take | When |
|---|---|
| interface | what something can do; a class may have many |
| abstract class | shared fields and code for close relatives |
| record | just data, never changes |
| enum | a fixed list of values |
| sealed | a closed family; `switch` can check that nothing is missing |
## Exceptions
| | Checked | Unchecked |
|---|---|---|
| Parent | `Exception` | `RuntimeException` |
| Must catch or declare | yes | no |
| Means | something outside failed | a mistake in the code |
- `finally` always runs. Never `return` in it.
- `try (…)` closes things by itself, in reverse order.
- Keep the cause: `new X("what I was doing", e)`.
## Generics
- Types are gone at run time (erasure). `List<Dog>` is not a `List<Animal>`.
- Read from it: `? extends T`. Write into it: `? super T`.
## Collections
| | get or contains | add | Order |
|---|---|---|---|
| ArrayList | by place O(1), search O(n) | at the end O(1) | as added |
| ArrayDeque | both ends O(1) | both ends O(1) | as added |
| HashMap, HashSet | O(1) on average | O(1) on average | none |
| LinkedHashMap | O(1) on average | O(1) on average | as added |
| TreeMap, TreeSet | O(log n) | O(log n) | sorted |
| PriorityQueue | smallest O(1) | O(log n) | only the first is sure |
- HashMap: `hashCode` finds the bucket, `equals` finds the key. 16 buckets, doubles when 75% full. A bucket with many keys becomes a tree.
- Don’t remove from a list in a for-each. Use `removeIf`.
## Lambdas and streams
- A lambda is an object for an interface with one abstract method. It may use only local variables that don’t change.
- `Function` T→R, `Predicate` T→boolean, `Consumer` T→nothing, `Supplier` nothing→T.
- Nothing runs before the last step. A stream works once.
- `map` one to one, `flatMap` one to many, `reduce` many to one.
- `Optional`: for return values. `orElse` always builds its value, `orElseGet` only when needed.
## Threads
| Problem | Tool |
|---|---|
| Two threads change one thing | `synchronized`, a lock, or an atomic |
| One thread doesn’t see a change | `volatile` or any lock |
| `count++` from many threads | `AtomicInteger`; `volatile` is not enough |
| A shared map | `ConcurrentHashMap` with `merge` or `compute` |
| Many tasks | `ExecutorService` |
| Many tasks that wait | virtual threads |
- Deadlock: two threads take two locks in a different order. Always take them in the same order.
- Pool: core threads, then the queue, then extra threads, then rejected.
## Memory
- Stack: one per thread, calls and local variables. Heap: all objects.
- The collector removes what nobody can reach. A leak is something you still hold, often a static map.
- `StackOverflowError`: calls too deep. `OutOfMemoryError`: no room for objects.
## Design
- S one reason to change. O extend without editing. L a child keeps the parent’s promises. I small interfaces. D depend on interfaces.
- Immutable class: `final` class, `private final` fields, no setters, copy lists in and out.
- A thread-safe Singleton: an enum with one value.
## Tests
- Arrange, act, assert. One idea per test.
- Test the edges: the last wrong and the first right value, empty, null.
## Traps
```java Seven lines that catch people
Integer a = 128, b = 128;
System.out.println(a == b);
System.out.println(1 + 2 + "3" + 4);
System.out.println(0.1 + 0.2 == 0.3);
System.out.println(7 / 2 + " " + -7 % 3);
System.out.println(Integer.MAX_VALUE + 1);
System.out.println((char) ('a' + 1) + " " + ('a' + 1));
System.out.println(Math.round(-2.5));
===
false
334
false
3 -1
-2147483648
b 98
-2
```
