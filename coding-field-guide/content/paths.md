= In the morning: socks before shoes, trousers before belt. The shirt can come at any time. Nobody gave you a list from 1 to 8, only rules “this before that”. Making an order from such rules is called topological sort.

## Order: topological sort

Count for each node how many others must come **before** it. Who has 0 can start. Take it, and tell everyone who was waiting for it: one less. Who reaches 0 now is next.

@demo topo

If at the end somebody is left, they wait for each other in a circle. Then there is **no** order.

```code Which order?
java:
void main() {
  String[] name = {"socks", "shoes", "trousers", "belt"};
  int[][] before = {{0, 1}, {2, 1}, {2, 3}};              // first, then
  int[] waits = new int[4];
  for (int[] b : before) waits[b[1]]++;
  Queue<Integer> free = new ArrayDeque<>();
  for (int i = 0; i < 4; i++) if (waits[i] == 0) free.add(i);
  while (!free.isEmpty()) {
    int x = free.poll();
    System.out.println(name[x]);
    for (int[] b : before) if (b[0] == x && --waits[b[1]] == 0) free.add(b[1]);
  }
}
js:
const name = ['socks', 'shoes', 'trousers', 'belt'];
const before = [[0, 1], [2, 1], [2, 3]];                  // first, then
const waits = [0, 0, 0, 0];
for (const [, b] of before) waits[b]++;
const free = [0, 1, 2, 3].filter(i => waits[i] === 0);
while (free.length) {
  const x = free.shift();
  console.log(name[x]);
  for (const [a, b] of before) if (a === x && --waits[b] === 0) free.push(b);
}
```

Real life is full of it: build tools, package managers, spreadsheets that calculate cells in the right order.

## Cheapest way: Dijkstra

Now roads have different lengths, and rings no longer help. Dijkstra’s idea: always go on from the place that you can reach **most cheaply** so far. For this place the price is final, because every other way is already more expensive.

@demo dijkstra

You need a [heap](heap.html) for “the cheapest next”. Cost: O(edges · log nodes).

! Dijkstra fails with **negative** costs. Then a detour could make something cheaper later. Bellman-Ford can handle that, in O(nodes · edges).

| Situation | Take |
|---|---|
| each step costs the same | BFS |
| costs of 0 or more | Dijkstra |
| negative costs possible | Bellman-Ford |
| between all pairs, few nodes | Floyd-Warshall, O(n³) |

## Groups: union find

“Are these two in the same group?” Everyone points to somebody, and at the end stands the **boss** of the group. Two groups become one if one boss points to the other.

@demo union

```code Union find
java:
int[] boss;
int find(int x) { return boss[x] == x ? x : (boss[x] = find(boss[x])); }   // and shorten the way
boolean join(int a, int b) {
  a = find(a); b = find(b);
  if (a == b) return false;                  // already together
  boss[a] = b;
  return true;
}
void main() {
  boss = new int[]{0, 1, 2, 3, 4};
  System.out.println(join(0, 1) + " " + join(1, 2) + " " + join(0, 2));
  System.out.println((find(0) == find(2)) + " " + (find(0) == find(4)));
}
js:
const boss = [0, 1, 2, 3, 4];
const find = x => boss[x] === x ? x : (boss[x] = find(boss[x]));           // and shorten the way
function join(a, b) {
  a = find(a); b = find(b);
  if (a === b) return false;                 // already together
  boss[a] = b;
  return true;
}
console.log(join(0, 1) + ' ' + join(1, 2) + ' ' + join(0, 2));
console.log((find(0) === find(2)) + ' ' + (find(0) === find(4)));
```

If you shorten the ways and always hang the smaller group under the bigger one, each question costs practically O(1).

