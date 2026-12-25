= You are in a maze. At each fork you choose a way. If it is a dead end, you go back to the last fork and take the next one. You never have to think about the whole maze at once. That is backtracking.

## Recursion first

A function that calls itself needs two things: a **stop**, and a call with a **smaller** problem. The open calls wait on the call stack, like plates on a pile.

```code Watch the calls
java:
int fact(int n) {
  System.out.println("  ".repeat(4 - n) + "fact(" + n + ")");
  if (n == 1) return 1;                 // stop
  return n * fact(n - 1);               // smaller
}
void main() {
  System.out.println(fact(4));
}
js:
function fact(n) {
  console.log('  '.repeat(4 - n) + 'fact(' + n + ')');
  if (n === 1) return 1;                // stop
  return n * fact(n - 1);               // smaller
}
console.log(fact(4));
```

## Choose, go on, take back

```show The shape to remember
go(state):
    if finished: save a COPY of the state, return
    for each choice:
        if the choice is not allowed: next one
        choose
        go(state)
        take back
```

@demo subsets

> The most common mistake: saving the list itself instead of a **copy**. At the end the result is full of empty lists, because everything was taken back.

## Cut early

Backtracking tries a lot: 2ⁿ subsets, n! orders. The art is to notice early that a way can’t work. That is called **pruning**. Sorting often helps: if this number is already too big, all later ones are as well.

@demo queens

| Task | How many results | Cost |
|---|---|---|
| subsets | 2ⁿ | O(n · 2ⁿ) |
| orders (permutations) | n! | O(n · n!) |
| k of n | n over k | O(k · that) |

```problem subsets | All subsets | medium
All numbers are different. Return all subsets, also the empty one and the full one, in any order.
fn: List<List<Integer>> subsets(int[] nums)
any: deep
test: [1, 2, 3] => [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]
test: [0] => [[], [0]]
test: [] => [[]]
test: [5, 9] => [[], [5], [9], [5, 9]]
hint: Every state on the way is already a result. Save it at the start of each call.
hint: Only go on with numbers behind the last one. Then [1, 2] and [2, 1] don’t both appear.
after: O(n · 2ⁿ): there are 2ⁿ subsets, and copying one costs up to n.
java:
List<List<Integer>> out = new ArrayList<>();
List<List<Integer>> subsets(int[] nums) {
  go(nums, 0, new ArrayList<>());
  return out;
}
void go(int[] nums, int from, List<Integer> chosen) {
  out.add(new ArrayList<>(chosen));                // a copy
  for (int i = from; i < nums.length; i++) {
    chosen.add(nums[i]);
    go(nums, i + 1, chosen);
    chosen.remove(chosen.size() - 1);              // take back
  }
}
js:
function subsets(nums) {
  const out = [], chosen = [];
  const go = from => {
    out.push([...chosen]);                         // a copy
    for (let i = from; i < nums.length; i++) {
      chosen.push(nums[i]);
      go(i + 1);
      chosen.pop();                                // take back
    }
  };
  go(0);
  return out;
}
```

```problem perms | All orders | medium
All numbers are different. Return every possible order of them.
fn: List<List<Integer>> orders(int[] nums)
any: order
test: [1, 2, 3] => [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
test: [0, 1] => [[0, 1], [1, 0]]
test: [1] => [[1]]
hint: At each place, every number that isn’t used yet can come next.
hint: Remember what is used, for example in an array of booleans.
after: O(n · n!). For 10 numbers that is already 36 million steps.
java:
List<List<Integer>> out = new ArrayList<>();
List<List<Integer>> orders(int[] nums) {
  go(nums, new boolean[nums.length], new ArrayList<>());
  return out;
}
void go(int[] nums, boolean[] used, List<Integer> row) {
  if (row.size() == nums.length) { out.add(new ArrayList<>(row)); return; }
  for (int i = 0; i < nums.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    row.add(nums[i]);
    go(nums, used, row);
    row.remove(row.size() - 1);
    used[i] = false;
  }
}
js:
function orders(nums) {
  const out = [], row = [], used = new Set();
  const go = () => {
    if (row.length === nums.length) { out.push([...row]); return; }
    for (const x of nums) {
      if (used.has(x)) continue;
      used.add(x);
      row.push(x);
      go();
      row.pop();
      used.delete(x);
    }
  };
  go();
  return out;
}
```

```problem combsum | Reach the sum | medium
Which groups of numbers add up to target? You may use each number as often as you like. All numbers are positive and different. Return each group once.
fn: List<List<Integer>> groups(int[] nums, int target)
any: deep
test: [2, 3, 6, 7], 7 => [[2, 2, 3], [7]]
test: [2, 3, 5], 8 => [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
test: [2], 1 => []
test: [5], 10 => [[5, 5]]
hint: Like subsets, but you may take the same number again: go on with i, not with i + 1.
hint: Carry along what is still missing. If it is 0, save. If the next number is too big, stop (after sorting).
after: Exponential in the worst case. Sorting and stopping early cuts off most of it.
java:
List<List<Integer>> out = new ArrayList<>();
List<List<Integer>> groups(int[] nums, int target) {
  Arrays.sort(nums);
  go(nums, 0, target, new ArrayList<>());
  return out;
}
void go(int[] nums, int from, int rest, List<Integer> chosen) {
  if (rest == 0) { out.add(new ArrayList<>(chosen)); return; }
  for (int i = from; i < nums.length && nums[i] <= rest; i++) {
    chosen.add(nums[i]);
    go(nums, i, rest - nums[i], chosen);
    chosen.remove(chosen.size() - 1);
  }
}
js:
function groups(nums, target) {
  nums.sort((a, b) => a - b);
  const out = [], chosen = [];
  const go = (from, rest) => {
    if (rest === 0) { out.push([...chosen]); return; }
    for (let i = from; i < nums.length && nums[i] <= rest; i++) {
      chosen.push(nums[i]);
      go(i, rest - nums[i]);
      chosen.pop();
    }
  };
  go(0, target);
  return out;
}
```

