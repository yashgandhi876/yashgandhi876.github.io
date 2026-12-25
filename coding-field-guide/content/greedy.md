= The bill is 63. You pay with coins and always take the biggest one that fits: 50, 10, 2, 1. Four coins, perfect. You didn’t think ahead and still found the best way. That is greedy. But it only works because the coins are made for it.

## Take the best now, never look back

A greedy algorithm makes the choice that looks best **right now** and never takes it back. That makes it fast and short. The hard part isn’t the code. It is knowing whether the result is really the best.

@demo coins

With coins 1, 3 and 4 and the sum 6, greedy takes 4 + 1 + 1. Better would be 3 + 3. One example like this is enough to show that greedy is wrong. Then you need [dynamic programming](dp.html).

> Before you trust a greedy idea, try for one minute to break it with a small example.

## How to argue that it is right

**The exchange argument:** Take any best solution. Show that you can swap its first choice for the greedy one, without making it worse. Then you can do this again and again, until it is the greedy solution.

Example: as many meetings as possible in one room. Greedy: always take the one that **ends first**. Swap the first meeting of a best solution for the one that ends first. It ends no later, so all others still fit. Nothing got worse.

```code As many meetings as possible
java:
void main() {
  int[][] m = {{9, 12}, {9, 10}, {10, 11}, {11, 13}, {12, 14}};
  Arrays.sort(m, (a, b) -> Integer.compare(a[1], b[1]));        // by the end!
  int free = 0;
  for (int[] x : m) {
    if (x[0] < free) continue;
    System.out.println(x[0] + " to " + x[1]);
    free = x[1];
  }
}
js:
const m = [[9, 12], [9, 10], [10, 11], [11, 13], [12, 14]];
m.sort((a, b) => a[1] - b[1]);                                   // by the end!
let free = 0;
for (const [start, end] of m) {
  if (start < free) continue;
  console.log(start + ' to ' + end);
  free = end;
}
```

! To **merge** intervals you sort by start. To choose **as many as possible** you sort by end. This is easy to mix up.

```problem jump | Can you reach the end? | medium
You stand at place 0. Each number says how far you can jump at most from there. Can you reach the last place?
fn: boolean canReach(int[] nums)
test: [2, 3, 1, 1, 4] => true
test: [3, 2, 1, 0, 4] => false
test: [0] => true
test: [1, 0, 1] => false
test: [5, 0, 0, 0, 0] => true
hint: You don’t need to know which jumps. Only: how far can I get at most?
hint: Walk along it and keep the farthest place. If you stand on a place beyond it, you can’t get there.
after: O(n) time, O(1) space.
java:
boolean canReach(int[] nums) {
  int far = 0;
  for (int i = 0; i < nums.length; i++) {
    if (i > far) return false;
    far = Math.max(far, i + nums[i]);
  }
  return true;
}
js:
function canReach(nums) {
  let far = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > far) return false;
    far = Math.max(far, i + nums[i]);
  }
  return true;
}
```

```problem jumps | With how few jumps? | medium
The same jumping game. The end can always be reached. Return the smallest number of jumps.
fn: int fewest(int[] nums)
test: [2, 3, 1, 1, 4] => 2
test: [2, 3, 0, 1, 4] => 2
test: [0] => 0
test: [1, 1, 1, 1] => 3
test: [7, 0, 9, 6, 9, 6, 1, 7, 9, 0, 1, 2, 9, 0, 3] => 2
hint: With one jump you reach a range of places. With two jumps a bigger range. It is like the rings of a BFS.
hint: Keep the end of the current ring and the farthest place from it. At the end of the ring, count one jump.
after: O(n) time, O(1) space.
java:
int fewest(int[] nums) {
  int jumps = 0, end = 0, far = 0;
  for (int i = 0; i < nums.length - 1; i++) {
    far = Math.max(far, i + nums[i]);
    if (i == end) { jumps++; end = far; }
  }
  return jumps;
}
js:
function fewest(nums) {
  let jumps = 0, end = 0, far = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    far = Math.max(far, i + nums[i]);
    if (i === end) { jumps++; end = far; }
  }
  return jumps;
}
```

