= You wash one plate in one minute. Ten plates take ten minutes. That grows evenly. Now ten guests all shake hands with each other: 45 handshakes. A hundred guests: 4,950. Same party, ten times more people, a hundred times more handshakes. Big O asks exactly this question: what happens if there is more?

## Growth, not seconds

Big O says how the **work** grows when the **input** (n) grows. It doesn’t say how many seconds. A slow computer is slower, but the growth stays the same.

@demo growth

| Name | In plain words | Example |
|---|---|---|
| O(1) | always the same | look at seat 17 |
| O(log n) | half falls away each time | phone book |
| O(n) | once through everything | find the biggest |
| O(n log n) | sort well | merge sort |
| O(n²) | everyone with everyone | all pairs |
| O(2ⁿ) | every new thing doubles it | all subsets |

## Count the steps

```code How often does the inner line run?
java:
int once(int n) { int c = 0; for (int i = 0; i < n; i++) c++; return c; }
int pairs(int n) { int c = 0; for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) c++; return c; }
int halves(int n) { int c = 0; while (n > 1) { n /= 2; c++; } return c; }
void main() {
  for (int n : new int[]{10, 100, 1000}) System.out.println(n + ": " + once(n) + " " + pairs(n) + " " + halves(n));
}
js:
const once = n => { let c = 0; for (let i = 0; i < n; i++) c++; return c; };
const pairs = n => { let c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) c++; return c; };
const halves = n => { let c = 0; while (n > 1) { n = Math.floor(n / 2); c++; } return c; };
for (const n of [10, 100, 1000]) console.log(n + ': ' + once(n) + ' ' + pairs(n) + ' ' + halves(n));
```

Look at the last row. With 1,000 elements the three ways need 1,000 steps, half a million steps, and **nine**.

## Three rules

- **Drop constants.** 3n steps are O(n). We ask how it grows.
- **Keep the biggest part.** n² + n is O(n²). For large n nobody notices the rest.
- **One after the other adds, one inside the other multiplies.** Two loops after each other: O(n + n) = O(n). A loop in a loop: O(n · n).

! Hidden loops cost too. `list.contains(x)`, `indexOf`, `slice`, or adding to a string in a loop each go through all elements. A `contains` inside a loop is O(n²), even if you only see one loop.

## Space counts as well

How much **extra** memory do you need? One variable: O(1). A map with all elements: O(n). Recursion needs memory too: every open call waits on the stack. A depth of n costs O(n).

~ “It runs in O(n) time and O(n) space, because I go through the list once and keep each number in a map. I pay with memory to save time.”

## The limits give it away

Problems often say how big the input can be. A computer does about a hundred million simple steps per second. So you can calculate backwards:

| n is at most | Good enough |
|---|---|
| 20 | O(2ⁿ), try everything |
| 500 | O(n³) |
| 5,000 | O(n²) |
| 100,000 | O(n log n) or O(n) |
| 1,000,000,000 | O(log n) or a formula |

## Average, worst, and spread out

A list that grows (`ArrayList`, a JavaScript array) sometimes has to move everything to a bigger place. That one `add` costs O(n). But it happens so rarely that each add costs O(1) **on average over time**. The word is *amortized*. A hash map is O(1) on average, but O(n) in the unlucky case.

```problem dup | Is there a duplicate? | easy
Return true if any number appears at least twice. Don’t compare all pairs.
fn: boolean hasDuplicate(int[] nums)
test: [1, 2, 3, 1] => true
test: [1, 2, 3] => false
test: [] => false
test: [7, 7] => true
test: [0, -1, 1, -1] => true
hint: The simple way compares all pairs: O(n²). What would you have to remember to need only one walk?
hint: A set tells you at once if you have seen a number before.
after: O(n) time and O(n) space. Sorting first would be O(n log n) with little extra space.
java:
boolean hasDuplicate(int[] nums) {
  Set<Integer> seen = new HashSet<>();
  for (int x : nums) {
    if (!seen.add(x)) return true;    // add says false if it was there
  }
  return false;
}
js:
function hasDuplicate(nums) {
  const seen = new Set();
  for (const x of nums) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}
```

```problem missing | The missing number | easy
A list has n different numbers from 0 to n. Exactly one is missing. Find it, with O(1) extra space.
fn: int missing(int[] nums)
test: [3, 0, 1] => 2
test: [0, 1] => 2
test: [1] => 0
test: [9, 6, 4, 2, 3, 5, 7, 0, 1] => 8
test: [0] => 1
hint: What is the sum of all numbers from 0 to n?
hint: The sum should be n · (n + 1) / 2. Subtract what is really there.
after: O(n) time, O(1) space. With very big n the sum may be too big for an int in Java. Then use long or xor.
java:
int missing(int[] nums) {
  int n = nums.length, sum = n * (n + 1) / 2;
  for (int x : nums) sum -= x;
  return sum;
}
js:
function missing(nums) {
  const n = nums.length;
  let sum = n * (n + 1) / 2;
  for (const x of nums) sum -= x;
  return sum;
}
```

```quiz One loop goes through a list of n elements. In each round it calls contains on the same list. What does it cost?
- O(n) | You see one loop, but contains walks through the list as well.
* O(n²) | Right. A walk inside a walk. With a hash set it would be O(n).
- O(log n) | Nothing gets halved here.
```

?* What is Big O?
It describes how time or memory grows when the input grows. We leave out constants and small parts, because we want to compare how methods behave with large inputs. O(n) means twice the input, twice the work.
?* What is the difference between O(n) and O(log n)?
O(n) looks at every element. O(log n) throws away a big part in each step, usually half. For a million elements that is a million steps compared with about twenty.
? What does amortized mean?
Averaged over many operations. Adding to an ArrayList is mostly cheap and sometimes expensive, when the array has to grow. Spread over all adds it is O(1) each.
? Is O(n) always better than O(n²)?
For large input yes. For very small input the simple O(n²) way can be faster, because its steps are cheaper. That is why sorting libraries use insertion sort for small pieces.
?+ Are two loops after each other O(n²)?
No, they add up: O(n) + O(n) = O(n). Only a loop inside of another one multiplies. And even then I look closely: in a sliding window the inner loop runs n times in total, so all together it is O(n).
?+ What is the space cost of recursion?
At least the depth, because each open call keeps its variables on the stack. A walk over a balanced tree needs O(log n), over a tree that is really a chain O(n).
