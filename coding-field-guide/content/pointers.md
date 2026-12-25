= Two people stand at both ends of a sorted row of price tags. They look for two things that cost exactly 100 together. Too expensive? The one on the expensive side takes a step in. Too cheap? The one on the cheap side takes a step in. They never have to go back.

## From both ends

@demo pair

Why is it right to throw a number away? Say left is 2 and right is 15, together 17, and we need 9. Every other partner of 15 is at least 2. So 15 is too big for **all** of them. We can cross it out for good. Each step crosses out one number, so we need at most n steps instead of n² pairs.

> This only works because the row is **sorted**. If it isn’t, sort first (O(n log n)) or use a [hash map](hash.html).

```code Is it a palindrome?
java:
boolean same(String s) {
  int i = 0, j = s.length() - 1;
  while (i < j) {
    if (s.charAt(i++) != s.charAt(j--)) return false;
  }
  return true;
}
void main() {
  System.out.println(same("level") + " " + same("hello") + " " + same(""));
}
js:
function same(s) {
  let i = 0, j = s.length - 1;
  while (i < j) {
    if (s[i++] !== s[j--]) return false;
  }
  return true;
}
console.log(same('level') + ' ' + same('hello') + ' ' + same(''));
```

## Same direction: a reader and a writer

One pointer reads everything. The other one marks where the next good element is written. So you clean up an array without a second array.

```code Throw out the zeros
java:
void main() {
  int[] a = {0, 1, 0, 3, 12};
  int write = 0;
  for (int read = 0; read < a.length; read++) {
    if (a[read] != 0) a[write++] = a[read];
  }
  while (write < a.length) a[write++] = 0;
  System.out.println(Arrays.stream(a).boxed().map(String::valueOf).collect(Collectors.joining(" ")));
}
js:
const a = [0, 1, 0, 3, 12];
let write = 0;
for (let read = 0; read < a.length; read++) {
  if (a[read] !== 0) a[write++] = a[read];
}
while (write < a.length) a[write++] = 0;
console.log(a.join(' '));
```

A third form is **fast and slow**: one pointer takes two steps at a time. You need it for [linked lists](lists.html).

```problem unique | Remove duplicates | easy
The array is sorted. Return the different numbers, each one once. Build the result at the front of the same array, without a second array for the work.
fn: int[] unique(int[] nums)
test: [1, 1, 2] => [1, 2]
test: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] => [0, 1, 2, 3, 4]
test: [] => []
test: [5] => [5]
test: [3, 3, 3] => [3]
hint: In a sorted array, equal numbers stand next to each other.
hint: The writer only moves when the reader finds something different from the last written number.
after: O(n) time. The work happens in place, only the final cut makes a new array.
java:
int[] unique(int[] nums) {
  int write = 0;
  for (int x : nums) {
    if (write == 0 || nums[write - 1] != x) nums[write++] = x;
  }
  return Arrays.copyOf(nums, write);
}
js:
function unique(nums) {
  let write = 0;
  for (const x of nums) {
    if (write === 0 || nums[write - 1] !== x) nums[write++] = x;
  }
  return nums.slice(0, write);
}
```

```problem palin | Palindrome in a sentence | easy
Does the text read the same from both sides? Look only at letters and digits, and ignore upper and lower case.
fn: boolean isPalindrome(String s)
test: "A man, a plan, a canal: Panama" => true
test: "race a car" => false
test: " " => true
test: "0P" => false
test: "No lemon, no melon" => true
hint: One pointer from each side. Skip what is not a letter or digit.
hint: Compare in lower case. In Java, Character.isLetterOrDigit and Character.toLowerCase help.
after: O(n) time, O(1) space. Building a cleaned and reversed text also works, but needs O(n) space.
java:
boolean isPalindrome(String s) {
  int i = 0, j = s.length() - 1;
  while (i < j) {
    if (!Character.isLetterOrDigit(s.charAt(i))) i++;
    else if (!Character.isLetterOrDigit(s.charAt(j))) j--;
    else if (Character.toLowerCase(s.charAt(i++)) != Character.toLowerCase(s.charAt(j--))) return false;
  }
  return true;
}
js:
function isPalindrome(s) {
  const ok = c => /[a-z0-9]/i.test(c);
  let i = 0, j = s.length - 1;
  while (i < j) {
    if (!ok(s[i])) i++;
    else if (!ok(s[j])) j--;
    else if (s[i++].toLowerCase() !== s[j--].toLowerCase()) return false;
  }
  return true;
}
```

