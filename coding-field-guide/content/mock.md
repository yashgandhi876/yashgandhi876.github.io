= In the driving school you know: today we practise parking. In the test nobody tells you what comes next. It is the same here. These problems have no label. Which pattern fits is part of the question.

## How to practise

1. Let the picker choose a problem and set the clock: **25 minutes**.
2. Talk out loud, as if somebody were sitting next to you. Six steps, see [How to solve a problem](method.html).
3. Write down the cost **before** you code.
4. Then look at the solution, even if yours is right. Is it shorter? Why?

@demo picker

> If you couldn’t solve it, write down one sentence: “The key was …”. Do the same problem again after three days and after two weeks.

## The problems

```problem trap | Rain between the walls | hard
Each number is the height of a wall of width 1. How much water stays between them after rain?
fn: int rain(int[] h)
test: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] => 6
test: [4, 2, 0, 3, 2, 5] => 9
test: [1, 2, 3] => 0
test: [] => 0
test: [3, 0, 3] => 3
hint: How high does the water stand above one wall? The smaller of the highest wall on the left and the highest on the right, minus its own height.
hint: You can store both highest values in arrays. Or you go from both ends.
hint: On the side with the lower highest wall, the water level is already certain.
after: Two pointers: O(n) time, O(1) space. With two arrays O(n) space, also a good answer.
java:
int rain(int[] h) {
  int i = 0, j = h.length - 1, left = 0, right = 0, water = 0;
  while (i < j) {
    left = Math.max(left, h[i]);
    right = Math.max(right, h[j]);
    if (left < right) water += left - h[i++];
    else water += right - h[j--];
  }
  return water;
}
js:
function rain(h) {
  let i = 0, j = h.length - 1, left = 0, right = 0, water = 0;
  while (i < j) {
    left = Math.max(left, h[i]);
    right = Math.max(right, h[j]);
    if (left < right) water += left - h[i++];
    else water += right - h[j--];
  }
  return water;
}
```

```problem spiral | Round and round | medium
Read the table in a spiral: right, down, left, up, and further inside.
fn: List<Integer> spiral(int[][] m)
test: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] => [1, 2, 3, 6, 9, 8, 7, 4, 5]
test: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]] => [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]
test: [[1]] => [1]
test: [[1], [2], [3]] => [1, 2, 3]
test: [[1, 2]] => [1, 2]
hint: Keep four borders: top, bottom, left, right. After each side, one border moves in.
hint: Watch out for a single row or column: don’t read it twice.
after: O(all boxes). No trick, just tidy work.
java:
List<Integer> spiral(int[][] m) {
  List<Integer> out = new ArrayList<>();
  int top = 0, bottom = m.length - 1, left = 0, right = m[0].length - 1;
  while (top <= bottom && left <= right) {
    for (int c = left; c <= right; c++) out.add(m[top][c]);
    top++;
    for (int r = top; r <= bottom; r++) out.add(m[r][right]);
    right--;
    if (top <= bottom) for (int c = right; c >= left; c--) out.add(m[bottom][c]);
    bottom--;
    if (left <= right) for (int r = bottom; r >= top; r--) out.add(m[r][left]);
    left++;
  }
  return out;
}
js:
function spiral(m) {
  const out = [];
  while (m.length) {
    out.push(...m.shift());                                             // take the top row
    m = (m[0] || []).map((_, c) => m.map(row => row[row.length - 1 - c]));   // turn the rest to the left
  }
  return out;
}
```

```problem decode | Unpack the text | medium
`3[a2[c]]` means: three times “a and two times c”, so accaccacc. Unpack the text. The input is always correct.
fn: String unpack(String s)
test: "3[a]2[bc]" => "aaabcbc"
test: "3[a2[c]]" => "accaccacc"
test: "abc" => "abc"
test: "10[x]" => "xxxxxxxxxx"
test: "2[abc]3[cd]ef" => "abcabccdcdcdef"
hint: Something is inside something else. The last open bracket is closed first.
hint: At [ put away the text so far and the number. At ] get both back.
after: O(length of the result).
java:
String unpack(String s) {
  Deque<String> texts = new ArrayDeque<>();
  Deque<Integer> times = new ArrayDeque<>();
  String now = "";
  int n = 0;
  for (char c : s.toCharArray()) {
    if (Character.isDigit(c)) n = n * 10 + (c - '0');
    else if (c == '[') { texts.push(now); times.push(n); now = ""; n = 0; }
    else if (c == ']') now = texts.pop() + now.repeat(times.pop());
    else now += c;
  }
  return now;
}
js:
function unpack(s) {
  const stack = [];
  let now = '', n = 0;
  for (const c of s) {
    if (c >= '0' && c <= '9') n = n * 10 + Number(c);
    else if (c === '[') { stack.push([now, n]); now = ''; n = 0; }
    else if (c === ']') { const [before, times] = stack.pop(); now = before + now.repeat(times); }
    else now += c;
  }
  return now;
}
```

