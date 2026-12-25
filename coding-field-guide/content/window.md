= You sit in a train and look out of the window. In front new trees come in, at the back others leave the picture. You don’t count all trees again each second. You add the new one and take off the one that left. That is a sliding window.

## Fixed size

“What are the best three days in a row?” Adding up three numbers again for each place is double work. Between two neighbouring windows only two numbers change.

```code Best three in a row
java:
void main() {
  int[] sales = {2, 1, 5, 1, 3, 2};
  int k = 3, sum = 0, best = 0;
  for (int i = 0; i < sales.length; i++) {
    sum += sales[i];                       // comes in
    if (i >= k) sum -= sales[i - k];       // goes out
    if (i >= k - 1) best = Math.max(best, sum);
  }
  System.out.println(best);
}
js:
const sales = [2, 1, 5, 1, 3, 2];
const k = 3;
let sum = 0, best = 0;
for (let i = 0; i < sales.length; i++) {
  sum += sales[i];                       // comes in
  if (i >= k) sum -= sales[i - k];       // goes out
  if (i >= k - 1) best = Math.max(best, sum);
}
console.log(best);
```

## A window that breathes

Often the size isn’t given: “the longest part without a repeated letter”. Then the window grows on the right as long as all is fine. If a rule is broken, it shrinks on the left until it is fine again.

@demo window

Nearly all of these problems have the same shape:

```show The shape to remember
left = 0
for right from 0 to the end:
    take in the element at right
    while the window breaks the rule:
        let go of the element at left, left = left + 1
    now the window is fine: is it the best so far?
```

> A `while` in a `for`, but still O(n): `left` only moves forward. Every element comes in once and goes out once.

! The window needs a rule that gets better when you shrink. With negative numbers “sum at least 7” doesn’t work like that. Then use [prefix sums with a map](hash.html).