```problem water | The biggest water tank | medium
Each number is the height of a wall, one step apart. Choose two walls so that the most water fits between them. The lower wall decides how high the water stands. Return the area.
fn: int mostWater(int[] height)
test: [1, 8, 6, 2, 5, 4, 8, 3, 7] => 49
test: [1, 1] => 1
test: [4, 3, 2, 1, 4] => 16
test: [1, 2, 1] => 2
test: [2, 3, 10, 5, 7, 8, 9] => 36
hint: Start with the widest tank: both ends.
hint: If you move the higher wall in, the tank gets narrower, and the lower wall still limits it. So it can only get worse.
hint: So always move the lower wall.
after: O(n) time, O(1) space.
java:
int mostWater(int[] height) {
  int i = 0, j = height.length - 1, best = 0;
  while (i < j) {
    best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
    if (height[i] < height[j]) i++; else j--;
  }
  return best;
}
js:
function mostWater(height) {
  let i = 0, j = height.length - 1, best = 0;
  while (i < j) {
    best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
    if (height[i] < height[j]) i++; else j--;
  }
  return best;
}
```

```problem three | Three numbers, sum zero | medium
Find all different groups of three numbers that add up to 0. The order doesn’t matter, but no group may appear twice.
fn: List<List<Integer>> threeSum(int[] nums)
any: deep
test: [-1, 0, 1, 2, -1, -4] => [[-1, -1, 2], [-1, 0, 1]]
test: [0, 1, 1] => []
test: [0, 0, 0, 0] => [[0, 0, 0]]
test: [-2, 0, 1, 1, 2] => [[-2, 0, 2], [-2, 1, 1]]
hint: Sort first. Then fix one number and look for a pair with the sum -x in the rest.
hint: The pair is the two-pointer walk from above.
hint: Skip equal neighbours, both for the fixed number and after a hit.
after: O(n²) time: n times a walk of n. Trying all threes would be O(n³).
java:
List<List<Integer>> threeSum(int[] nums) {
  Arrays.sort(nums);
  List<List<Integer>> out = new ArrayList<>();
  for (int i = 0; i < nums.length - 2 && nums[i] <= 0; i++) {
    if (i > 0 && nums[i] == nums[i - 1]) continue;
    int a = i + 1, b = nums.length - 1;
    while (a < b) {
      int sum = nums[i] + nums[a] + nums[b];
      if (sum < 0) a++;
      else if (sum > 0) b--;
      else {
        out.add(List.of(nums[i], nums[a], nums[b]));
        a++; b--;
        while (a < b && nums[a] == nums[a - 1]) a++;
      }
    }
  }
  return out;
}
js:
function threeSum(nums) {
  nums.sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < nums.length - 2 && nums[i] <= 0; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let a = i + 1, b = nums.length - 1;
    while (a < b) {
      const sum = nums[i] + nums[a] + nums[b];
      if (sum < 0) a++;
      else if (sum > 0) b--;
      else {
        out.push([nums[i], nums[a], nums[b]]);
        a++; b--;
        while (a < b && nums[a] === nums[a - 1]) a++;
      }
    }
  }
  return out;
}
```

! In JavaScript `sort()` without a function sorts as **text**: `[10, 9, 1].sort()` gives `[1, 10, 9]`. For numbers always write `sort((a, b) => a - b)`.

```quiz You look for a pair with sum 20 in a sorted row. Left + right is 25. What do you do?
- Move left to the right | Then the sum gets even bigger, or stays the same.
* Move right to the left | Right. The sum has to get smaller.
- Start again with new pointers | Not needed. Each step crosses out one number for good.
```

?* When do two pointers help?
With sorted arrays and pairs, with palindromes, and when I clean up an array in place. The sign is: from the comparison of two places I can say for sure that one of them is finished.
?* Why is it O(n), though there is a loop with two variables?
In each round one of the pointers moves, and they only move towards each other. So there are at most n rounds.
? Two sum: hash map or two pointers?
If the array isn’t sorted and I need the places, the map: O(n) time, O(n) space. If it is sorted, two pointers: O(n) time and O(1) space.
? How do you avoid duplicates in three sum?
I sort and skip equal neighbours: for the fixed number, and for the left pointer after a hit. A set of results works too but costs memory.
?+ How do you prove that moving the lower wall is right?
With the lower wall, every other partner is nearer, and the water can’t get higher than this wall. So I have already seen the best tank for it and can cross it out.