```problem courses | Can you finish all courses? | medium
There are n courses, 0 to n - 1. A pair [a, b] means: before a you need b. Is there an order in which you can take all of them?
fn: boolean canFinish(int n, int[][] needs)
test: 2, [[1, 0]] => true
test: 2, [[1, 0], [0, 1]] => false
test: 3, [] => true
test: 4, [[1, 0], [2, 0], [3, 1], [3, 2]] => true
test: 3, [[0, 1], [1, 2], [2, 0]] => false
hint: The question is really: is there a circle?
hint: Take all courses that need nothing. Count how many you can take. Are they all?
after: O(courses + pairs).
java:
boolean canFinish(int n, int[][] needs) {
  List<List<Integer>> next = new ArrayList<>();
  int[] waits = new int[n];
  for (int i = 0; i < n; i++) next.add(new ArrayList<>());
  for (int[] p : needs) { next.get(p[1]).add(p[0]); waits[p[0]]++; }
  Queue<Integer> free = new ArrayDeque<>();
  for (int i = 0; i < n; i++) if (waits[i] == 0) free.add(i);
  int done = 0;
  while (!free.isEmpty()) {
    done++;
    for (int x : next.get(free.poll())) if (--waits[x] == 0) free.add(x);
  }
  return done == n;
}
js:
function canFinish(n, needs) {
  const next = Array.from({ length: n }, () => []), waits = Array(n).fill(0);
  for (const [a, b] of needs) { next[b].push(a); waits[a]++; }
  const free = [];
  for (let i = 0; i < n; i++) if (!waits[i]) free.push(i);
  for (let i = 0; i < free.length; i++)                 // free grows while we walk along it
    for (const x of next[free[i]]) if (--waits[x] === 0) free.push(x);
  return free.length === n;
}
```

```problem network | How long until everyone knows? | medium
A message starts at node k. Each entry [a, b, t] says: from a to b it takes t. Nodes are 1 to n. After how long has everyone got it? Return -1 if somebody never does.
fn: int delay(int[][] times, int n, int k)
test: [[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2 => 2
test: [[1, 2, 1]], 2, 1 => 1
test: [[1, 2, 1]], 2, 2 => -1
test: [[1, 2, 10], [1, 3, 1], [3, 2, 2], [2, 4, 1]], 4, 1 => 4
hint: You need the cheapest way to every node: Dijkstra. The answer is the biggest of these.
hint: Put [cost, node] into the heap. If you take out a node that is already done, skip it.
after: O(edges · log edges). In JavaScript this page gives you a Heap class, see the chapter on heaps.
java:
int delay(int[][] times, int n, int k) {
  Map<Integer, List<int[]>> next = new HashMap<>();
  for (int[] t : times) next.computeIfAbsent(t[0], x -> new ArrayList<>()).add(new int[]{t[1], t[2]});
  Map<Integer, Integer> done = new HashMap<>();
  PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
  heap.add(new int[]{0, k});
  int last = 0;
  while (!heap.isEmpty()) {
    int[] top = heap.poll();
    if (done.containsKey(top[1])) continue;
    done.put(top[1], top[0]);
    last = top[0];
    for (int[] e : next.getOrDefault(top[1], List.of())) heap.add(new int[]{top[0] + e[1], e[0]});
  }
  return done.size() == n ? last : -1;
}
js:
function delay(times, n, k) {
  const next = new Map(), done = new Set(), heap = new Heap((a, b) => a[0] - b[0]);
  for (const [a, b, t] of times) { if (!next.has(a)) next.set(a, []); next.get(a).push([b, t]); }
  heap.push([0, k]);
  let last = 0;
  while (heap.size) {
    const [cost, node] = heap.pop();
    if (done.has(node)) continue;
    done.add(node);
    last = cost;
    for (const [b, t] of next.get(node) || []) heap.push([cost + t, b]);
  }
  return done.size === n ? last : -1;
}
```

