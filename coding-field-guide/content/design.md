= A Swiss army knife is no magic. It is a knife, a pair of scissors and a screwdriver, put together cleverly. Design problems are like that: no single structure can do everything. But two simple ones together can.

## The way to think

1. Write down which operations must be fast.
2. For each one, which structure can do it?
3. Put two together so that each one covers the weakness of the other. Keep both up to date.

| You need | Put together |
|---|---|
| look up + order of use | hash map + double linked list |
| look up + random element | hash map + array |
| stack + always the smallest | two stacks |
| middle of a stream | two [heaps](heap.html) |
| calls in the last 5 minutes | queue with times |

## The LRU cache

It is the most famous design problem. A cache with a limited size. If it is full, the entry that has **not been used for the longest time** has to go (*least recently used*).

- Find by key in O(1): a **hash map**.
- Know who was used last, and move somebody to the front in O(1): a **double linked list**.
- The map doesn’t point to the value but to the **node** in the list.

@demo lru

> In real code, `LinkedHashMap` in Java and `Map` in JavaScript already remember an order. Say so. But be ready to build the list yourself.

```code The short way in both languages
java:
class Lru extends LinkedHashMap<Integer, String> {
  private final int room;
  Lru(int room) { super(16, 0.75f, true); this.room = room; }       // true: order of use
  @Override protected boolean removeEldestEntry(Map.Entry<Integer, String> e) { return size() > room; }
}
void main() {
  Lru c = new Lru(2);
  c.put(1, "a");
  c.put(2, "b");
  c.get(1);
  c.put(3, "c");
  System.out.println(c.containsKey(1) + " " + c.containsKey(2) + " " + c.containsKey(3));
}
js:
class Lru {
  constructor(room) { this.room = room; this.map = new Map(); }     // a Map keeps the order of insertion
  get(k) {
    const v = this.map.get(k);
    if (v !== undefined) { this.map.delete(k); this.map.set(k, v); }
    return v;
  }
  put(k, v) {
    this.map.delete(k);
    this.map.set(k, v);
    if (this.map.size > this.room) this.map.delete(this.map.keys().next().value);
  }
}
const c = new Lru(2);
c.put(1, 'a');
c.put(2, 'b');
c.get(1);
c.put(3, 'c');
console.log(c.map.has(1) + ' ' + c.map.has(2) + ' ' + c.map.has(3));
```

```problem lru | LRU cache by hand | hard
Build the cache with your own double linked list and a hash map. get returns -1 if the key isn’t there. Both operations in O(1).
cls: LRUCache
op: LRUCache(int room)
op: int get(int key)
op: void put(int key, int value)
test: LRUCache(2); put(1, 1); put(2, 2); get(1); put(3, 3); get(2); put(4, 4); get(1); get(3); get(4) => [1, -1, -1, 3, 4]
test: LRUCache(1); put(2, 1); get(2); put(3, 2); get(2); get(3) => [1, -1, 2]
test: LRUCache(2); put(1, 1); put(1, 5); put(2, 2); get(1); put(3, 3); get(2); get(1) => [5, -1, 5]
test: LRUCache(2); get(2); put(2, 6); get(1); put(1, 5); put(1, 2); get(1); get(2) => [-1, -1, 2, 6]
hint: Two dummy nodes, one at the front and one at the end, save all special cases.
hint: Write two small helpers: take a node out, and put a node at the front.
hint: The node must know its key, otherwise you can’t remove it from the map.
after: O(1) for both operations, O(room) space.
java:
class LRUCache {
  private static class Node { int key, value; Node before, after; }
  private final Map<Integer, Node> map = new HashMap<>();
  private final Node first = new Node(), last = new Node();     // dummies
  private final int room;

  LRUCache(int room) { this.room = room; first.after = last; last.before = first; }

  int get(int key) {
    Node n = map.get(key);
    if (n == null) return -1;
    takeOut(n);
    toFront(n);
    return n.value;
  }
  void put(int key, int value) {
    Node n = map.get(key);
    if (n != null) takeOut(n);
    else {
      if (map.size() == room) { map.remove(last.before.key); takeOut(last.before); }
      n = new Node();
      n.key = key;
      map.put(key, n);
    }
    n.value = value;
    toFront(n);
  }
  private void takeOut(Node n) { n.before.after = n.after; n.after.before = n.before; }
  private void toFront(Node n) { n.after = first.after; n.before = first; first.after.before = n; first.after = n; }
}
js:
class LRUCache {
  constructor(room) {
    this.room = room;
    this.map = new Map();
    this.first = {};                                            // dummies
    this.last = {};
    this.first.after = this.last;
    this.last.before = this.first;
  }
  get(key) {
    const n = this.map.get(key);
    if (!n) return -1;
    this.takeOut(n);
    this.toFront(n);
    return n.value;
  }
  put(key, value) {
    let n = this.map.get(key);
    if (n) this.takeOut(n);
    else {
      if (this.map.size === this.room) { this.map.delete(this.last.before.key); this.takeOut(this.last.before); }
      n = { key };
      this.map.set(key, n);
    }
    n.value = value;
    this.toFront(n);
  }
  takeOut(n) { n.before.after = n.after; n.after.before = n.before; }
  toFront(n) { n.after = this.first.after; n.before = this.first; this.first.after.before = n; this.first.after = n; }
}
```

