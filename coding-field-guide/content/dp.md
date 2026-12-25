= What is 1 + 1 + 1 + 1 + 1? Five. And one more? Six, at once. You didn’t count again from the start. You **remembered** the last result. That is all that dynamic programming is.

## The same work, again and again

You climb stairs, one or two steps at a time. How many ways are there to step 5? The last move came from step 4 or step 3. So: ways(5) = ways(4) + ways(3).

As a simple recursion this calculates the same values many times:

@demo calls

For step 40 that is more than 300 million calls. But there are only 40 different questions! So write down each answer once.

## Two ways to write it down

```code From above, and from below
java:
long ways(int n, long[] memo) {                    // from above: recursion + notes
  if (n <= 1) return 1;
  if (memo[n] != 0) return memo[n];
  return memo[n] = ways(n - 1, memo) + ways(n - 2, memo);
}
long table(int n) {                                // from below: fill a table
  long[] w = new long[n + 1];
  w[0] = w[1] = 1;
  for (int i = 2; i <= n; i++) w[i] = w[i - 1] + w[i - 2];
  return w[n];
}
void main() {
  System.out.println(ways(40, new long[41]) + " " + table(40));
}
js:
function ways(n, memo = {}) {                      // from above: recursion + notes
  if (n <= 1) return 1;
  return memo[n] ??= ways(n - 1, memo) + ways(n - 2, memo);
}
function table(n) {                                // from below: fill a table
  const w = [1, 1];
  for (let i = 2; i <= n; i++) w[i] = w[i - 1] + w[i - 2];
  return w[n];
}
console.log(ways(40) + ' ' + table(40));
```

**Memoization** (from above) is often easier to find: write the recursion, add a note. **Tabulation** (from below) needs no call stack and often lets you save memory: here you only ever need the last two values.

## Four questions

1. **State:** What does `f(i)` mean? Say it in one full sentence.
2. **Step:** How do I get `f(i)` from smaller ones? What was the **last choice**?
3. **Start:** What do I know without calculating?
4. **Order:** Which values must be there first? And where is the answer?

@demo coindp

~ “Let f(i) be the best result for the first i houses. For house i I have two choices: skip it, then it is f(i - 1), or take it, then it is f(i - 2) plus its value.”

> If you can’t say question 1 in one sentence, don’t start to code yet. This is where most people get lost.

## How do you recognise it?

- “How many ways…”, “the smallest / biggest number of…”, “is it possible to…”
- You make choices, and the same rest comes up again on different ways.
- Greedy fails, and trying everything is too slow.

```problem stairs | Climb the stairs | easy
You take one or two steps at a time. In how many ways can you get to step n?
fn: int ways(int n)
test: 2 => 2
test: 3 => 3
test: 1 => 1
test: 10 => 89
test: 30 => 1346269
hint: Where can the last move come from?
hint: You only need the last two values.
after: O(n) time, O(1) space.
java:
int ways(int n) {
  int before = 1, now = 1;
  for (int i = 2; i <= n; i++) {
    int next = before + now;
    before = now;
    now = next;
  }
  return now;
}
js:
function ways(n) {
  let before = 1, now = 1;
  for (let i = 2; i <= n; i++) [before, now] = [now, before + now];
  return now;
}
```

```problem robber | Not two neighbours | medium
Houses stand in a row with money in them. You must not take from two neighbours. What is the most you can get?
fn: int most(int[] money)
test: [1, 2, 3, 1] => 4
test: [2, 7, 9, 3, 1] => 12
test: [2, 1, 1, 2] => 4
test: [5] => 5
test: [] => 0
hint: For each house there are two choices: skip or take.
hint: most(i) = max(most(i - 1), most(i - 2) + money[i]).
after: O(n) time, O(1) space. Taking every second house is wrong, see the third example.
java:
int most(int[] money) {
  int before = 0, now = 0;                 // best up to the house before last, up to the last
  for (int m : money) {
    int next = Math.max(now, before + m);
    before = now;
    now = next;
  }
  return now;
}
js:
function most(money) {
  let before = 0, now = 0;                 // best up to the house before last, up to the last
  for (const m of money) [before, now] = [now, Math.max(now, before + m)];
  return now;
}
```