```problem wordsearch | Find the word in the grid | medium
Can you write the word by going from letter to letter, up, down, left or right? You may use each box only once.
fn: boolean exists(char[][] board, String word)
test: [["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCCED" => true
test: [["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "SEE" => true
test: [["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCB" => false
test: [["A"]], "A" => true
test: [["A", "A"]], "AAA" => false
hint: Try each box as a start. From there go on with the next letter.
hint: Mark the box while you stand on it, for example with #. Take the mark back when you leave.
after: O(boxes · 3 to the power of the word length): from each box you can go on in at most three directions.
java:
boolean exists(char[][] board, String word) {
  for (int r = 0; r < board.length; r++)
    for (int c = 0; c < board[0].length; c++)
      if (go(board, word, r, c, 0)) return true;
  return false;
}
boolean go(char[][] b, String word, int r, int c, int k) {
  if (k == word.length()) return true;
  if (r < 0 || c < 0 || r == b.length || c == b[0].length || b[r][c] != word.charAt(k)) return false;
  b[r][c] = '#';                                          // choose
  boolean ok = go(b, word, r + 1, c, k + 1) || go(b, word, r - 1, c, k + 1)
            || go(b, word, r, c + 1, k + 1) || go(b, word, r, c - 1, k + 1);
  b[r][c] = word.charAt(k);                               // take back
  return ok;
}
js:
function exists(board, word) {
  const go = (r, c, k) => {
    if (k === word.length) return true;
    if (board[r]?.[c] !== word[k]) return false;
    board[r][c] = '#';                                    // choose
    const ok = go(r + 1, c, k + 1) || go(r - 1, c, k + 1) || go(r, c + 1, k + 1) || go(r, c - 1, k + 1);
    board[r][c] = word[k];                                // take back
    return ok;
  };
  return board.some((row, r) => row.some((_, c) => go(r, c, 0)));
}
```

```problem parens | All correct brackets | medium
Return all ways to write n pairs of round brackets correctly.
fn: List<String> brackets(int n)
any: order
test: 3 => ["((()))", "(()())", "(())()", "()(())", "()()()"]
test: 1 => ["()"]
test: 2 => ["(())", "()()"]
hint: Don’t build everything and check later. Only build what can still become correct.
hint: You may open as long as you have opened fewer than n. You may close as long as more are open than closed.
after: The number of results are the Catalan numbers: 1, 2, 5, 14, 42.
java:
List<String> out = new ArrayList<>();
List<String> brackets(int n) {
  go("", n, 0);
  return out;
}
void go(String s, int toOpen, int toClose) {
  if (toOpen == 0 && toClose == 0) { out.add(s); return; }
  if (toOpen > 0) go(s + "(", toOpen - 1, toClose + 1);
  if (toClose > 0) go(s + ")", toOpen, toClose - 1);
}
js:
function brackets(n) {
  const out = [];
  const go = (s, toOpen, toClose) => {
    if (!toOpen && !toClose) { out.push(s); return; }
    if (toOpen) go(s + '(', toOpen - 1, toClose + 1);
    if (toClose) go(s + ')', toOpen, toClose - 1);
  };
  go('', n, 0);
  return out;
}
```

```quiz Your result is a list of empty lists: [[], [], []]. What went wrong?
- The stop is missing | Then the program would never end.
* You saved the same list each time instead of a copy | Right. Everything was taken back from it later.
- You forgot to take back | Then the lists would be too long, not empty.
```

?* What is backtracking?
Trying all possibilities step by step: choose, go on, and take the choice back. As soon as a way can’t become right any more, I leave it. It is a depth-first search through a tree of choices.
?* How does recursion differ from a loop?
Anything can be written both ways. Recursion fits things that contain themselves, such as trees, and is often shorter. But each call needs space on the stack, so very deep recursion can overflow. A loop needs O(1).
?* Subsets, combinations, permutations: what is the difference?
Subsets: each element is in or out, 2ⁿ results. Combinations: k out of n, the order doesn’t matter. Permutations: all elements, the order matters, n! results.
? How do you avoid duplicates if the input has equal numbers?
I sort first. Then at each level I skip a number that equals the one before it: `if (i > from && nums[i] == nums[i - 1]) continue`.
? What is pruning?
Leaving a way early if it can’t lead to a result, for example because the sum is already too big. The worst case stays exponential, but in practice it saves most of the work.
?+ What is tail recursion? Does it help in Java or JavaScript?
The recursive call is the very last step, so the frame could be reused. Java doesn’t do that. In JavaScript the standard mentions it, but of the big engines only Safari’s does it. I use a loop if it could get deep.
