= In the emergency room it doesn’t matter who came first. The most urgent patient goes in. When they are done, again the most urgent one. Nobody needs a complete sorted list of all patients. That is a heap.

## What it can do

| Do this | Cost |
|---|---|
| look at the smallest | O(1) |
| add one | O(log n) |
| take the smallest out | O(log n) |
| build from n elements | O(n) |
| search for any element | O(n) |

A **min-heap** gives the smallest first, a **max-heap** the biggest. In Java it is called `PriorityQueue` and is a min-heap by default.

## How it works inside

The rule is weak: **each parent is not bigger than its children**. Left and right have no order between them. That is why it is cheaper than a sorted tree.

It needs no nodes and arrows. An array is enough: the children of place i are at `2i + 1` and `2i + 2`.

@demo heap

- **Add**: put it at the end and let it climb while it is smaller than its parent.
- **Take out**: the first one goes. The last one jumps to the top and sinks, always towards the smaller child.

```code Smallest first
java:
void main() {
  PriorityQueue<Integer> heap = new PriorityQueue<>();
  for (int x : new int[]{5, 1, 8, 3}) heap.add(x);
  while (!heap.isEmpty()) System.out.println(heap.poll());
}
js:
const heap = new Heap();                       // JavaScript has none, this page gives you one
for (const x of [5, 1, 8, 3]) heap.push(x);
while (heap.size) console.log(heap.pop());
```

| | Java | JavaScript, on this page |
|---|---|---|
| smallest first | `new PriorityQueue<>()` | `new Heap()` |
| own order | `new PriorityQueue<>((a, b) -> …)` | `new Heap((a, b) => …)` |
| add, look, take | `add`, `peek`, `poll` | `push`, `peek`, `pop` |
| how many | `size()` | `size` |

! JavaScript has no built-in heap. In an interview ask: “May I assume a heap class?” Mostly you may. If not, you should be able to write the climbing and sinking from the picture above.

## Top K: the trick with the small heap

You want the 3 biggest of a million. Sorting everything is too much. Keep a **min-heap with 3 elements**. The smallest of the best three is at the door. If a bigger one comes, the one at the door has to go.

! It sounds upside down: for the K **biggest** you need a **min**-heap. The element that you would throw out next must be on top.

```problem kthbig | The k-th biggest | medium
Return the k-th biggest number, counted with duplicates. Don’t sort the whole list.
fn: int kthBiggest(int[] nums, int k)
test: [3, 2, 1, 5, 6, 4], 2 => 5
test: [3, 2, 3, 1, 2, 4, 5, 5, 6], 4 => 4
test: [1], 1 => 1
test: [7, 7, 7], 2 => 7
hint: Keep only the k biggest seen so far.
hint: A min-heap with k elements. If it gets bigger than k, throw out the smallest.
after: O(n log k) time, O(k) space. Quickselect does it in O(n) on average.
java:
int kthBiggest(int[] nums, int k) {
  PriorityQueue<Integer> best = new PriorityQueue<>();
  for (int x : nums) {
    best.add(x);
    if (best.size() > k) best.poll();
  }
  return best.peek();
}
js:
function kthBiggest(nums, k) {
  const best = new Heap();
  for (const x of nums) {
    best.push(x);
    if (best.size > k) best.pop();
  }
  return best.peek();
}
```

```problem topk | The k most frequent | medium
Return the k numbers that appear most often, in any order. The answer is always clear.
fn: int[] topK(int[] nums, int k)
any: order
test: [1, 1, 1, 2, 2, 3], 2 => [1, 2]
test: [1], 1 => [1]
test: [4, 4, 5, 5, 5, 6], 1 => [5]
test: [-1, -1, 2, 2, 2, 7], 2 => [2, -1]
hint: First count with a map.
hint: A number can appear at most n times. So you can make a bucket for each count and need no sorting.
after: With buckets O(n). With a heap O(n log k). Both answers are fine.
java:
int[] topK(int[] nums, int k) {
  Map<Integer, Integer> count = new HashMap<>();
  for (int x : nums) count.merge(x, 1, Integer::sum);
  PriorityQueue<Integer> best = new PriorityQueue<>(Comparator.comparing(count::get));
  for (int x : count.keySet()) {
    best.add(x);
    if (best.size() > k) best.poll();
  }
  int[] out = new int[k];
  for (int i = 0; i < k; i++) out[i] = best.poll();
  return out;
}
js:
function topK(nums, k) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);
  const buckets = [];
  for (const [x, n] of count) (buckets[n] ||= []).push(x);
  const out = [];
  for (let n = buckets.length - 1; out.length < k; n--) out.push(...(buckets[n] || []));
  return out;
}
```

