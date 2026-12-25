= In some languages you must clear away every object yourself. Java has a cleaner, the **garbage collector** (GC). It has one rule: if nobody can **reach** an object any more, it can go.

## Where things live

| Area | What is in it | Shared? | When it is full |
|---|---|---|---|
| Heap | All objects and arrays | By all threads | `OutOfMemoryError: Java heap space` |
| Stack | Method calls, local variables | One for each thread | `StackOverflowError` |
| Metaspace | Facts about loaded classes | By all threads | `OutOfMemoryError: Metaspace` |
| Code cache | Machine code made by the JIT | By all threads | The JIT slows down or stops |

```real Too many calls inside calls
class Deep {
    static int depth = 0;
    static void down() { depth++; down(); }      // no way out
}

void main() throws Exception {
    try {
        Deep.down();
    } catch (StackOverflowError e) {
        System.out.println("Stack is full: " + (Deep.depth > 1000));
    }
}
===
Stack is full: true
```

## What does “reachable” mean?

The GC starts from the **roots**: local variables in running methods, static fields, and running threads. It follows every reference from there. What it can touch stays. The rest is garbage, even if two forgotten objects still point at each other.

## Young and old

Most objects die young: a text for one request, a small list for one loop. So the heap has areas:

- New objects start in **Eden**.
- When Eden is full, a quick **minor GC** copies the few living ones to a **survivor** space.
- Objects that survive several rounds move to the **old** generation, which is cleaned less often.

Try it. Make some garbage, keep some objects, and see who moves where.

@demo gc

## Which collector?

| Collector | Good at | Choose it when |
|---|---|---|
| Serial | Small memory use | Tiny apps, one core |
| Parallel | Most work done in total | Night jobs where pauses do not matter |
| **G1** | Balance; you set a pause goal | The usual default |
| ZGC | Pauses usually under a millisecond, even on huge heaps | Fast answers matter most |
| Shenandoah | Very short pauses too | Included in many OpenJDK builds |

A **stop-the-world** pause means all your threads wait for a moment while the GC works. Newer collectors do most work while your app runs.

## Java can still leak memory

A leak in Java is an object you no longer need but can still reach. Usual suspects:

- A `static` map that only grows. Give your cache a limit.
- Listeners you add and never remove.
- `ThreadLocal` values in a pool, without `remove()`.
- Connections and files that are never closed.

## When memory runs out: a plan

1. Start the app with `-XX:+HeapDumpOnOutOfMemoryError`, so the evidence is saved.
2. Watch it: does the memory after each GC keep climbing? That points to a leak.
3. Take a picture of the heap: `jcmd <pid> GC.heap_dump /tmp/app.hprof`.
4. Open it in Eclipse MAT or VisualVM. Look for the biggest objects, and ask who holds them.
5. Fix the holder. Making the heap bigger only delays a leak.

```sh Common settings
java -Xms512m -Xmx2g -jar app.jar           # start and maximum heap
java -XX:MaxRAMPercentage=75 -jar app.jar  # good in containers
java -XX:+UseZGC -jar app.jar              # choose a collector
java -Xlog:gc -jar app.jar                 # print each collection
```

## Weaker references

| Kind | The object goes when | Used for |
|---|---|---|
| Strong (normal) | nobody can reach it | everything |
| Soft | memory is getting low | simple caches, though a real cache is better |
| Weak | the next GC that sees it | `WeakHashMap`, extra data about an object |
| Phantom | already gone; tells you afterwards | cleaning up native memory |

## Practice

