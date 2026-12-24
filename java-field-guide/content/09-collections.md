@chapter collections | Collections | Pick the right container
Lists, sets, queues and maps are containers with different promises. A **List** keeps order and allows repeats, like a queue of people. A **Set** has no repeats, like a guest list. A **Map** finds a value by its key, like a phone book.
@tree
- Collection
-- List: ordered, repeats allowed
--- ArrayList
--- LinkedList
-- Set: no repeats
--- HashSet
--- LinkedHashSet: remembers the order you added
--- TreeSet: always sorted
-- Queue and Deque: take from the ends
--- ArrayDeque
--- PriorityQueue: the smallest comes out first
- Map: key to value, not a Collection
-- HashMap
-- LinkedHashMap: remembers the order you added
-- TreeMap: sorted by key
-- ConcurrentHashMap: safe for many threads
Answer three questions and see which one fits.
@demo chooser
@topic How fast is each one?
O(1) means the time does not grow with the size. O(n) means twice the items, twice the time. O(log n) grows very slowly: a million items need about 20 steps.
| | Get or find | Add | Remove | Notes |
|---|---|---|---|---|
| `ArrayList` | by index O(1), by value O(n) | at the end O(1) on average | O(n) | The default choice |
| `LinkedList` | O(n) | at the ends O(1) | at the ends O(1) | Rarely the best choice |
| `ArrayDeque` | ends only, O(1) | O(1) on average | O(1) | Best stack and queue |
| `HashSet`, `HashMap` | O(1) on average | O(1) on average | O(1) on average | No order |
| `TreeSet`, `TreeMap` | O(log n) | O(log n) | O(log n) | Sorted, and can find neighbours |
| `PriorityQueue` | smallest O(1) | O(log n) | smallest O(log n) | Looping over it is not sorted |
@topic Inside ArrayList
An `ArrayList` is a normal array that moves house when it is full. The first `add` makes room for 10. When that is full, it makes an array 1.5 times as big and copies everything over. Moves are rare, so adding is still O(1) on average.
Removing from the middle shifts every later item one step left. That is why it is O(n).
If you know you will add 100,000 items, say so: `new ArrayList<>(100_000)`.
`LinkedList` looks better for the middle on paper. In practice you must first walk to the place, and its nodes are spread all over memory, so `ArrayList` usually wins.
@topic Everyday code
```java List, map, queue, heap
import java.util.*;
---
List<String> names = new ArrayList<>(List.of("Zoya", "Amit", "Rhea"));
names.sort(null);                                   // natural order
System.out.println(names + " " + names.getFirst()); // getFirst: Java 21

Map<String, Integer> count = new TreeMap<>();
for (String w : "to be or not to be".split(" ")) count.merge(w, 1, Integer::sum);
System.out.println(count);

Map<String, List<String>> byCity = new LinkedHashMap<>();
byCity.computeIfAbsent("Pune", c -> new ArrayList<>()).add("Rhea");
byCity.computeIfAbsent("Pune", c -> new ArrayList<>()).add("Amit");
System.out.println(byCity);

Deque<Integer> stack = new ArrayDeque<>();
stack.push(1); stack.push(2);
System.out.println(stack.pop());

Queue<Integer> heap = new PriorityQueue<>(List.of(5, 1, 3));
System.out.println(heap.poll() + " " + heap.poll());
```
```out
[Amit, Rhea, Zoya] Amit
{be=2, not=1, or=1, to=2}
{Pune=[Rhea, Amit]}
2
1 3
```
@topic Removing while looping
```java The famous exception
import java.util.*;
---
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));
try {
    for (Integer n : nums) if (n == 2) nums.remove(n);
} catch (ConcurrentModificationException e) {
    System.out.println("ConcurrentModificationException");
}
nums = new ArrayList<>(List.of(1, 2, 3, 4));
nums.removeIf(n -> n % 2 == 0);                 // the easy, safe way
System.out.println(nums);
```
```out
ConcurrentModificationException
[1, 3]
```
The list counts its changes. The loop notices that the count moved and stops at once. This is called **fail-fast**. You need no second thread to get it, in spite of the name.
@topic Sorting your own objects
**Comparable** is the one natural order, written inside the class. A **Comparator** is any other order, written outside.
```java Sort by one thing, then another
import java.util.*;
record Student(String name, int marks) implements Comparable<Student> {
    public int compareTo(Student o) { return name.compareTo(o.name); }    // natural order: by name
}
---
List<Student> s = new ArrayList<>(List.of(
    new Student("Zoya", 75), new Student("Amit", 92), new Student("Rhea", 92)));
Collections.sort(s);
System.out.println(s.get(0).name());
s.sort(Comparator.comparingInt(Student::marks).reversed().thenComparing(Student::name));
for (Student x : s) System.out.print(x.name() + " " + x.marks() + ", ");
```
```out
Amit
Amit 92, Rhea 92, Zoya 75, 
```
Never compare with `a - b`. For very large or negative numbers it overflows and gives the wrong order. Use `Integer.compare(a, b)`.
@topic Lists you cannot change
| | Can you change it? | Nulls | If the original changes |
|---|---|---|---|
| `List.of(...)` | No | Not allowed | There is no original |
| `List.copyOf(x)` | No | Not allowed | It keeps its own copy |
| `Collections.unmodifiableList(x)` | No | Allowed | You see the change: it is only a window |
| `Arrays.asList(array)` | `set` yes, `add` no | Allowed | You see the change |
| `stream.toList()` | No | Allowed | It keeps its own copy |
@can
- Choose a collection for: a leaderboard, an undo button, unique visitors in order
- Explain what happens when an `ArrayList` is full
- Fix a `ConcurrentModificationException` in two ways
- Sort a list by marks, highest first, then by name
@qa
?* What is the difference between ArrayList and LinkedList?
`ArrayList` is a growing array: fast by index and kind to the processor’s cache. `LinkedList` is a chain of nodes: fast only at the ends, and it uses more memory. Choose `ArrayList`, or `ArrayDeque` for a queue.
?* What is the difference between List, Set and Map?
List: ordered, repeats allowed. Set: no repeats. Map: keys to values, with unique keys. Map does not extend `Collection`.
?* HashMap vs LinkedHashMap vs TreeMap?
`HashMap` has no order and O(1) on average. `LinkedHashMap` also remembers insertion order, or access order for a simple cache. `TreeMap` keeps keys sorted in O(log n) and can answer “the next key above 50”.
?* Comparable vs Comparator?
`Comparable` has `compareTo`, inside the class, for one natural order. `Comparator` has `compare`, outside the class, for as many orders as you like.
?* What is a ConcurrentModificationException, and how do you avoid it?
A fail-fast loop throws it when the collection changed during the loop. Use `removeIf`, `iterator.remove()`, or collect the changes and apply them afterwards. Between threads, use a concurrent collection.
?* Fail-fast vs weakly consistent iterators?
Fail-fast ones (`ArrayList`, `HashMap`) throw when they notice a change; it is a best effort, not a promise. `ConcurrentHashMap` never throws and may or may not show new entries. `CopyOnWriteArrayList` loops over a snapshot.
?* How does HashSet work inside?
It is a `HashMap` where your items are the keys and every value is the same dummy object. So it depends on `hashCode` and `equals` in the same way.
? Array vs ArrayList?
An array has a fixed size and can hold primitives. An `ArrayList` grows and has many helpful methods, but holds only objects.
? Collection vs Collections?
`Collection` is the interface above List, Set and Queue. `Collections` is a class full of static helpers such as `sort` and `reverse`.
? How do you make an LRU cache?
Extend `LinkedHashMap` with `accessOrder` set to true, and override `removeEldestEntry` to return `size() > max`. It is in the coding round below. For production, use a library such as Caffeine.
? What happens with list.remove(1) on a List<Integer>?
It removes the item at **index** 1, because an `int` matches the index version. To remove the value 1, write `list.remove(Integer.valueOf(1))`.
? Can TreeMap have a null key?
Not with natural order: it must compare keys, so it throws a NullPointerException. `HashMap` allows one null key.