```problem ropes | Join the ropes | medium
Joining two ropes costs as much as both are long together. Join all ropes into one as cheaply as possible and return the cost.
fn: int cheapest(int[] ropes)
test: [4, 3, 2, 6] => 29
test: [1, 2, 3] => 9
test: [5] => 0
test: [1, 1, 1, 1] => 8
hint: A rope you join early is paid for again in every later step. So which ones should come first?
hint: Always join the two shortest. The new rope goes back into the heap.
after: O(n log n). Huffman coding, used for compression, works the same way.
java:
int cheapest(int[] ropes) {
  PriorityQueue<Integer> heap = new PriorityQueue<>();
  for (int r : ropes) heap.add(r);
  int cost = 0;
  while (heap.size() > 1) {
    int joined = heap.poll() + heap.poll();
    cost += joined;
    heap.add(joined);
  }
  return cost;
}
js:
function cheapest(ropes) {
  const heap = new Heap();
  for (const r of ropes) heap.push(r);
  let cost = 0;
  while (heap.size > 1) {
    const joined = heap.pop() + heap.pop();
    cost += joined;
    heap.push(joined);
  }
  return cost;
}
```

```problem median | The middle of a stream | hard
Numbers come in one by one. At any time you should be able to tell the median: the middle value, or the average of both middle values.
cls: Median
op: Median()
op: void add(int x)
op: double get()
test: Median(); add(1); add(2); get(); add(3); get() => [1.5, 2]
test: Median(); add(5); get() => [5]
test: Median(); add(6); add(10); add(2); get(); add(6); get(); add(5); get() => [6, 6, 6]
test: Median(); add(-1); add(-2); get(); add(-3); add(-4); get() => [-1.5, -2.5]
hint: You only need the middle. Split the numbers into a small half and a big half.
hint: The biggest of the small half and the smallest of the big half are in the middle. Which heaps give you exactly these?
hint: Let the small half always have the same size or one more.
after: add costs O(log n), get O(1).
java:
class Median {
  private final PriorityQueue<Integer> small = new PriorityQueue<>(Comparator.reverseOrder());
  private final PriorityQueue<Integer> big = new PriorityQueue<>();
  Median() {}
  void add(int x) {
    small.add(x);
    big.add(small.poll());                       // the biggest small one moves over
    if (big.size() > small.size()) small.add(big.poll());
  }
  double get() {
    return small.size() > big.size() ? small.peek() : (small.peek() + big.peek()) / 2.0;
  }
}
js:
class Median {
  constructor() {
    this.small = new Heap((a, b) => b - a);       // biggest first
    this.big = new Heap();
  }
  add(x) {
    this.small.push(x);
    this.big.push(this.small.pop());              // the biggest small one moves over
    if (this.big.size > this.small.size) this.small.push(this.big.pop());
  }
  get() {
    const { small, big } = this;
    return small.size > big.size ? small.peek() : (small.peek() + big.peek()) / 2;
  }
}
```

```quiz You want the 10 biggest of a billion numbers. Which heap do you keep?
- A max-heap with all numbers | It would need a billion places.
* A min-heap with 10 numbers | Right. The weakest of the best ten is on top and can be thrown out in no time.
- A max-heap with 10 numbers | On top is the best one. But you have to find the weakest.
```

?* What is a heap?
A binary tree in an array where no parent is bigger than its children (min-heap). So the smallest is always at the top. Looking costs O(1), adding and removing O(log n), building O(n).
?* How do you find the k biggest elements?
With a min-heap of size k: add each number, and if there are more than k, throw out the smallest. O(n log k). For very big data it only needs k places in memory. Quickselect finds the k-th one in O(n) on average.
?* What is the difference between a heap and a binary search tree?
In a heap only parent and child are in order, in a search tree everything is. The heap gives the smallest at once and is cheap to build. The tree can search, give ranges and all values sorted.
? Why is building a heap O(n) and not O(n log n)?
You start in the middle and let elements sink. Most nodes are near the bottom and can only sink a little. Added up that is less than 2n steps.
? Is a PriorityQueue sorted if I print it?
No. Only the first element is sure to be the smallest. For sorted output I take one after the other with poll.
?+ How do you find the median of a stream?
Two heaps: a max-heap for the small half and a min-heap for the big half. Their sizes differ by at most one. The median is at the top. Adding costs O(log n).