```problem cooldown | Tasks with a break | medium
Each letter is a kind of task and takes one minute. Between two tasks of the same kind there must be at least n minutes. In the break you can do other tasks or wait. How many minutes do you need at least?
fn: int minutes(char[] tasks, int n)
test: ["A", "A", "A", "B", "B", "B"], 2 => 8
test: ["A", "C", "A", "B", "D", "B"], 1 => 6
test: ["A", "A", "A", "B", "B", "B"], 3 => 10
test: ["A"], 5 => 1
test: ["A", "A", "A"], 0 => 3
hint: The most frequent kind makes the frame: A _ _ A _ _ A.
hint: There are (most - 1) blocks of n + 1 minutes. At the end come all kinds that are equally frequent.
hint: If there are so many other tasks that no break is left, the answer is just the number of tasks.
after: O(tasks) time. A heap that always takes the most frequent kind works too.
java:
int minutes(char[] tasks, int n) {
  int[] count = new int[26];
  int most = 0, same = 0;
  for (char t : tasks) most = Math.max(most, ++count[t - 'A']);
  for (int c : count) if (c == most) same++;
  return Math.max(tasks.length, (most - 1) * (n + 1) + same);
}
js:
function minutes(tasks, n) {
  const count = {};
  for (const t of tasks) count[t] = (count[t] || 0) + 1;
  const all = Object.values(count), most = Math.max(...all), same = all.filter(c => c === most).length;
  return Math.max(tasks.length, (most - 1) * (n + 1) + same);
}
```

```problem rightview | Seen from the right | medium
You stand to the right of a tree. Which values do you see, from top to bottom?
fn: List<Integer> rightSide(TreeNode root)
test: [1, 2, 3, null, 5, null, 4] => [1, 3, 4]
test: [1, 2, 3, 4] => [1, 3, 4]
test: [1, null, 3] => [1, 3]
test: [] => []
hint: In each row you see exactly one node.
hint: Row by row and take the last one. Or go deep, right side first, and take the first one at each depth.
after: O(n) time.
java:
List<Integer> out = new ArrayList<>();
List<Integer> rightSide(TreeNode root) {
  go(root, 0);
  return out;
}
void go(TreeNode n, int depth) {
  if (n == null) return;
  if (out.size() == depth) out.add(n.val);          // the first one at this depth
  go(n.right, depth + 1);
  go(n.left, depth + 1);
}
js:
function rightSide(root) {
  const out = [];
  const go = (n, depth) => {
    if (!n) return;
    if (out.length === depth) out.push(n.val);      // the first one at this depth
    go(n.right, depth + 1);
    go(n.left, depth + 1);
  };
  go(root, 0);
  return out;
}
```

```problem maxwindow | The biggest in each window | hard
A window of size k moves over the numbers. Return the biggest number of each window. Aim for O(n).
fn: int[] biggest(int[] nums, int k)
test: [1, 3, -1, -3, 5, 3, 6, 7], 3 => [3, 3, 5, 5, 6, 7]
test: [1], 1 => [1]
test: [9, 8, 7], 2 => [9, 8]
test: [1, 2, 3, 4], 4 => [4]
test: [4, 4, 4], 2 => [4, 4]
hint: If a bigger number comes, all smaller ones before it will never be the biggest again.
hint: Keep places in a deque with falling values. The front is the biggest.
hint: At the front, throw out what has left the window.
after: O(n): each place goes in once and out once. It joins a window with a monotonic queue.
java:
int[] biggest(int[] nums, int k) {
  int[] out = new int[nums.length - k + 1];
  Deque<Integer> best = new ArrayDeque<>();
  for (int i = 0; i < nums.length; i++) {
    while (!best.isEmpty() && nums[best.peekLast()] <= nums[i]) best.pollLast();
    best.addLast(i);
    if (best.peekFirst() == i - k) best.pollFirst();
    if (i >= k - 1) out[i - k + 1] = nums[best.peekFirst()];
  }
  return out;
}
js:
function biggest(nums, k) {
  const out = [], best = [];
  nums.forEach((x, i) => {
    while (best.length && nums[best.at(-1)] <= x) best.pop();
    best.push(i);
    if (best[0] === i - k) best.shift();
    if (i >= k - 1) out.push(nums[best[0]]);
  });
  return out;
}
```

