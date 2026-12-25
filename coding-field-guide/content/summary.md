Read this the evening before.
## Six steps for every problem
1. Repeat it and ask: empty, negative, how big, sorted?
2. A small example by hand.
3. The simple way, with its cost.
4. The better way: what is calculated twice?
5. Code it and talk.
6. Test: your example, empty, one element, all the same.
## What things cost
| Structure | Fast | Slow |
|---|---|---|
| Array | place i, add at the end: O(1) | insert at the front, search: O(n) |
| Hash map, hash set | get, put, contains: O(1) on average | order, ranges |
| Linked list | add or remove at a node you hold: O(1) | place i: O(n) |
| Balanced search tree | search, insert, next, range: O(log n) | – |
| Heap | look at the smallest: O(1), add and take: O(log n) | search: O(n) |
| Trie | word or beginning: O(length) | memory |
## Sorting
| | Normal | Worst | Space | Stable |
|---|---|---|---|---|
| Merge | O(n log n) | O(n log n) | O(n) | yes |
| Quick | O(n log n) | O(n²) | O(log n) | no |
| Heap | O(n log n) | O(n log n) | O(1) | no |
| Insertion | O(n²), O(n) if nearly sorted | O(n²) | O(1) | yes |
## Sign and pattern
| In the text | Take |
|---|---|
| sorted + find | binary search |
| pair with a sum | hash map, or two pointers if sorted |
| longest or shortest part with neighbours | sliding window |
| sum from i to j | prefix sums |
| k biggest | heap with k elements |
| brackets, next bigger one | stack |
| overlapping times | sort by start; for as many as possible, by end |
| all combinations | backtracking |
| shortest way, equal steps | BFS |
| shortest way, different costs | Dijkstra |
| this before that | topological sort |
| connected or not | DFS or union find |
| how many ways, best value | dynamic programming |
| words that begin with | trie |
## n is at most … so you may use
- 20: try everything, O(2ⁿ)
- 5,000: O(n²)
- 100,000: O(n log n)
- a billion: O(log n)
## Shapes to know by heart
```show Binary search: the first yes
lo = 0, hi = n
while lo < hi:
    mid = (lo + hi) / 2, rounded down
    if yes(mid): hi = mid  else: lo = mid + 1
```
```show Sliding window
for right in 0 … n-1:
    take in right
    while the rule is broken: let go of left, left++
    measure
```
```show Backtracking
go(state):
    if finished: save a copy, return
    for each choice: choose, go, take back
```
```show BFS
queue = [start], seen = {start}
while queue is not empty:
    for everyone who is in it now:
        for each neighbour not in seen: add to seen AND queue
    steps++
```
```show Dynamic programming
1. What does f(i) mean, in one sentence?
2. What was the last choice? → formula
3. Start values
4. Order, and where is the answer?
```
## Mistakes that cost the most
- `lo + hi` overflows in Java: `lo + (hi - lo) / 2`.
- JavaScript `sort()` without a function sorts as text.
- Saving the list instead of a copy in backtracking.
- Marking as seen when taking out of the queue, not when putting in.
- Checking a search tree only against the direct children.
- Losing the rest of the list when you turn an arrow.
- Trusting greedy without trying to break it.
## One line for each question
- **Hash map:** hash, bucket, equals. O(1) on average, O(n) at worst.
- **Stable sort:** equal ones keep their order.
- **Heap or search tree?** Heap: only the smallest. Tree: everything in order.
- **BFS or DFS?** BFS: ring by ring, shortest way. DFS: into the depth, less code.
- **Greedy or DP?** Greedy never looks back. DP looks at all choices and remembers.
- **Memo or table?** From above with recursion, or from below with loops.
