= I think of a number between 1 and 1,000. You say 500, I say “higher”. With one question half of all numbers are gone. After ten questions you have it. That is binary search.

## Half falls away

@demo guess

The row must be **sorted**, or better said: there must be a question whose answer changes only once, from “no” to “yes”. A million elements need 20 steps. A billion need 30.

```code The basic version
java:
int find(int[] a, int x) {
  int lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == x) return mid;
    if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}
void main() {
  int[] a = {1, 3, 5, 8, 13, 21};
  System.out.println(find(a, 13) + " " + find(a, 1) + " " + find(a, 4));
}
js:
function find(a, x) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] === x) return mid;
    if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}
const a = [1, 3, 5, 8, 13, 21];
console.log(find(a, 13) + ' ' + find(a, 1) + ' ' + find(a, 4));
```

! In Java `(lo + hi) / 2` can overflow if both are above a billion: the sum gets negative. `lo + (hi - lo) / 2` is safe. This mistake was in the Java library itself for nine years.

## One template for everything: the first yes

Most people make mistakes with `<=`, `+ 1` and `- 1`. It helps to always ask the same question: **What is the first place where the answer is yes?** All places on the left say no, all on the right say yes.

@demo firstyes

```show The shape to remember
lo = 0, hi = n            // hi = n means: maybe nobody says yes
while lo < hi:
    mid = middle of lo and hi, rounded down
    if yes(mid): hi = mid      // mid could be the first one, keep it
    else:        lo = mid + 1  // mid is not, throw it away
lo is the first yes
```

- First place of x: “is a[mid] >= x?”
- Where would x be inserted? The same question.
- Last place of x: the first place with “a[mid] > x”, minus one.

## Search for the answer itself

Sometimes there is no array at all. “How fast must I eat to be done in 8 hours?” Too slow, too slow, too slow, enough, enough, enough. No, no, no, yes, yes, yes. So you can search for the first speed that is enough.

~ “The answer lies between 1 and the biggest pile. If a speed is enough, each higher one is enough as well. So I can use binary search on the answer and check each speed in O(n).”

```problem insert | Where does it belong? | easy
The array is sorted and has no duplicates. Return the place of target. If it isn’t there, return the place where it should be inserted. O(log n).
fn: int place(int[] nums, int target)
test: [1, 3, 5, 6], 5 => 2
test: [1, 3, 5, 6], 2 => 1
test: [1, 3, 5, 6], 7 => 4
test: [1, 3, 5, 6], 0 => 0
test: [], 3 => 0
hint: What is the first place with a number that is not smaller than target?
hint: Use the “first yes” shape with hi = length.
after: O(log n) time, O(1) space.
java:
int place(int[] nums, int target) {
  int lo = 0, hi = nums.length;
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    if (nums[mid] >= target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
js:
function place(nums, target) {
  let lo = 0, hi = nums.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] >= target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
```

```problem range | First and last place | medium
The array is sorted and may have duplicates. Return the first and the last place of target, or [-1, -1]. O(log n).
fn: int[] range(int[] nums, int target)
test: [5, 7, 7, 8, 8, 10], 8 => [3, 4]
test: [5, 7, 7, 8, 8, 10], 6 => [-1, -1]
test: [], 0 => [-1, -1]
test: [2, 2, 2], 2 => [0, 2]
test: [1], 1 => [0, 0]
hint: Write a helper: the first place with a number of at least x.
hint: The last place of 8 is one before the first place with at least 9.
after: Two binary searches: O(log n). Finding one place and walking from there would be O(n) for a row of equal numbers.
java:
int[] range(int[] nums, int target) {
  int a = first(nums, target);
  if (a == nums.length || nums[a] != target) return new int[]{-1, -1};
  return new int[]{a, first(nums, target + 1) - 1};
}
int first(int[] nums, int x) {
  int lo = 0, hi = nums.length;
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    if (nums[mid] >= x) hi = mid; else lo = mid + 1;
  }
  return lo;
}
js:
function range(nums, target) {
  const first = x => {
    let lo = 0, hi = nums.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (nums[mid] >= x) hi = mid; else lo = mid + 1;
    }
    return lo;
  };
  const a = first(target);
  return nums[a] === target ? [a, first(target + 1) - 1] : [-1, -1];
}
```

