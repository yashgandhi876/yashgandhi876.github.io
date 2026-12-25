= A `HashMap` is a wall of numbered lockers, called **buckets**. The key tells Java which locker to open. There is no searching along the wall. That is why it is fast.

@demo hashmap

## What put does

1. Take the key’s `hashCode()`.
2. Mix it: `h ^ (h >>> 16)`. This lets the high bits help too.
3. Find the bucket: `hash & (n - 1)`, where `n` is the number of buckets.
4. Is the bucket empty? Put the entry there.
5. Not empty? Compare with each entry. The same hash and `equals` is true: replace the value. Otherwise add it to the end of the chain. That is a **collision**.
6. More entries than `capacity × 0.75`? Make twice as many buckets and spread the entries again.

`get` does steps 1 to 3 again, then walks the chain with `equals`.

```java The real formula
int bucket(Object key, int buckets) {
    int h = key.hashCode();
    return (h ^ (h >>> 16)) & (buckets - 1);
}

void main() {
    for (String k : new String[]{"tea", "milk", "Aa", "BB"})
        System.out.println(k + " " + k.hashCode() + " -> bucket " + bucket(k, 16));
}
===
tea 114704 -> bucket 1
milk 3351579 -> bucket 8
Aa 2112 -> bucket 0
BB 2112 -> bucket 0
```

`"Aa"` and `"BB"` have the same hash code, so they always meet in one bucket. Both stay in the map, because `equals` says they are different.

## Numbers to remember

| Number | Meaning |
|---|---|
| 16 | Buckets at the start; they are made at the first `put` |
| 0.75 | Load factor: grow when it is three quarters full |
| 12 | So 16 buckets grow to 32 when the 13th entry goes in |
| 8 | A chain that grows past 8 becomes a red-black tree… |
| 64 | …but only if there are at least 64 buckets; before that, the table grows instead |
| 6 | When a resize leaves this few in a tree, it turns back into a chain |

## Why is the size always a power of two?

Because then `hash & (n - 1)` picks a bucket using one very fast step instead of a division. It also makes growing cheap: when 16 becomes 32, each entry either stays where it is or moves exactly 16 places up.

## Threads

`HashMap` is not safe for many threads. Updates get lost, and a loop may throw. `ConcurrentHashMap` locks only one bucket at a time while writing, and does not lock for reading.

```real Check-then-act must be one step
Map<String, Integer> hits = new ConcurrentHashMap<>();
try (var pool = Executors.newFixedThreadPool(4)) {
    for (int i = 0; i < 10_000; i++)
        pool.submit(() -> hits.merge("home", 1, Integer::sum));     // one safe step
}
System.out.println(hits);
===
{home=10000}
```

With `hits.put("home", hits.get("home") + 1)` you would lose counts even in a `ConcurrentHashMap`, because that is two steps.

## Practice

```problem minimap | Build your own small HashMap | hard
Use 8 buckets, each with a chain of entries. No growing is needed. `get` returns null if the key is missing. `put` with a known key replaces the value.
cls: MiniMap
op: MiniMap()
op: void put(String key, int value)
op: Integer get(String key)
op: int size()
test: MiniMap(); put("tea", 1); put("milk", 2); get("tea"); get("milk"); get("bun"); size() => [1, 2, null, 2]
test: MiniMap(); put("Aa", 1); put("BB", 2); get("Aa"); get("BB"); size() => [1, 2, 2]
test: MiniMap(); put("x", 1); put("x", 9); get("x"); size() => [9, 1]
hint: An array of nodes: Node[] table = new Node[8]. A node has key, value and next.
hint: The bucket is key.hashCode() & 7. That is never negative.
hint: Walk the chain with equals. Found? Replace. Otherwise put a new node at the front.
after: "Aa" and "BB" share a bucket. Only equals keeps them apart.
java:
class MiniMap {
  class Node {
    String key;
    int value;
    Node next;
    Node(String key, int value, Node next) { this.key = key; this.value = value; this.next = next; }
  }

  private final Node[] table = new Node[8];
  private int size;

  void put(String key, int value) {
    int i = key.hashCode() & 7;
    for (Node n = table[i]; n != null; n = n.next) {
      if (n.key.equals(key)) { n.value = value; return; }
    }
    table[i] = new Node(key, value, table[i]);
    size++;
  }
  Integer get(String key) {
    for (Node n = table[key.hashCode() & 7]; n != null; n = n.next) {
      if (n.key.equals(key)) return n.value;
    }
    return null;
  }
  int size() {
    return size;
  }
}
```

```problem hashown | Calculate a hash code yourself | medium
Java builds the hash code of a text like this: start with 0. For each character: multiply by 31 and add the character. Do it without `hashCode()`.
fn: int hash(String s)
test: "tea" => 114704
test: "" => 0
test: "Aa" => 2112
test: "a rather long text" => 832280288
hint: int h = 0; then for each c: h = 31 * h + c;
hint: Overflow is fine here. It is even part of the plan.
after: A long text overflows many times. The same text still always gives the same number.
java:
int hash(String s) {
  int h = 0;
  for (char c : s.toCharArray()) h = 31 * h + c;
  return h;
}
```

```quiz You put 13 entries into a new HashMap. What happens at the 13th?
* The table grows from 16 to 32 buckets | Right. 16 × 0.75 = 12, and 13 is more.
- Nothing, there are still 3 free buckets | The map doesn’t wait until it is full. It grows at 75 percent.
- The bucket becomes a tree | That happens when one chain gets longer than 8, and only with 64 buckets or more.
```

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