```problem remove | Remove as few as possible | medium
How many intervals do you have to remove at least, so that none overlap? Touching is fine: [1, 2] and [2, 3] don’t overlap.
fn: int toRemove(int[][] list)
test: [[1, 2], [2, 3], [3, 4], [1, 3]] => 1
test: [[1, 2], [1, 2], [1, 2]] => 2
test: [[1, 2], [2, 3]] => 0
test: [[1, 100], [11, 22], [1, 11], [2, 12]] => 2
hint: Turn the question round: how many can you keep?
hint: That is the meeting problem. Sort by the end.
after: O(n log n) time.
java:
int toRemove(int[][] list) {
  Arrays.sort(list, (a, b) -> Integer.compare(a[1], b[1]));
  int keep = 0, free = Integer.MIN_VALUE;
  for (int[] x : list) if (x[0] >= free) { keep++; free = x[1]; }
  return list.length - keep;
}
js:
function toRemove(list) {
  list.sort((a, b) => a[1] - b[1]);
  let keep = 0, free = -Infinity;
  for (const [start, end] of list) if (start >= free) { keep++; free = end; }
  return list.length - keep;
}
```

```problem fuel | Once around the circle | medium
Petrol stations stand in a circle. At station i you get gas[i], and the way to the next one costs cost[i]. You start with an empty tank. From which station can you drive all the way round? Return -1 if there is none. If there is one, there is only one.
fn: int start(int[] gas, int[] cost)
test: [1, 2, 3, 4, 5], [3, 4, 5, 1, 2] => 3
test: [2, 3, 4], [3, 4, 3] => -1
test: [5], [4] => 0
test: [5, 1, 2, 3, 4], [4, 4, 1, 5, 1] => 4
hint: If all petrol together is less than all costs, it can’t work.
hint: If you run dry between a and b, then no station in between works as a start either. So go on with b + 1.
after: O(n) time, O(1) space. The jump over all stations in between is what makes it fast.
java:
int start(int[] gas, int[] cost) {
  int total = 0, tank = 0, from = 0;
  for (int i = 0; i < gas.length; i++) {
    int d = gas[i] - cost[i];
    total += d;
    tank += d;
    if (tank < 0) { from = i + 1; tank = 0; }
  }
  return total < 0 ? -1 : from;
}
js:
function start(gas, cost) {
  let total = 0, tank = 0, from = 0;
  for (let i = 0; i < gas.length; i++) {
    const d = gas[i] - cost[i];
    total += d;
    tank += d;
    if (tank < 0) { from = i + 1; tank = 0; }
  }
  return total < 0 ? -1 : from;
}
```

```quiz You want to visit as many talks as possible in one day. Which one do you take first?
- The shortest one | It could lie exactly between two others and block both.
- The one that starts first | It might last all day.
* The one that ends first | Right. It leaves the most time for the rest.
```

?* What is a greedy algorithm?
It takes the best choice at each step and never takes it back. That is simple and fast, but only right if a locally best choice always fits into a best overall solution. For that I need a reason, for example an exchange argument.
?* What is the difference between greedy and dynamic programming?
Greedy makes one choice at each step and stays with it. Dynamic programming looks at all choices and uses stored results of smaller problems. If I find a counterexample to greedy, I go to dynamic programming.
? Do you know well-known greedy algorithms?
Dijkstra, Huffman coding, Kruskal and Prim for spanning trees, and choosing intervals by their end.
? When does greedy work for coins?
With usual coins such as 1, 2, 5, 10, 20, 50. With coins such as 1, 3, 4 it fails: 6 would become 4 + 1 + 1 instead of 3 + 3.
?+ How do you show quickly that a greedy idea is wrong?
With one small counterexample. I try few elements, extreme values, and cases where the best first choice blocks two good ones.