```problem minstack | A stack that knows its smallest | medium
A stack with push, pop, top and min. All in O(1).
cls: MinStack
op: MinStack()
op: void push(int x)
op: void pop()
op: int top()
op: int min()
test: MinStack(); push(-2); push(0); push(-3); min(); pop(); top(); min() => [-3, 0, -2]
test: MinStack(); push(1); push(1); pop(); min() => [1]
test: MinStack(); push(5); push(3); push(7); min(); pop(); pop(); min() => [3, 5]
hint: After a pop you must know what the smallest was before. So remember more than one value.
hint: A second stack: next to each element lies the smallest up to there.
after: O(1) for all, O(n) extra space.
java:
class MinStack {
  private final Deque<Integer> values = new ArrayDeque<>(), mins = new ArrayDeque<>();
  MinStack() {}
  void push(int x) {
    values.push(x);
    mins.push(mins.isEmpty() ? x : Math.min(x, mins.peek()));
  }
  void pop() { values.pop(); mins.pop(); }
  int top() { return values.peek(); }
  int min() { return mins.peek(); }
}
js:
class MinStack {
  constructor() { this.values = []; this.mins = []; }
  push(x) {
    this.values.push(x);
    this.mins.push(this.mins.length ? Math.min(x, this.mins.at(-1)) : x);
  }
  pop() { this.values.pop(); this.mins.pop(); }
  top() { return this.values.at(-1); }
  min() { return this.mins.at(-1); }
}
```

```problem counter | Hits in the last five minutes | medium
hit(t) notes a visit at second t. count(t) returns how many visits there were in the last 300 seconds, so from t - 299 to t. Times never go back.
cls: HitCounter
op: HitCounter()
op: void hit(int t)
op: int count(int t)
test: HitCounter(); hit(1); hit(2); hit(3); count(4); hit(300); count(300); count(301) => [3, 4, 3]
test: HitCounter(); count(5) => [0]
test: HitCounter(); hit(10); hit(10); count(309); count(310) => [2, 0]
hint: Old visits never become interesting again. Which structure lets you throw away at the front?
hint: A queue with the times. When counting, first take out everything that is too old.
after: O(1) on average over time. With huge traffic you keep 300 counters, one per second, instead of single visits.
java:
class HitCounter {
  private final Queue<Integer> times = new ArrayDeque<>();
  HitCounter() {}
  void hit(int t) { times.add(t); }
  int count(int t) {
    while (!times.isEmpty() && times.peek() <= t - 300) times.poll();
    return times.size();
  }
}
js:
class HitCounter {
  constructor() { this.times = []; this.from = 0; }
  hit(t) { this.times.push(t); }
  count(t) {
    while (this.from < this.times.length && this.times[this.from] <= t - 300) this.from++;
    return this.times.length - this.from;
  }
}
```

