@chapter streams | Streams | A conveyor belt for your data
Think of a belt in a factory. Items go on at one end. Each station does one job: throw some away, change them, sort them. At the end a worker packs the result. A **stream** is that belt. It does not store anything, and it does not change the original list.
@demo stream
Did you notice? Items travel **one at a time**, not station by station. And without the last step, nothing moves. This is called being **lazy**.
| Part | Examples | What it does |
|---|---|---|
| Source | `list.stream()`, `Stream.of`, `IntStream.range` | Puts items on the belt |
| Middle steps | `filter`, `map`, `flatMap`, `distinct`, `sorted`, `limit` | Describe the work; return a stream |
| Last step | `toList`, `collect`, `count`, `reduce`, `forEach`, `anyMatch` | Starts the belt and gives a result |
@topic The questions they ask on a shared screen
```java Nine classics on one list
import java.util.*;
import java.util.stream.*;
record Emp(String name, String dept, int salary) {}
---
List<Emp> emps = List.of(new Emp("Rhea", "IT", 90), new Emp("Amit", "HR", 60),
        new Emp("Zoya", "IT", 120), new Emp("Neha", "HR", 65), new Emp("Kabir", "Ops", 90));

// 1. names of people who earn more than 80
System.out.println(emps.stream().filter(e -> e.salary() > 80).map(Emp::name).toList());

// 2. total and average
System.out.println(emps.stream().mapToInt(Emp::salary).sum());
System.out.println(emps.stream().mapToInt(Emp::salary).average().orElse(0));

// 3. second highest different salary
System.out.println(emps.stream().map(Emp::salary).distinct()
        .sorted(Comparator.reverseOrder()).skip(1).findFirst().orElseThrow());

// 4. names in each department (TreeMap keeps departments sorted)
Map<String, List<String>> names = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new,
        Collectors.mapping(Emp::name, Collectors.toList())));
System.out.println(names);

// 5. how many in each department
Map<String, Long> sizes = emps.stream().collect(Collectors.groupingBy(Emp::dept, TreeMap::new, Collectors.counting()));
System.out.println(sizes);

// 6. the best paid person in each department
Map<String, Emp> top = emps.stream().collect(Collectors.toMap(Emp::dept, e -> e,
        (a, b) -> a.salary() >= b.salary() ? a : b, TreeMap::new));
top.forEach((d, e) -> System.out.print(d + "=" + e.name() + " "));
System.out.println();

// 7. split in two groups
System.out.println(emps.stream().collect(Collectors.partitioningBy(e -> e.salary() >= 90, Collectors.counting())));

// 8. sort by salary (high first), then name
System.out.println(emps.stream().sorted(Comparator.comparingInt(Emp::salary).reversed()
        .thenComparing(Emp::name)).map(Emp::name).collect(Collectors.joining(", ")));

// 9. first letter that appears only once
String word = "swiss";
System.out.println(word.chars().mapToObj(c -> (char) c)
        .filter(c -> word.indexOf(c) == word.lastIndexOf(c)).findFirst().orElse('-'));
```
```out
[Rhea, Zoya, Kabir]
425
85.0
90
{HR=[Amit, Neha], IT=[Rhea, Zoya], Ops=[Kabir]}
{HR=2, IT=2, Ops=1}
HR=Neha IT=Zoya Ops=Kabir 
{false=2, true=3}
Zoya, Kabir, Rhea, Neha, Amit
w
```
@topic map or flatMap?
`map` turns each item into one item. `flatMap` turns each item into many and pours them all onto one belt.
```java Orders with several items
import java.util.*;
---
List<List<String>> orders = List.of(List.of("tea", "bun"), List.of("tea"), List.of());
System.out.println(orders.stream().map(List::size).toList());
System.out.println(orders.stream().flatMap(List::stream).distinct().toList());
```
```out
[2, 1, 0]
[tea, bun]
```
@topic Mistakes that cost points
```java Two of them, live
import java.util.*;
import java.util.stream.*;
---
Stream<String> s = Stream.of("a", "b");
s.count();
try {
    s.count();                                    // a stream works only once
} catch (IllegalStateException e) {
    System.out.println("Already used");
}
try {
    Stream.of("tea", "ten").collect(Collectors.toMap(w -> w.charAt(0), w -> w));
} catch (IllegalStateException e) {
    System.out.println("Duplicate key t");        // give toMap a third argument to merge
}
```
```out
Already used
Duplicate key t
```
- Do not change outside variables or lists from `forEach` or `map`. Use `collect`.
- `toList()` gives a list you cannot change. `Collectors.toList()` gives an `ArrayList` today, but promises nothing.
- A simple `for` loop is fine when it is easier to read.
@topic Parallel streams
`parallelStream()` splits the work over several threads. It helps only with a lot of data, heavy work per item, and items that do not depend on each other. All parallel streams share one common pool, so a slow web call inside one can hold up the others. Measure before you use it.
@topic Gatherers, Java 24
`collect` lets you write your own last step. Since Java 24, `gather` does the same for middle steps. Handy ones are ready, such as groups of a fixed size:
```java25 Java 24 and later
import java.util.stream.*;
void main() {
    System.out.println(IntStream.rangeClosed(1, 5).boxed().gather(Gatherers.windowFixed(2)).toList());
}
```
```out
[[1, 2], [3, 4], [5]]
```
@can
- Write group by, second highest and “first unique letter” without looking
- Explain what lazy means, using `filter` and `limit`
- Say when a parallel stream makes things worse
@qa
?* What is a stream? How is it different from a collection?
A collection stores data. A stream describes work on data: it stores nothing, does not change the source, is lazy, and can be used once.
?* Intermediate vs terminal operations?
Intermediate ones, like `filter` and `map`, return a stream and only describe work. A terminal one, like `collect` or `count`, starts the work and ends the stream.
?* What is the difference between map and flatMap?
`map` gives one result for each item. `flatMap` gives a stream for each item and joins them into one flat stream.
?* How do you find the second highest salary with streams?
`map(Emp::salary).distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst()`. Mention `distinct`, because two people may share the top salary.
?* How do you group items and count them?
`collect(Collectors.groupingBy(Emp::dept, Collectors.counting()))`. The second collector says what to do inside each group.
?* When should you use parallel streams?
For large, processor-heavy work on independent items, after measuring. Not for web or database calls, small lists, or when order and shared state matter.
? What does lazy evaluation mean here?
Nothing runs until the last step asks for results, and only as much runs as is needed. `limit(2)` stops the belt after two items.
? reduce vs collect?
`reduce` combines values into one new value, like a sum. `collect` fills a container such as a list or map. Use `collect` for containers.
? findFirst vs findAny?
`findFirst` respects the order. `findAny` may return any match, which is faster in parallel.
? Why use IntStream instead of Stream<Integer>?
It avoids boxing and has `sum`, `average`, `min` and `max` built in.
? What is peek for?
Looking at items while debugging. Do not do real work in it: Java may skip it when it can get the result without running those steps, for example in `count()`.