```problem alive | Be the garbage collector | medium
There are `n` objects with the numbers 0 to n − 1. Each pair in `refs` means: the first one points to the second one. `roots` can be reached directly. How many objects stay alive?
fn: int alive(int n, int[][] refs, int[] roots)
test: 4, [[0, 1], [2, 3], [3, 2]], [0] => 2
test: 3, [[0, 1], [1, 2]], [0] => 3
test: 3, [], [] => 0
test: 2, [[0, 1], [1, 0]], [1] => 2
hint: Keep a list of objects you still have to visit. Begin with the roots.
hint: Mark each object once. Then follow its references.
after: In the first example, 2 and 3 point at each other, but nobody reaches them. They are garbage. This is the “mark” step of a real collector.
java:
int alive(int n, int[][] refs, int[] roots) {
  boolean[] seen = new boolean[n];
  Deque<Integer> todo = new ArrayDeque<>();
  for (int r : roots) todo.push(r);
  int count = 0;
  while (!todo.isEmpty()) {
    int x = todo.pop();
    if (seen[x]) continue;
    seen[x] = true;
    count++;
    for (int[] r : refs) if (r[0] == x) todo.push(r[1]);
  }
  return count;
}
```

```problem leak | A cache that stops growing | medium
A static map that only grows is a leak. Write a cache that holds at most `limit` texts. When it is full, the oldest one goes. `get` returns null if the key is missing.
cls: SmallCache
op: SmallCache(int limit)
op: void put(String key, String value)
op: String get(String key)
op: int size()
test: SmallCache(2); put("a", "1"); put("b", "2"); put("c", "3"); get("a"); get("c"); size() => [null, "3", 2]
test: SmallCache(1); put("a", "1"); put("a", "2"); get("a"); size() => ["2", 1]
test: SmallCache(3); get("x"); size() => [null, 0]
hint: A LinkedHashMap remembers the order in which you added.
hint: After put, if there are too many: remove the first key, map.keySet().iterator().next().
after: Real caches also throw away by age. In a project use a library such as Caffeine.
java:
class SmallCache {
  private final int limit;
  private final Map<String, String> map = new LinkedHashMap<>();

  SmallCache(int limit) {
    this.limit = limit;
  }
  void put(String key, String value) {
    map.put(key, value);
    if (map.size() > limit) map.remove(map.keySet().iterator().next());
  }
  String get(String key) {
    return map.get(key);
  }
  int size() {
    return map.size();
  }
}
```

```quiz After every garbage collection a little more memory is in use, for days. What is it?
* A leak: something still holds objects you don’t need | Right. Take a heap dump and ask who holds the biggest group.
- The collector is broken | It may only remove what nobody can reach. Somebody can still reach these.
- The heap is too small | More memory would only delay the crash.
```

?* What is the difference between stack and heap memory?
The stack is private to each thread and holds method calls and local variables. The heap is shared and holds all objects. A local variable that points to an object is on the stack; the object is on the heap.

?* How does garbage collection work?
The GC starts from roots such as local variables and static fields, marks everything reachable, and frees the rest. The heap has generations because most objects die young, so cleaning the young part often is cheap.

?* Minor GC vs major GC vs full GC?
Minor cleans the young generation: often and quickly. Major usually means the old generation. Full GC cleans the whole heap, and often stops the app for longer.

?* Can Java have memory leaks?
Yes. Objects you do not need stay reachable, for example in a static collection, a forgotten listener or a ThreadLocal in a pool. The GC cannot know that you are done with them.

?* StackOverflowError vs OutOfMemoryError?
The first means one thread’s stack is full, nearly always from endless recursion. The second means the JVM cannot get memory, usually because the heap is full.

?* Can you force garbage collection?
No. `System.gc()` is only a request, and the JVM may ignore it. Good code does not depend on it.

?* Which garbage collector is the default?
G1 since Java 9 on normal servers. On very small machines the JVM used to pick Serial; from Java 27, G1 is the default everywhere.

? What are GC roots?
The starting points that are always alive: local variables of running methods, static fields of loaded classes, active threads and native references.

? How would you investigate an OutOfMemoryError?
Read which area is full, get a heap dump, open it in MAT, find what holds the most memory and follow the path to its root. Compare it with the GC log to tell a leak from a heap that is just too small.

? What replaced PermGen?
Metaspace, in Java 8. It holds class data in native memory and grows as needed, unless you set `-XX:MaxMetaspaceSize`.

? What is escape analysis?
The JIT checks whether an object leaves its method. If not, it can avoid creating it on the heap at all.
