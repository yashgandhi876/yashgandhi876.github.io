@chapter hashmap | Inside HashMap | The most asked question, one step at a time
A `HashMap` is a wall of numbered lockers, called **buckets**. The key tells Java which locker to open. There is no searching along the wall. That is why it is fast.
@demo hashmap
@topic What put does
1. Take the key’s `hashCode()`.
2. Mix it: `h ^ (h >>> 16)`. This lets the high bits help too.
3. Find the bucket: `hash & (n - 1)`, where `n` is the number of buckets.
4. Is the bucket empty? Put the entry there.
5. Not empty? Compare with each entry. The same hash and `equals` is true: replace the value. Otherwise add it to the end of the chain. That is a **collision**.
6. More entries than `capacity × 0.75`? Make twice as many buckets and spread the entries again.
`get` does steps 1 to 3 again, then walks the chain with `equals`.
```java The real formula
static int bucket(Object key, int buckets) {
    int h = key.hashCode();
    return (h ^ (h >>> 16)) & (buckets - 1);
}
---
for (String k : new String[]{"tea", "milk", "Aa", "BB"})
    System.out.println(k + " " + k.hashCode() + " -> bucket " + bucket(k, 16));
```
```out
tea 114704 -> bucket 1
milk 3351579 -> bucket 8
Aa 2112 -> bucket 0
BB 2112 -> bucket 0
```
`"Aa"` and `"BB"` have the same hash code, so they always meet in one bucket. Both stay in the map, because `equals` says they are different.
@topic Numbers to remember
| Number | Meaning |
|---|---|
| 16 | Buckets at the start; they are made at the first `put` |
| 0.75 | Load factor: grow when it is three quarters full |
| 12 | So 16 buckets grow to 32 when the 13th entry goes in |
| 8 | A chain that grows past 8 becomes a red-black tree… |
| 64 | …but only if there are at least 64 buckets; before that, the table grows instead |
| 6 | When a resize leaves this few in a tree, it turns back into a chain |
@topic Why is the size always a power of two?
Because then `hash & (n - 1)` picks a bucket using one very fast step instead of a division. It also makes growing cheap: when 16 becomes 32, each entry either stays where it is or moves exactly 16 places up.
@topic Threads
`HashMap` is not safe for many threads. Updates get lost, and a loop may throw. `ConcurrentHashMap` locks only one bucket at a time while writing, and does not lock for reading.
```java Check-then-act must be one step
import java.util.*;
import java.util.concurrent.*;
---
Map<String, Integer> hits = new ConcurrentHashMap<>();
try (var pool = Executors.newFixedThreadPool(4)) {
    for (int i = 0; i < 10_000; i++)
        pool.submit(() -> hits.merge("home", 1, Integer::sum));     // one safe step
}
System.out.println(hits);
```
```out
{home=10000}
```
With `hits.put("home", hits.get("home") + 1)` you would lose counts even in a `ConcurrentHashMap`, because that is two steps.
@can
- Tell the whole `put` story in one minute, including collision and resize
- Explain why `"Aa"` and `"BB"` can both stay in the map
- Say why `get` followed by `put` is not safe, and what to use instead
@qa
?* How does HashMap work internally?
An array of buckets. The key’s hash code is mixed and turned into an index with `hash & (n - 1)`. Entries in the same bucket form a chain, compared with `equals`. A chain past 8 entries becomes a red-black tree if the table has 64 buckets or more. When the size passes 0.75 of the capacity, the table doubles.
?* What is a collision, and how does HashMap handle it?
Two different keys land in the same bucket. They are kept together in a chain, or in a tree when there are many, and `equals` finds the right one.
?* What is the time complexity of get and put?
O(1) on average with good hash codes. In the worst case O(log n), because crowded buckets become trees; before Java 8 it was O(n).
?* HashMap vs Hashtable vs ConcurrentHashMap?
`HashMap`: not thread-safe, one null key allowed. `Hashtable`: old, one lock for everything, no nulls. `ConcurrentHashMap`: thread-safe, locks per bucket on writes, no locks on reads, no nulls.
?* What is the load factor?
How full the table may get before it doubles. 0.75 is a balance: lower wastes memory, higher causes more collisions.
? Why does ConcurrentHashMap not allow null?
With threads, a null from `get` would be unclear: is the key missing, or is its value null? You could not check safely, because the map may change in between.
? Where does the null key go?
In bucket 0, because its hash is taken as 0.
? What if every key returns the same hashCode?
It still works, but all entries share one bucket. It becomes a tree, so lookups are about O(log n) if the keys are `Comparable`, and slower if they are not.
? How would you size a map for 1,000 entries?
`HashMap.newHashMap(1000)` since Java 19. `new HashMap<>(1000)` makes 1,024 buckets and would grow once, after 768 entries.