```problem randset | Remove from the middle in O(1) | medium
A set where you can also ask for the element at any place, for example for a random choice. add and remove return whether something changed. size returns how many there are. has says whether it is there. All in O(1) on average.
cls: PickSet
op: PickSet()
op: boolean add(int x)
op: boolean remove(int x)
op: boolean has(int x)
op: int size()
op: int sumByPlace()
test: PickSet(); add(1); remove(2); add(2); size(); remove(1); has(1); add(2); sumByPlace() => [true, false, true, 2, true, false, false, 2]
test: PickSet(); add(5); add(6); add(7); remove(5); size(); sumByPlace() => [true, true, true, true, 2, 13]
test: PickSet(); sumByPlace(); add(3); remove(3); add(3); sumByPlace() => [0, true, true, true, 3]
hint: An array can give you any place at once. A map finds an element at once. sumByPlace just adds up the array from place 0 to size - 1.
hint: Removing from the middle of an array is expensive. Removing at the end is cheap.
hint: So move the last element to the free place, and correct its place in the map.
after: O(1) for add, remove and has. To pick randomly you take a random place of the array. sumByPlace is only here so that the tests can see your array.
java:
class PickSet {
  private final List<Integer> items = new ArrayList<>();
  private final Map<Integer, Integer> where = new HashMap<>();
  PickSet() {}
  boolean add(int x) {
    if (where.containsKey(x)) return false;
    where.put(x, items.size());
    items.add(x);
    return true;
  }
  boolean remove(int x) {
    Integer i = where.remove(x);
    if (i == null) return false;
    int last = items.remove(items.size() - 1);
    if (last != x) { items.set(i, last); where.put(last, i); }
    return true;
  }
  boolean has(int x) { return where.containsKey(x); }
  int size() { return items.size(); }
  int sumByPlace() {
    int sum = 0;
    for (int i = 0; i < items.size(); i++) sum += items.get(i);
    return sum;
  }
}
js:
class PickSet {
  constructor() { this.items = []; this.where = new Map(); }
  add(x) {
    if (this.where.has(x)) return false;
    this.where.set(x, this.items.length);
    this.items.push(x);
    return true;
  }
  remove(x) {
    if (!this.where.has(x)) return false;
    const i = this.where.get(x), last = this.items.pop();
    this.where.delete(x);
    if (last !== x) { this.items[i] = last; this.where.set(last, i); }
    return true;
  }
  has(x) { return this.where.has(x); }
  size() { return this.items.length; }
  sumByPlace() { return this.items.reduce((a, b) => a + b, 0); }
}
```

```quiz Why does an LRU cache need a DOUBLE linked list?
- So that you can walk backwards through it | Nobody walks here.
* So that you can take a node out in O(1) | Right. For that you need the node before it, and in a single linked list you would have to search for it.
- It uses less memory | It uses more: one extra pointer for each node.
```

?* How would you build an LRU cache?
A hash map from key to node, and a double linked list in the order of use. get finds the node through the map and moves it to the front. put adds at the front, and if it is full, the last node goes, in the list and in the map. All O(1).
?* How do you build a stack that gives the smallest in O(1)?
A second stack runs alongside and holds the smallest value up to each point. Push and pop always touch both. So after a pop the old smallest is back at once.
? How do you make such a cache safe for several threads?
The simplest is a lock around get and put, because get changes the order too. For high load: split it into parts with their own locks, or take a finished library such as Caffeine.
? LRU or LFU?
LRU throws out what wasn’t used for the longest time, LFU what was used least often. LRU is simpler. LFU protects things that are always popular, but needs counters and forgets slowly.
?+ How would you add an expiry time?
Store the time with each entry and check it in get. Old entries go when somebody asks for them, plus a clean-up from time to time, or a heap ordered by expiry.