```problem rob2 | Neighbours in a tree | medium
The houses now form a tree. You must not take from a node and its child at the same time. What is the most you can get?
fn: int most(TreeNode root)
test: [3, 2, 3, null, 3, null, 1] => 7
test: [3, 4, 5, 1, 3, null, 1] => 9
test: [1] => 1
test: [] => 0
test: [4, 1, null, 2, null, 3] => 7
hint: Each node has two answers: the best if I take it, and the best if I don’t.
hint: Return both from the recursion.
after: O(n). A tree problem and dynamic programming in one.
java:
int most(TreeNode root) {
  int[] r = go(root);
  return Math.max(r[0], r[1]);
}
int[] go(TreeNode n) {                         // {without n, with n}
  if (n == null) return new int[]{0, 0};
  int[] l = go(n.left), r = go(n.right);
  return new int[]{Math.max(l[0], l[1]) + Math.max(r[0], r[1]), n.val + l[0] + r[0]};
}
js:
function most(root) {
  const go = n => {                            // [without n, with n]
    if (!n) return [0, 0];
    const l = go(n.left), r = go(n.right);
    return [Math.max(...l) + Math.max(...r), n.val + l[0] + r[0]];
  };
  return Math.max(...go(root));
}
```

```problem roman | Roman numbers | easy
Turn a Roman number into a normal one. I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. If a smaller one stands before a bigger one, it is subtracted: IV = 4.
fn: int roman(String s)
test: "III" => 3
test: "LVIII" => 58
test: "MCMXCIV" => 1994
test: "IV" => 4
test: "XLII" => 42
hint: Go letter by letter and compare with the next one.
hint: Smaller than the next one: subtract. Otherwise add.
after: O(n) time.
java:
int roman(String s) {
  Map<Character, Integer> value = Map.of('I', 1, 'V', 5, 'X', 10, 'L', 50, 'C', 100, 'D', 500, 'M', 1000);
  int sum = 0;
  for (int i = 0; i < s.length(); i++) {
    int now = value.get(s.charAt(i));
    int next = i + 1 < s.length() ? value.get(s.charAt(i + 1)) : 0;
    sum += now < next ? -now : now;
  }
  return sum;
}
js:
function roman(s) {
  const value = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    const now = value[s[i]], next = value[s[i + 1]] || 0;
    sum += now < next ? -now : now;
  }
  return sum;
}
```

```quiz There are 10 minutes left and your clever solution has a bug that you can’t find. What do you do?
- Keep searching in silence | The interviewer sees nothing and can’t help.
* Say what you are checking, and go through a small example line by line | Right. Often the bug shows up, and the other person can give a hint.
- Delete everything and start again | Only if the idea is wrong, not because of a bug.
```

?* How do you prepare for coding interviews?
A little every day instead of a lot at the weekend: one or two problems, pattern by pattern. Then mixed ones with a clock, out loud. I repeat the problems that I couldn’t solve after some days. Fifty understood problems beat three hundred that I only read.
? What do you do after you have finished the code?
I test it with a small example and with edge cases, name the time and space cost, and say what I would improve with more time.
? The interviewer says: “Can you do better?” What now?
I say what my solution costs and where most of the time goes. Then I ask: what is calculated twice? Would sorting, a map or a heap help? If I know a lower limit, for example that I have to look at each element once, I say so.
?+ How do you test your solution if you had time for real tests?
Normal cases, edge cases, big inputs, and random inputs compared with the slow, simple solution. The last one finds nearly everything.