```problem longest | Longest part without repeats | medium
How long is the longest part of the text (neighbours) in which no letter appears twice?
fn: int longest(String s)
test: "abcabcbb" => 3
test: "bbbbb" => 1
test: "pwwkew" => 3
test: "" => 0
test: "abba" => 2
test: "dvdf" => 3
hint: Keep a set with the letters in the window.
hint: If the new letter is already in the set, remove letters from the left until it is gone.
after: O(n) time. The set holds at most the size of the alphabet.
java:
int longest(String s) {
  Set<Character> in = new HashSet<>();
  int left = 0, best = 0;
  for (int right = 0; right < s.length(); right++) {
    while (in.contains(s.charAt(right))) in.remove(s.charAt(left++));
    in.add(s.charAt(right));
    best = Math.max(best, right - left + 1);
  }
  return best;
}
js:
function longest(s) {
  const inside = new Set();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    while (inside.has(s[right])) inside.delete(s[left++]);
    inside.add(s[right]);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

```problem shortsum | Shortest part with a big sum | medium
All numbers are positive. Find the length of the shortest part (neighbours) with a sum of at least target. Return 0 if there is none.
fn: int shortest(int target, int[] nums)
test: 7, [2, 3, 1, 2, 4, 3] => 2
test: 4, [1, 4, 4] => 1
test: 11, [1, 1, 1, 1, 1] => 0
test: 15, [5, 1, 3, 5, 10, 7, 4, 9, 2, 8] => 2
test: 5, [] => 0
hint: Here the window shrinks while it is good enough, to get as short as possible.
hint: Measure inside of the while loop.
after: O(n) time, O(1) space. For “longest” you measure after shrinking, for “shortest” while shrinking.
java:
int shortest(int target, int[] nums) {
  int left = 0, sum = 0, best = Integer.MAX_VALUE;
  for (int right = 0; right < nums.length; right++) {
    sum += nums[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= nums[left++];
    }
  }
  return best == Integer.MAX_VALUE ? 0 : best;
}
js:
function shortest(target, nums) {
  let left = 0, sum = 0, best = Infinity;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= nums[left++];
    }
  }
  return best === Infinity ? 0 : best;
}
```

```problem permin | Is a shuffled word inside? | medium
Does the text contain any order of the letters of the word, as neighbours? For example “eidbaooo” contains “ba”, a shuffled “ab”.
fn: boolean contains(String word, String text)
test: "ab", "eidbaooo" => true
test: "ab", "eidboaoo" => false
test: "abc", "ab" => false
test: "adc", "dcda" => true
test: "hello", "ooolleoooleh" => false
hint: The window has a fixed size: the length of the word.
hint: Two texts are shuffles of each other if every letter appears equally often. Compare two arrays with 26 counters.
after: O(n) time: per step at most 26 comparisons. O(1) space.
java:
boolean contains(String word, String text) {
  int k = word.length();
  int[] need = new int[26], have = new int[26];
  for (char c : word.toCharArray()) need[c - 'a']++;
  for (int i = 0; i < text.length(); i++) {
    have[text.charAt(i) - 'a']++;
    if (i >= k) have[text.charAt(i - k) - 'a']--;
    if (Arrays.equals(need, have)) return true;
  }
  return false;
}
js:
function contains(word, text) {
  const k = word.length, at = c => c.charCodeAt(0) - 97;
  const need = Array(26).fill(0), have = Array(26).fill(0);
  for (const c of word) need[at(c)]++;
  for (let i = 0; i < text.length; i++) {
    have[at(text[i])]++;
    if (i >= k) have[at(text[i - k])]--;
    if (need.every((n, j) => n === have[j])) return true;
  }
  return false;
}
```

```problem minwin | Smallest window with all letters | hard
Find the shortest part of s that contains all letters of t, with repeats. Return an empty text if there is none. The answer is always unique.
fn: String smallest(String s, String t)
test: "ADOBECODEBANC", "ABC" => "BANC"
test: "a", "a" => "a"
test: "a", "aa" => ""
test: "aabbcc", "abc" => "abbc"
test: "xyyzyzyx", "xyz" => "zyx"
hint: Count what you still need. Take a letter in: need goes down. Let it go: need goes up.
hint: Keep one more number: how many letters are still missing in total. If it is 0, the window is complete.
hint: While it is complete, measure and shrink from the left.
after: O(n) time. The number of missing letters saves you from comparing all counters each time.
java:
String smallest(String s, String t) {
  int[] need = new int[128];
  for (char c : t.toCharArray()) need[c]++;
  int missing = t.length(), left = 0, start = 0, len = Integer.MAX_VALUE;
  for (int right = 0; right < s.length(); right++) {
    if (need[s.charAt(right)]-- > 0) missing--;
    while (missing == 0) {
      if (right - left + 1 < len) { start = left; len = right - left + 1; }
      if (++need[s.charAt(left++)] > 0) missing++;
    }
  }
  return len == Integer.MAX_VALUE ? "" : s.substring(start, start + len);
}
js:
function smallest(s, t) {
  const need = {};
  for (const c of t) need[c] = (need[c] || 0) + 1;
  let missing = t.length, left = 0, best = '';
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    if ((need[c] || 0) > 0) missing--;
    need[c] = (need[c] || 0) - 1;
    while (missing === 0) {
      if (!best || right - left + 1 < best.length) best = s.slice(left, right + 1);
      const gone = s[left++];
      need[gone]++;
      if (need[gone] > 0) missing++;
    }
  }
  return best;
}
```

```quiz Which problem does NOT fit a sliding window?
- Longest part with at most two different letters | It fits: too many letters, shrink.
- Best sum of five days in a row | It fits: fixed size.
* Two numbers anywhere in the list with sum 10 | Right. They don’t have to be neighbours. Use a map.
```

?* What is a sliding window?
A part of neighbours that moves over an array or text. I keep something about it up to date, for example the sum or letter counts, and only change it for the element that comes in and the one that goes out. That turns O(n · k) into O(n).
?* Why is a while loop inside of a for loop still O(n) here?
The left edge only moves forward, at most n times over the whole run. So both edges together make at most 2n steps.
? How do you know that a problem needs a window?
Words such as “longest”, “shortest” or “number of” together with “subarray” or “substring”: neighbours in a row, plus a rule that gets easier when the part gets shorter.
?+ Shortest part with sum at least k, but with negative numbers?
Then growing can make the sum smaller and the window no longer works. I would use prefix sums with a deque that keeps the totals in rising order. That is O(n) too, but harder.
?+ How do you find the biggest number in every window of size k?
With a deque of places whose values go down. The front is always the biggest. New values throw out all smaller ones from the back. O(n) in total.
