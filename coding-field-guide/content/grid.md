= A spreadsheet. In each box stands a small formula that looks at the box above and the box to the left. You fill in the first row and the first column. Then everything else calculates itself, box by box. At the bottom right stands the answer.

## When one number isn’t enough

In the last chapter the state was one number: f(i). Often you need two: **where am I in text one, and where in text two?** Or: **which things have I looked at, and how much room is left?** Then the notes are a table.

## Two texts

“How many letters do two texts have in common, in the same order?” Look at the **last** letter of both:

- The same? Then it counts: 1 + the result without both letters (diagonal).
- Different? Then one of them is of no use: the better one of “above” and “left”.

@demo lcs

> The first row and column stand for “one text is empty”. So the table is one bigger than the texts. This saves many special cases.

This is how `git diff` works, and how spell checkers and DNA comparisons begin.

## The knapsack

You have a bag that can carry 7 kg, and things with a weight and a value. You can take each one once. State: f(i, w) = best value with the first i things and w kg. For each thing: leave it, or take it.

```code Knapsack, one row is enough
java:
void main() {
  int[] weight = {1, 3, 4, 5}, value = {1, 4, 5, 7};
  int room = 7;
  int[] best = new int[room + 1];
  for (int i = 0; i < weight.length; i++) {
    for (int w = room; w >= weight[i]; w--)                  // backwards!
      best[w] = Math.max(best[w], best[w - weight[i]] + value[i]);
    System.out.println("with thing " + (i + 1) + ": " + best[room]);
  }
}
js:
const weight = [1, 3, 4, 5], value = [1, 4, 5, 7];
const room = 7;
const best = Array(room + 1).fill(0);
weight.forEach((kg, i) => {
  for (let w = room; w >= kg; w--)                          // backwards!
    best[w] = Math.max(best[w], best[w - kg] + value[i]);
  console.log('with thing ' + (i + 1) + ': ' + best[room]);
});
```

! Why backwards? Going forwards, `best[w - weight]` would already include this thing, and you would take it twice. If each thing may be used often (as with coins), forwards is exactly right.

```problem grid | Ways through the grid | medium
From the top left to the bottom right, only right and down. How many ways are there in a grid with these rows and columns?
fn: int ways(int rows, int cols)
test: 3, 7 => 28
test: 3, 2 => 3
test: 1, 1 => 1
test: 1, 5 => 1
test: 10, 10 => 48620
hint: You enter each box from above or from the left.
hint: In the first row and the first column there is only one way.
after: O(rows · cols) time. One row is enough as memory: O(cols).
java:
int ways(int rows, int cols) {
  int[] row = new int[cols];
  Arrays.fill(row, 1);
  for (int r = 1; r < rows; r++)
    for (int c = 1; c < cols; c++) row[c] += row[c - 1];     // above + left
  return row[cols - 1];
}
js:
function ways(rows, cols) {
  const row = Array(cols).fill(1);
  for (let r = 1; r < rows; r++)
    for (let c = 1; c < cols; c++) row[c] += row[c - 1];     // above + left
  return row.at(-1);
}
```

```problem lcs | Longest common row of letters | medium
Cross out letters in both texts, without changing the order, until they are the same. How long can the rest be at most?
fn: int common(String a, String b)
test: "abcde", "ace" => 3
test: "abc", "abc" => 3
test: "abc", "def" => 0
test: "", "abc" => 0
test: "bsbininm", "jmjkbkjkv" => 1
test: "oxcpqrsvwf", "shmtulqrypy" => 2
hint: Compare the last letters of both texts.
hint: Same: 1 + f(i - 1, j - 1). Different: max(f(i - 1, j), f(i, j - 1)).
after: O(n · m) time and space. Two rows are enough if you only need the length.
java:
int common(String a, String b) {
  int[][] f = new int[a.length() + 1][b.length() + 1];
  for (int i = 1; i <= a.length(); i++)
    for (int j = 1; j <= b.length(); j++)
      f[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? f[i - 1][j - 1] + 1 : Math.max(f[i - 1][j], f[i][j - 1]);
  return f[a.length()][b.length()];
}
js:
function common(a, b) {
  const f = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      f[i][j] = a[i - 1] === b[j - 1] ? f[i - 1][j - 1] + 1 : Math.max(f[i - 1][j], f[i][j - 1]);
  return f[a.length][b.length];
}
```

