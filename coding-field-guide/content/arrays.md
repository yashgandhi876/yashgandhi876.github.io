= A cinema with numbered seats. “Seat 17, please” and you walk straight there. That is the strength of an array. But if somebody wants to squeeze in at seat 3, all people behind it have to stand up and move. That is its weakness.

## What things cost

@demo shift

| Do this | Cost | Why |
|---|---|---|
| read or change place i | O(1) | the place can be calculated |
| add at the end | O(1) on average | mostly there is room |
| add or remove at the front | O(n) | all others move |
| find a value | O(n) | you have to look at each one |
| find a value, sorted | O(log n) | [binary search](binary.html) |

## Strings are arrays that can’t change

In Java and JavaScript a string never changes. `s = s + "x"` makes a **new** string and copies everything. Do that n times in a loop and you have copied O(n²) letters. Collect the parts and join them once.

```code Build a text the right way
java:
String shout(String[] words) {
  StringBuilder b = new StringBuilder();
  for (String w : words) b.append(w.toUpperCase()).append("! ");
  return b.toString().trim();
}
void main() {
  System.out.println(shout(new String[]{"stop", "look", "go"}));
  char c = 'c';
  System.out.println(c - 'a');           // letters are numbers: c is the third
}
js:
function shout(words) {
  const parts = [];
  for (const w of words) parts.push(w.toUpperCase() + '!');
  return parts.join(' ');
}
console.log(shout(['stop', 'look', 'go']));
const c = 'c';
console.log(c.charCodeAt(0) - 'a'.charCodeAt(0));   // letters are numbers
```

> Modern JavaScript engines are clever with `+=`, and it is often fast enough. In Java a `StringBuilder` in loops is expected. In both cases: know why.

## Two rows of work: a walk with memory

Many array problems need one walk and one or two remembered values: the best so far, the smallest so far, the sum so far. Best time to buy and sell is the classic one: while you walk through the days, remember the cheapest day.

```code Best day to buy and sell
java:
void main() {
  int[] price = {7, 1, 5, 3, 6, 4};
  int cheapest = price[0], best = 0;
  for (int p : price) {
    cheapest = Math.min(cheapest, p);       // best day to buy until now
    best = Math.max(best, p - cheapest);    // if I sell today
    System.out.println("price " + p + ", cheapest " + cheapest + ", best win " + best);
  }
}
js:
const price = [7, 1, 5, 3, 6, 4];
let cheapest = price[0], best = 0;
for (const p of price) {
  cheapest = Math.min(cheapest, p);       // best day to buy until now
  best = Math.max(best, p - cheapest);    // if I sell today
  console.log('price ' + p + ', cheapest ' + cheapest + ', best win ' + best);
}
```

## Prefix sums: a running total

Your bank shows the balance after every booking. How much came in between Tuesday and Friday? Nobody adds up again: balance on Friday minus balance before Tuesday.

@demo prefix

First build the running total once: O(n). After that every question “sum from i to j” costs one subtraction: O(1).

```problem pivot | Balance point | easy
Find the first index where the sum of all numbers on the left equals the sum of all numbers on the right. The number itself counts for neither side. Return -1 if there is none.
fn: int balance(int[] nums)
test: [1, 7, 3, 6, 5, 6] => 3
test: [1, 2, 3] => -1
test: [2, 1, -1] => 0
test: [5] => 0
test: [] => -1
test: [-1, -1, 0, 1, 1, 0] => 5
hint: If you know the total and the left sum, you know the right sum.
hint: right = total - left - nums[i].
after: O(n) time, O(1) space.
java:
int balance(int[] nums) {
  int total = 0, left = 0;
  for (int x : nums) total += x;
  for (int i = 0; i < nums.length; i++) {
    if (left == total - left - nums[i]) return i;
    left += nums[i];
  }
  return -1;
}
js:
function balance(nums) {
  let total = 0, left = 0;
  for (const x of nums) total += x;
  for (let i = 0; i < nums.length; i++) {
    if (left === total - left - nums[i]) return i;
    left += nums[i];
  }
  return -1;
}
```

```problem maxsub | Biggest sum in a row | medium
Find the part of the list (neighbours, at least one number) with the biggest sum. Return the sum.
fn: int maxSum(int[] nums)
test: [-2, 1, -3, 4, -1, 2, 1, -5, 4] => 6
test: [1] => 1
test: [-3, -1, -2] => -1
test: [5, 4, -1, 7, 8] => 23
test: [-2, 3, -1, 3] => 5
hint: Stand at one number. Is it better to continue the row before it, or to start new here?
hint: here = max(x, here + x). A row with a negative sum only pulls you down.
hint: Start with the first number, not with 0. All numbers could be negative.
after: This is called Kadane’s algorithm. O(n) time, O(1) space. It is a small piece of dynamic programming.
java:
int maxSum(int[] nums) {
  int here = nums[0], best = nums[0];
  for (int i = 1; i < nums.length; i++) {
    here = Math.max(nums[i], here + nums[i]);
    best = Math.max(best, here);
  }
  return best;
}
js:
function maxSum(nums) {
  let here = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    here = Math.max(nums[i], here + nums[i]);
    best = Math.max(best, here);
  }
  return best;
}
```

