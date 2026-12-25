= A doctor hears “fever, cough, sore throat” and doesn’t go through all diseases in the world. The signs point somewhere. It is the same with coding problems: single words in the text point to a pattern.

## Signs in the text

| The text says | Think of |
|---|---|
| sorted, find | [binary search](binary.html), [two pointers](pointers.html) |
| pair with a sum | [hash map](hash.html), or two pointers if sorted |
| longest / shortest part, neighbours | [sliding window](window.html) |
| sum from i to j, many questions | [prefix sums](arrays.html) |
| k biggest, k nearest, k most frequent | [heap](heap.html) |
| brackets, undo, next bigger one | [stack](stack.html) |
| meetings, times, overlaps | [sort the intervals](sorting.html) |
| all possible, every combination | [backtracking](backtrack.html) |
| shortest way, fewest steps | [BFS](graphs.html) |
| before, depends on, order | [topological sort](paths.html) |
| connected, groups, same network | [union find](paths.html) or DFS |
| how many ways, smallest number of, best value | [dynamic programming](dp.html) |
| begins with, autocomplete | [trie](trie.html) |
| O(1) space with pairs | [xor](bits.html), fast and slow |

@demo finder

## The limits tell you the cost

n up to 20? You may try everything. Up to 5,000? O(n²) is fine. Up to 100,000? You need O(n log n) or better. See [How fast is it?](bigo.html).

## If nothing fits

1. Do a small example by hand and watch what **your head** does.
2. Say the simple way. What does it calculate twice?
3. Ask: would it be easier if it were **sorted**?
4. Ask: what would I like to look up **at once**? Put it into a map.
5. Turn it round: not “what do I remove?”, but “what do I keep?” Not from the start, but from the end.
6. Solve an easier version: only two elements, only positive numbers, only one direction.

> Patterns are tools, not answers. Nobody expects you to have seen every problem. But you should notice quickly which tools don’t fit.

## Practice: name the pattern

```quiz “Find the length of the longest substring with at most two different characters.”
* Sliding window | Right. Longest, neighbours, and a rule that gets easier when you shrink.
- Dynamic programming | Possible, but more than you need. The part is made of neighbours.
- Hash map alone | You need one for counting, but the moving frame is the main idea.
```

```quiz “Given tasks and which must be finished before which, can all of them be done?”
- Dijkstra | Nothing here has a cost.
* Topological sort | Right. “Before” gives directions, and the question is whether there is a circle.
- Heap | You could use one for the order, but it doesn’t answer the question.
```

```quiz “A list of a million numbers. Return the 100 nearest to zero.”
- Sort everything | It works, but O(n log n) and all million in memory.
* A heap with 100 elements | Right. O(n log k), and only 100 places.
- Binary search | The list isn’t sorted.
```

```quiz “How many different ways are there to pay 100 with these coins?”
- Greedy | It finds one way, not the number of ways.
- Backtracking | It would find them all, but one after the other. Far too slow.
* Dynamic programming | Right. “How many ways”, and the same rest comes up again and again.
```

```quiz “The least capacity of a ship so that all packages arrive within D days.”
* Binary search on the answer | Right. If a ship is big enough, every bigger one is too. And checking one size is easy.
- Sorting the packages | They must be loaded in the given order.
- Union find | There are no groups here.
```

```problem ship | The smallest ship | medium
Packages must be loaded in the given order. Every day the ship leaves once and can carry at most its capacity. What is the lowest capacity with which all are gone in `days` days?
fn: int capacity(int[] weights, int days)
test: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5 => 15
test: [3, 2, 2, 4, 1, 4], 3 => 6
test: [1, 2, 3, 1, 1], 4 => 3
test: [10], 1 => 10
hint: Which sign in the text? “The lowest … with which it still works.”
hint: At least the heaviest package, at most the sum of all.
hint: To check one capacity, load greedily and count the days.
after: O(n · log(sum)).
java:
int capacity(int[] weights, int days) {
  int lo = 0, hi = 0;
  for (int w : weights) { lo = Math.max(lo, w); hi += w; }
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2, need = 1, load = 0;
    for (int w : weights) {
      if (load + w > mid) { need++; load = 0; }
      load += w;
    }
    if (need <= days) hi = mid; else lo = mid + 1;
  }
  return lo;
}
js:
function capacity(weights, days) {
  let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let need = 1, load = 0;
    for (const w of weights) {
      if (load + w > mid) { need++; load = 0; }
      load += w;
    }
    if (need <= days) hi = mid; else lo = mid + 1;
  }
  return lo;
}
```

```problem twokinds | At most two kinds | medium
You walk along fruit trees and have two baskets, each for only one kind. You start anywhere, pick one fruit from every tree, and stop when a third kind comes. How many fruits can you get at most?
fn: int fruits(int[] trees)
test: [1, 2, 1] => 3
test: [0, 1, 2, 2] => 3
test: [1, 2, 3, 2, 2] => 4
test: [3, 3, 3, 1, 2, 1, 1, 2, 3, 3, 4] => 5
test: [7] => 1
hint: Translate the story: what is the longest part with at most two different numbers?
hint: A window with counters for each kind. If there are three kinds, shrink from the left.
after: O(n) time. The hard part is to see the window behind the story.
java:
int fruits(int[] trees) {
  Map<Integer, Integer> count = new HashMap<>();
  int left = 0, best = 0;
  for (int right = 0; right < trees.length; right++) {
    count.merge(trees[right], 1, Integer::sum);
    while (count.size() > 2) {
      int kind = trees[left++];
      if (count.merge(kind, -1, Integer::sum) == 0) count.remove(kind);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
js:
function fruits(trees) {
  const count = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < trees.length; right++) {
    count.set(trees[right], (count.get(trees[right]) || 0) + 1);
    while (count.size > 2) {
      const kind = trees[left++], rest = count.get(kind) - 1;
      if (rest) count.set(kind, rest); else count.delete(kind);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

?* How do you find the right approach to a new problem?
First a small example and the simple way with its cost. Then I look for signs: sorted, neighbours, k biggest, shortest way, how many ways. The limits tell me what cost I need. And I ask what the simple way calculates twice.
? How do you choose a data structure?
By what I do most often. Looking up by key: hash map. Always the smallest: heap. Order and ranges: search tree. The last one first: stack. First come, first served: queue. Access by place: array.
? What if several patterns fit?
I compare cost and how hard they are to write. If both are good enough, I take the simpler one and mention the other.
?+ Your solution uses O(n) space. Can you do without?
I check whether I may change the input, sort it, use two pointers, or only keep the last values. Often there is a trade: less memory for more time.