```problem edit | From one word to the other | medium
You can insert, delete or replace one letter. How many such steps do you need at least to turn a into b?
fn: int steps(String a, String b)
test: "horse", "ros" => 3
test: "kitten", "sitting" => 3
test: "", "abc" => 3
test: "same", "same" => 0
test: "intention", "execution" => 5
hint: Same last letters cost nothing: go diagonally.
hint: Otherwise 1 + the smallest of: diagonal (replace), above (delete), left (insert).
hint: The first row and column: to turn an empty text into j letters takes j steps.
after: O(n · m). It is called edit distance or Levenshtein distance. Spell checkers use it.
java:
int steps(String a, String b) {
  int[][] f = new int[a.length() + 1][b.length() + 1];
  for (int i = 0; i <= a.length(); i++)
    for (int j = 0; j <= b.length(); j++) {
      if (i == 0 || j == 0) f[i][j] = i + j;
      else if (a.charAt(i - 1) == b.charAt(j - 1)) f[i][j] = f[i - 1][j - 1];
      else f[i][j] = 1 + Math.min(f[i - 1][j - 1], Math.min(f[i - 1][j], f[i][j - 1]));
    }
  return f[a.length()][b.length()];
}
js:
function steps(a, b) {
  const f = [];
  for (let i = 0; i <= a.length; i++) {
    f[i] = [];
    for (let j = 0; j <= b.length; j++) {
      if (!i || !j) f[i][j] = i + j;
      else if (a[i - 1] === b[j - 1]) f[i][j] = f[i - 1][j - 1];
      else f[i][j] = 1 + Math.min(f[i - 1][j - 1], f[i - 1][j], f[i][j - 1]);
    }
  }
  return f[a.length][b.length];
}
```

```problem halves | Two equal halves | medium
Can you split the numbers into two groups with the same sum? All numbers are positive.
fn: boolean canSplit(int[] nums)
test: [1, 5, 11, 5] => true
test: [1, 2, 3, 5] => false
test: [2, 2] => true
test: [1] => false
test: [3, 3, 3, 4, 5] => true
hint: If the total is odd, it can’t work. Otherwise: can some numbers reach half of it?
hint: That is a knapsack where weight and value are the same. f(s): can I reach the sum s?
hint: Go backwards, so that you use each number only once.
after: O(n · sum) time, O(sum) space.
java:
boolean canSplit(int[] nums) {
  int sum = Arrays.stream(nums).sum();
  if (sum % 2 == 1) return false;
  boolean[] can = new boolean[sum / 2 + 1];
  can[0] = true;
  for (int x : nums)
    for (int s = sum / 2; s >= x; s--) can[s] |= can[s - x];
  return can[sum / 2];
}
js:
function canSplit(nums) {
  const sum = nums.reduce((a, b) => a + b, 0);
  if (sum % 2) return false;
  let can = new Set([0]);
  for (const x of nums) can = new Set([...can, ...[...can].map(s => s + x)]);
  return can.has(sum / 2);
}
```

```problem palsub | Longest palindrome inside | medium
Find the longest part (neighbours) that reads the same from both sides. If several have the same length, return the first one.
fn: String longest(String s)
test: "babad" => "bab"
test: "cbbd" => "bb"
test: "a" => "a"
test: "forgeeksskeegfor" => "geeksskeeg"
test: "abc" => "a"
hint: Every palindrome has a middle. From there it grows to both sides.
hint: The middle can be a letter (aba) or a gap between two (abba). So there are 2n - 1 middles.
after: O(n²) time, O(1) space. A table also works, but needs O(n²) space.
java:
String longest(String s) {
  int start = 0, len = 0;
  for (int mid = 0; mid < 2 * s.length() - 1; mid++) {
    int i = mid / 2, j = i + mid % 2;
    while (i >= 0 && j < s.length() && s.charAt(i) == s.charAt(j)) { i--; j++; }
    if (j - i - 1 > len) { start = i + 1; len = j - i - 1; }
  }
  return s.substring(start, start + len);
}
js:
function longest(s) {
  let best = '';
  for (let mid = 0; mid < 2 * s.length - 1; mid++) {
    let i = mid >> 1, j = i + mid % 2;
    while (i >= 0 && j < s.length && s[i] === s[j]) { i--; j++; }
    if (j - i - 1 > best.length) best = s.slice(i + 1, j);
  }
  return best;
}
```

```quiz In a table for two texts, the last letters are different. Where does the value for “longest common” come from?
- From the diagonal plus 1 | That is for equal letters.
* From above or from the left, the bigger one | Right. One of the two last letters is of no use.
- It is 0 | That would be for common neighbours (substring), not for a row with gaps (subsequence).
```

?* What is the difference between a subsequence and a substring?
A substring is one piece of neighbours. A subsequence may have gaps, but keeps the order. “ace” is a subsequence of “abcde”, but not a substring.
?* Explain the knapsack problem.
Things have a weight and a value, the bag has a limit. I want the highest value. For each thing and each amount of room I decide: leave it or take it. f(i, w) = max(f(i-1, w), f(i-1, w - weight) + value). O(n · room).
? How do you save memory in a DP table?
If a row only needs the row above, I keep two rows, or one and go in the right direction. For 0/1 knapsack backwards, for unlimited use forwards.
? What is edit distance used for?
Spell checking, comparing versions of a text, and comparing DNA. It counts how many letters must be inserted, deleted or replaced at least.
?+ How would you print the common letters, not only their number?
I walk back from the bottom right. Equal letters: take the letter and go diagonally. Otherwise go to the bigger neighbour. The letters come out in reverse order.