```problem product | Product of all others | medium
Return a list where place i has the product of all numbers except nums[i]. Don’t use division. Aim for O(n).
fn: int[] others(int[] nums)
test: [1, 2, 3, 4] => [24, 12, 8, 6]
test: [-1, 1, 0, -3, 3] => [0, 0, 9, 0, 0]
test: [5, 2] => [2, 5]
test: [0, 0, 3] => [0, 0, 0]
hint: The product of all others = product of everything to the left × product of everything to the right.
hint: Walk from left to right and write down the left product. Then walk back and multiply with the right product.
after: O(n) time. Besides the answer only O(1) extra space.
java:
int[] others(int[] nums) {
  int n = nums.length;
  int[] out = new int[n];
  int left = 1, right = 1;
  for (int i = 0; i < n; i++) { out[i] = left; left *= nums[i]; }
  for (int i = n - 1; i >= 0; i--) { out[i] *= right; right *= nums[i]; }
  return out;
}
js:
function others(nums) {
  const out = [];
  let left = 1, right = 1;
  for (let i = 0; i < nums.length; i++) { out[i] = left; left *= nums[i]; }
  for (let i = nums.length - 1; i >= 0; i--) { out[i] *= right; right *= nums[i]; }
  return out;
}
```

```problem rotate | Turn the row | medium
Move every number k places to the right. What falls out on the right comes in on the left. Change the array itself, with O(1) extra space. k can be bigger than the length.
fn: void rotate(int[] nums, int k)
test: [1, 2, 3, 4, 5, 6, 7], 3 => [5, 6, 7, 1, 2, 3, 4]
test: [1, 2], 3 => [2, 1]
test: [1], 0 => [1]
test: [-1, -100, 3, 99], 2 => [3, 99, -1, -100]
hint: k = k % n. Turning n times changes nothing.
hint: Try it by hand: reverse everything. Then reverse the first k and the rest separately.
after: Three times reversing: O(n) time, O(1) space.
java:
void rotate(int[] nums, int k) {
  int n = nums.length;
  k %= n;
  reverse(nums, 0, n - 1);
  reverse(nums, 0, k - 1);
  reverse(nums, k, n - 1);
}
void reverse(int[] a, int i, int j) {
  while (i < j) { int t = a[i]; a[i++] = a[j]; a[j--] = t; }
}
js:
function rotate(nums, k) {
  const n = nums.length;
  k %= n;
  const reverse = (i, j) => { while (i < j) { [nums[i], nums[j]] = [nums[j], nums[i]]; i++; j--; } };
  reverse(0, n - 1);
  reverse(0, k - 1);
  reverse(k, n - 1);
}
```

```quiz You answer 10,000 questions “sum from i to j” on the same list of 100,000 numbers. What is best?
- Add up for each question | Up to 100,000 steps each time: a billion steps.
* Build a running total once, then subtract | Right. O(n) once, then O(1) per question.
- Sort the list first | Sorting destroys the places that i and j talk about.
```

?* What is the difference between an array and a linked list?
An array lies in one piece in memory, so place i can be calculated: O(1). Inserting in the middle moves everything behind it. A linked list has its elements anywhere, each one knows the next. Inserting at a known place is O(1), but finding place i takes O(n). In practice arrays win nearly always, because the processor reads neighbours very quickly.
?* Why are strings immutable in Java?
They can be shared safely between threads and in the string pool, their hash can be kept, and a file name or password check can’t be changed afterwards. The price: every change makes a new string, so use a StringBuilder for loops.
? What is a prefix sum good for?
Many questions about sums of a range. I build the running total once and answer each question with one subtraction. Together with a hash map it finds the number of parts with a given sum in O(n).
? How does an ArrayList grow?
If the inner array is full, it makes a bigger one, about one and a half times the size in Java, and copies everything. One add is then O(n), but averaged it is O(1).
?+ What does Kadane’s algorithm do if all numbers are negative?
It returns the biggest single number, if I start with the first element. Starting with 0 would wrongly return 0, which stands for an empty part.
?+ Prefix sums, but the numbers change in between?
Then every change would cost O(n). A Fenwick tree or a segment tree does both, change and question, in O(log n).