```problem rotated | Search in a turned array | medium
A sorted array without duplicates was cut somewhere and the two parts were swapped, for example [4, 5, 6, 7, 0, 1, 2]. Return the place of target, or -1. O(log n).
fn: int search(int[] nums, int target)
test: [4, 5, 6, 7, 0, 1, 2], 0 => 4
test: [4, 5, 6, 7, 0, 1, 2], 3 => -1
test: [1], 0 => -1
test: [3, 1], 1 => 1
test: [5, 1, 3], 5 => 0
test: [1, 2, 3, 4], 4 => 3
hint: Cut at mid. At least one of the two halves is sorted. How do you recognise it?
hint: If a[lo] <= a[mid], the left half is sorted. Then you can say at once whether target lies in it.
after: O(log n): even here one half falls away each time.
java:
int search(int[] nums, int target) {
  int lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (nums[mid] == target) return mid;
    if (nums[lo] <= nums[mid]) {                                   // left half is sorted
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1; else lo = mid + 1;
    } else {                                                       // right half is sorted
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1; else hi = mid - 1;
    }
  }
  return -1;
}
js:
function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {                                   // left half is sorted
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1; else lo = mid + 1;
    } else {                                                       // right half is sorted
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1; else hi = mid - 1;
    }
  }
  return -1;
}
```

```problem eat | How fast must you eat? | medium
There are piles of bananas. Each hour you choose one pile and eat up to `speed` bananas from it. If the pile is smaller, you still wait for the hour to end. What is the lowest speed with which everything is gone in `hours` hours?
fn: int speed(int[] piles, int hours)
test: [3, 6, 7, 11], 8 => 4
test: [30, 11, 23, 4, 20], 5 => 30
test: [30, 11, 23, 4, 20], 6 => 23
test: [1], 1 => 1
test: [1000000], 2 => 500000
hint: The answer is between 1 and the biggest pile. Try to search in there.
hint: One pile takes pile / speed hours, rounded up.
hint: Find the first speed that is enough.
after: O(n · log(biggest pile)). For piles up to a billion that is only 30 checks.
java:
int speed(int[] piles, int hours) {
  int lo = 1, hi = 1;
  for (int p : piles) hi = Math.max(hi, p);
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    long need = 0;
    for (int p : piles) need += (p + mid - 1) / mid;     // rounded up
    if (need <= hours) hi = mid; else lo = mid + 1;
  }
  return lo;
}
js:
function speed(piles, hours) {
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const need = piles.reduce((sum, p) => sum + Math.ceil(p / mid), 0);
    if (need <= hours) hi = mid; else lo = mid + 1;
  }
  return lo;
}
```

```quiz About how many steps does binary search need for one million sorted elements?
- 1,000 | That would be the square root.
* 20 | Right. 2 to the power of 20 is about a million.
- 500,000 | That is the average for a normal walk.
```

?* What does binary search need?
Sorted data that I can jump into, such as an array. More general: a yes-or-no question that changes only once from no to yes. In a linked list it doesn’t help, because reaching the middle already costs O(n).
?* Why does it cost O(log n)?
Each step throws away half. After k steps n / 2ᵏ elements are left. So it takes log₂(n) steps until one is left.
? How do you avoid endless loops and off-by-one errors?
I use one fixed form: search the first yes with lo < hi. hi = mid on yes, lo = mid + 1 on no. Mid is rounded down, so in both cases the range gets smaller. And I test with one and two elements.
? What does “binary search on the answer” mean?
I don’t search in an array, but among the possible answers. It works if I can check one answer quickly, and if every bigger answer also works once one works.
?+ Is it worth sorting first?
For one search no: sorting costs O(n log n), a normal walk only O(n). For many searches in the same data yes. A hash set would also be possible, if I only look for exact matches.