```problem change | As few coins as possible | medium
Reach the amount with as few coins as possible. You have as many of each coin as you like. Return -1 if it can’t be done.
fn: int fewest(int[] coins, int amount)
test: [1, 3, 4], 6 => 2
test: [1, 2, 5], 11 => 3
test: [2], 3 => -1
test: [1], 0 => 0
test: [5, 7], 24 => 4
hint: Greedy fails here. Which coin could be the last one?
hint: f(a) = 1 + the smallest f(a - coin) over all coins. f(0) = 0.
hint: For “impossible”, use a very big number, but be careful with overflow.
after: O(amount · coins) time, O(amount) space.
java:
int fewest(int[] coins, int amount) {
  int[] f = new int[amount + 1];
  Arrays.fill(f, amount + 1);               // more than ever possible
  f[0] = 0;
  for (int a = 1; a <= amount; a++)
    for (int c : coins)
      if (c <= a) f[a] = Math.min(f[a], f[a - c] + 1);
  return f[amount] > amount ? -1 : f[amount];
}
js:
function fewest(coins, amount) {
  const f = Array(amount + 1).fill(Infinity);
  f[0] = 0;
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a) f[a] = Math.min(f[a], f[a - c] + 1);
  return f[amount] === Infinity ? -1 : f[amount];
}
```

```problem lis | Longest rising row | medium
Cross out as many numbers as you like, without changing the order. How long can the rest be if each number is bigger than the one before it?
fn: int longest(int[] nums)
test: [10, 9, 2, 5, 3, 7, 101, 18] => 4
test: [0, 1, 0, 3, 2, 3] => 4
test: [7, 7, 7] => 1
test: [] => 0
test: [1, 2, 3, 4] => 4
hint: Let f(i) be the longest rising row that ends exactly at i.
hint: Which numbers could come before nums[i]? All earlier ones that are smaller.
after: O(n²) with the simple table. With binary search in a list of smallest endings it is O(n log n), a popular follow-up.
java:
int longest(int[] nums) {
  int[] f = new int[nums.length];
  int best = 0;
  for (int i = 0; i < nums.length; i++) {
    f[i] = 1;
    for (int j = 0; j < i; j++) if (nums[j] < nums[i]) f[i] = Math.max(f[i], f[j] + 1);
    best = Math.max(best, f[i]);
  }
  return best;
}
js:
function longest(nums) {
  const ends = [];                       // ends[k]: smallest last number of a row with length k + 1
  for (const x of nums) {
    let lo = 0, hi = ends.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (ends[mid] >= x) hi = mid; else lo = mid + 1; }
    ends[lo] = x;
  }
  return ends.length;
}
```

```problem wordbreak | Put spaces in | medium
Can the text be cut into words from the list? You may use words more than once.
fn: boolean canCut(String s, List<String> words)
test: "leetcode", ["leet", "code"] => true
test: "applepenapple", ["apple", "pen"] => true
test: "catsandog", ["cats", "dog", "sand", "and", "cat"] => false
test: "aaaaaaa", ["aaaa", "aaa"] => true
test: "a", ["b"] => false
hint: Let f(i) be true if the first i letters can be cut.
hint: f(i) is true if there is a word that ends at i, and f is true just before that word.
after: O(length · words · word length).
java:
boolean canCut(String s, List<String> words) {
  boolean[] f = new boolean[s.length() + 1];
  f[0] = true;
  for (int i = 1; i <= s.length(); i++)
    for (String w : words)
      if (i >= w.length() && f[i - w.length()] && s.startsWith(w, i - w.length())) f[i] = true;
  return f[s.length()];
}
js:
function canCut(s, words) {
  const f = [true];
  for (let i = 1; i <= s.length; i++)
    f[i] = words.some(w => i >= w.length && f[i - w.length] && s.startsWith(w, i - w.length));
  return f[s.length];
}
```

```quiz When does storing results help?
- With every recursion | Merge sort never gets the same part twice. There is nothing to reuse.
* When the same smaller problem comes up several times | Right. That is called overlapping subproblems.
- Only with numbers | The results can be true or false, texts, or anything else.
```

?* What is dynamic programming?
Splitting a problem into smaller ones that overlap, and storing each result, so it is only calculated once. It needs two things: the same subproblems come up again, and a best solution is made from best solutions of the parts.
?* What is the difference between memoization and tabulation?
Memoization is recursion from above with a store for results. It only calculates what is needed. Tabulation fills a table from below with loops. No stack overflow, and often you can save memory by keeping only the last row.
?* How do you approach a DP problem?
I say in one sentence what the state means. Then I look at the last choice and write the formula. Then the start values and the order. First I code the recursion with memo, and turn it into a table if needed.
? What does a DP solution cost?
Number of states times work per state. For coins: amount times number of coins.
? How do you get the solution itself and not only its value?
I also store which choice was the best for each state. At the end I walk back from the last state to the start.
?+ Is O(amount · coins) polynomial?
Strictly speaking no. The amount is a number, and its length in digits is only log(amount). So it is called pseudo-polynomial. If the amount is huge, the table is too big.