```problem extra | The one road too many | medium
Roads are added one after the other between places 1 to n. Which road is the first one to connect two places that were already connected? There is always one.
fn: int[] extraRoad(int[][] roads)
test: [[1, 2], [1, 3], [2, 3]] => [2, 3]
test: [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]] => [1, 4]
test: [[1, 2], [3, 4], [2, 3], [1, 4]] => [1, 4]
hint: Before you add a road: are both ends already in the same group?
hint: Union find answers exactly this. If both have the same boss, this is the road.
after: Practically O(n). With a new BFS for each road it would be O(n²).
java:
int[] boss;
int[] extraRoad(int[][] roads) {
  boss = new int[roads.length + 2];
  for (int i = 0; i < boss.length; i++) boss[i] = i;
  for (int[] r : roads) {
    int a = find(r[0]), b = find(r[1]);
    if (a == b) return r;
    boss[a] = b;
  }
  return new int[0];
}
int find(int x) { return boss[x] == x ? x : (boss[x] = find(boss[x])); }
js:
function extraRoad(roads) {
  const boss = Array.from({ length: roads.length + 2 }, (_, i) => i);
  const find = x => boss[x] === x ? x : (boss[x] = find(boss[x]));
  for (const r of roads) {
    const a = find(r[0]), b = find(r[1]);
    if (a === b) return r;
    boss[a] = b;
  }
  return [];
}
```

```problem order | Give me one order | medium
Now return an order in which all n courses can be taken. If several are free, take the one with the smallest number first. Return an empty list if it is impossible.
fn: int[] order(int n, int[][] needs)
test: 4, [[1, 0], [2, 0], [3, 1], [3, 2]] => [0, 1, 2, 3]
test: 2, [[0, 1]] => [1, 0]
test: 1, [] => [0]
test: 2, [[1, 0], [0, 1]] => []
test: 4, [[0, 3], [1, 3]] => [2, 3, 0, 1]
hint: Same as before, but write down what you take.
hint: “The smallest free one” calls for a heap instead of a queue.
after: O((n + pairs) · log n) because of the heap. Without the wish for the smallest it is O(n + pairs).
java:
int[] order(int n, int[][] needs) {
  List<List<Integer>> next = new ArrayList<>();
  int[] waits = new int[n], out = new int[n];
  for (int i = 0; i < n; i++) next.add(new ArrayList<>());
  for (int[] p : needs) { next.get(p[1]).add(p[0]); waits[p[0]]++; }
  PriorityQueue<Integer> free = new PriorityQueue<>();
  for (int i = 0; i < n; i++) if (waits[i] == 0) free.add(i);
  int k = 0;
  while (!free.isEmpty()) {
    int x = free.poll();
    out[k++] = x;
    for (int y : next.get(x)) if (--waits[y] == 0) free.add(y);
  }
  return k == n ? out : new int[0];
}
js:
function order(n, needs) {
  const next = Array.from({ length: n }, () => []), waits = Array(n).fill(0), out = [], free = new Heap();
  for (const [a, b] of needs) { next[b].push(a); waits[a]++; }
  for (let i = 0; i < n; i++) if (!waits[i]) free.push(i);
  while (free.size) {
    const x = free.pop();
    out.push(x);
    for (const y of next[x]) if (--waits[y] === 0) free.push(y);
  }
  return out.length === n ? out : [];
}
```

```quiz A navigation app looks for the fastest road. Roads take different times. What fits?
- BFS | It counts roads, not minutes. Three short roads can be faster than one long one.
* Dijkstra | Right. Costs are different and never negative.
- Topological sort | That makes orders, not ways.
```

?* What is topological sorting?
An order of the nodes of a directed graph in which each edge points forward. It only exists without circles. I take nodes that nobody has to come before, and lower the counters of their followers. O(n + e). Used in build tools and for course plans.
?* How does Dijkstra’s algorithm work?
It keeps the best known cost for each node. Again and again it takes the open node with the lowest cost from a heap, marks it as final, and improves its neighbours. With a heap O(e log n). It needs costs that are not negative.
? Why does Dijkstra not work with negative costs?
It marks the cheapest node as final. With a negative edge, a way that looks more expensive could still become cheaper later. Bellman-Ford checks all edges n - 1 times and can also find negative circles.
? What is union find?
A structure for groups. find gives the boss of an element, union joins two groups. With short ways and joining by size, both are practically O(1). Good if connections only get added.
?+ What is a minimum spanning tree?
The cheapest set of edges that connects all nodes. Kruskal: sort the edges by cost and take each one that joins two different groups, with union find. Prim: grow from one node with a heap.
?+ What does A* do differently?
It adds a guess of the rest of the way to the cost, for example the straight line. So it searches towards the goal first. If the guess is never too high, the result is still the best one.
