= You hold a hand of cards. You take the next card and push it into the right place. That is insertion sort, and you never learned it in school. In interviews you rarely have to write a sort. But you should know how the main ones work and what they cost. And very often “sort first” is the first half of the solution.

## Four ways to make order

@demo sorts

| Method | Idea | Normal | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Bubble | swap wrong neighbours | O(n²) | O(n²) | O(1) | yes |
| Insertion | push into the right place | O(n²) | O(n²) | O(1) | yes |
| Merge | halve, sort, zip together | O(n log n) | O(n log n) | O(n) | yes |
| Quick | small left, big right, repeat | O(n log n) | O(n²) | O(log n) | no |
| Heap | take the biggest again and again | O(n log n) | O(n log n) | O(1) | no |

**Stable** means: equal elements keep their order. You sort orders by date and then by customer. With a stable sort the dates stay in order for each customer.

> Sorting by comparing can’t be faster than O(n log n). If the values are small whole numbers, you can count them instead: O(n + k).

## What your language does

- **Java:** `Arrays.sort(int[])` is a quick sort with two pivots, not stable, but for plain numbers nobody sees the difference. `Arrays.sort` for objects and `list.sort` use TimSort: merge plus insertion, stable.
- **JavaScript:** `sort()` is stable since 2019, in V8 also TimSort. Without a function it compares as text.

```code Sort by a rule
java:
record Person(String name, int age) {}
void main() {
  List<Person> people = new ArrayList<>(List.of(new Person("Ravi", 31), new Person("Asha", 25), new Person("Dev", 31)));
  people.sort(Comparator.comparingInt(Person::age).reversed().thenComparing(Person::name));
  for (Person p : people) System.out.println(p.name() + " " + p.age());
}
js:
const people = [{ name: 'Ravi', age: 31 }, { name: 'Asha', age: 25 }, { name: 'Dev', age: 31 }];
people.sort((a, b) => b.age - a.age || (a.name < b.name ? -1 : 1));
for (const p of people) console.log(p.name + ' ' + p.age);
```

! In Java `(a, b) -> a - b` can overflow with very big and very small numbers. `Integer.compare(a, b)` is safe.

## Merge: two sorted rows into one

This small step is the heart of merge sort, and it comes back in many problems.

```code Zip two sorted rows
java:
void main() {
  int[] a = {1, 4, 6}, b = {2, 3, 9, 10};
  StringBuilder out = new StringBuilder();
  int i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (j == b.length || (i < a.length && a[i] <= b[j])) out.append(a[i++]).append(" ");
    else out.append(b[j++]).append(" ");
  }
  System.out.println(out.toString().trim());
}
js:
const a = [1, 4, 6], b = [2, 3, 9, 10], out = [];
let i = 0, j = 0;
while (i < a.length || j < b.length) {
  if (j === b.length || (i < a.length && a[i] <= b[j])) out.push(a[i++]);
  else out.push(b[j++]);
}
console.log(out.join(' '));
```

## Intervals: sort by the start

Meetings, bookings, shifts: a start and an end. If you sort by start, you only have to compare each one with the last one.

@demo intervals

Two intervals overlap if the next one starts before the last one ends.

```problem mergesort | Write merge sort | medium
Sort the numbers from small to big. Don’t use a built-in sort. Aim for O(n log n) in every case.
fn: int[] sort(int[] nums)
test: [5, 2, 3, 1] => [1, 2, 3, 5]
test: [5, 1, 1, 2, 0, 0] => [0, 0, 1, 1, 2, 5]
test: [] => []
test: [7] => [7]
test: [-3, 9, -10, 4, 4, 0] => [-10, -3, 0, 4, 4, 9]
hint: A row with zero or one element is already sorted.
hint: Halve, sort both halves with the same function, then zip them together.
after: O(n log n) time: log n levels, n steps on each. O(n) space.
java:
int[] sort(int[] nums) {
  if (nums.length < 2) return nums;
  int mid = nums.length / 2;
  int[] a = sort(Arrays.copyOfRange(nums, 0, mid)), b = sort(Arrays.copyOfRange(nums, mid, nums.length));
  int[] out = new int[nums.length];
  for (int k = 0, i = 0, j = 0; k < out.length; k++) {
    if (j == b.length || (i < a.length && a[i] <= b[j])) out[k] = a[i++];
    else out[k] = b[j++];
  }
  return out;
}
js:
function sort(nums) {
  if (nums.length < 2) return nums;
  const mid = nums.length >> 1, a = sort(nums.slice(0, mid)), b = sort(nums.slice(mid)), out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
  return [...out, ...a.slice(i), ...b.slice(j)];
}
```

```problem flag | Three colours | medium
The array has only 0, 1 and 2. Sort it in one walk, without counting and without a built-in sort. Change the array itself.
fn: void sortColors(int[] nums)
test: [2, 0, 2, 1, 1, 0] => [0, 0, 1, 1, 2, 2]
test: [2, 0, 1] => [0, 1, 2]
test: [0] => [0]
test: [1, 2, 0, 0, 2] => [0, 0, 1, 2, 2]
test: [2, 2, 2] => [2, 2, 2]
hint: Keep a border for the zeros on the left and one for the twos on the right.
hint: Found a 0: swap it to the left border. Found a 2: swap it to the right border.
hint: After a swap with the right border don’t move on: you haven’t looked at the new number yet.
after: Known as the Dutch national flag. O(n) time, O(1) space. Quick sort uses the same idea.
java:
void sortColors(int[] nums) {
  int left = 0, i = 0, right = nums.length - 1;
  while (i <= right) {
    if (nums[i] == 0) swap(nums, i++, left++);
    else if (nums[i] == 2) swap(nums, i, right--);
    else i++;
  }
}
void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
js:
function sortColors(nums) {
  let left = 0, i = 0, right = nums.length - 1;
  const swap = (a, b) => { [nums[a], nums[b]] = [nums[b], nums[a]]; };
  while (i <= right) {
    if (nums[i] === 0) swap(i++, left++);
    else if (nums[i] === 2) swap(i, right--);
    else i++;
  }
}
```

```problem merge | Merge the meetings | medium
Put overlapping times together. Times that only touch, such as [1, 4] and [4, 5], belong together as well. Return them sorted by start.
fn: int[][] merge(int[][] times)
test: [[1, 3], [2, 6], [8, 10], [15, 18]] => [[1, 6], [8, 10], [15, 18]]
test: [[1, 4], [4, 5]] => [[1, 5]]
test: [[5, 6], [1, 9]] => [[1, 9]]
test: [[1, 2]] => [[1, 2]]
test: [[6, 8], [1, 3], [2, 4], [7, 9]] => [[1, 4], [6, 9]]
hint: Sort by the start. Then you only have to look at the last result.
hint: Does the next one start before the last one ends? Then make the last one longer.
hint: Longer means the bigger of both ends. The second one could lie completely inside.
after: O(n log n) for sorting, then one walk.
java:
int[][] merge(int[][] times) {
  Arrays.sort(times, (a, b) -> Integer.compare(a[0], b[0]));
  List<int[]> out = new ArrayList<>();
  for (int[] t : times) {
    if (out.isEmpty() || out.get(out.size() - 1)[1] < t[0]) out.add(t);
    else out.get(out.size() - 1)[1] = Math.max(out.get(out.size() - 1)[1], t[1]);
  }
  return out.toArray(new int[0][]);
}
js:
function merge(times) {
  times.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const t of times) {
    const last = out.at(-1);
    if (!last || last[1] < t[0]) out.push(t);
    else last[1] = Math.max(last[1], t[1]);
  }
  return out;
}
```

```problem rooms | How many rooms? | medium
Each meeting has a start and an end. How many rooms do you need so that no two meetings share a room at the same time? If one ends at 10 and another starts at 10, they can use the same room.
fn: int rooms(int[][] times)
test: [[0, 30], [5, 10], [15, 20]] => 2
test: [[7, 10], [2, 4]] => 1
test: [[1, 5], [5, 8]] => 1
test: [] => 0
test: [[1, 4], [2, 5], [3, 6], [4, 7]] => 3
hint: Think of a door counter: at each start one more room is used, at each end one less.
hint: Sort all starts and all ends separately. Walk through both.
after: O(n log n). Another way: a heap with the end times of the used rooms.
java:
int rooms(int[][] times) {
  int n = times.length, used = 0, most = 0, e = 0;
  int[] start = new int[n], end = new int[n];
  for (int i = 0; i < n; i++) { start[i] = times[i][0]; end[i] = times[i][1]; }
  Arrays.sort(start);
  Arrays.sort(end);
  for (int s : start) {
    while (end[e] <= s) { used--; e++; }     // these are free again
    most = Math.max(most, ++used);
  }
  return most;
}
js:
function rooms(times) {
  const start = times.map(t => t[0]).sort((a, b) => a - b), end = times.map(t => t[1]).sort((a, b) => a - b);
  let used = 0, most = 0, e = 0;
  for (const s of start) {
    while (end[e] <= s) { used--; e++; }     // these are free again
    most = Math.max(most, ++used);
  }
  return most;
}
```

```quiz You sort a list by date. Then you sort the result by city. In each city the dates should stay in order. What do you need?
- A fast sort | Speed says nothing about equal elements.
* A stable sort | Right. Stable means: equal elements keep their order.
- Quick sort | The usual quick sort is not stable.
```

?* Explain merge sort and quick sort. When would you take which?
Merge sort halves the row, sorts both halves and zips them together. Always O(n log n), stable, but it needs O(n) extra space. Quick sort chooses a pivot, puts smaller ones to the left and bigger ones to the right, and repeats. It works in place and is very fast in practice, but O(n²) in the worst case. For linked lists, huge files and if stability matters: merge sort.
?* What does stable mean?
Elements that are equal for the sort keep their order from before. It matters if you sort by several fields one after the other.
?* Which sort does Java use?
For primitive arrays a quick sort with two pivots. For objects TimSort, a mix of merge sort and insertion sort that uses parts that are already in order. TimSort is stable and O(n) for sorted input.
? When is quick sort O(n²)?
If the pivot is always the smallest or biggest one, for example the first element of a row that is already sorted. A random pivot or the middle of three makes that very unlikely.
? Can sorting be faster than O(n log n)?
Not by comparing. If the values lie in a small range, counting sort does it in O(n + k). Radix sort works digit by digit.
?+ How do you sort 100 GB with 4 GB of memory?
I read pieces that fit into memory, sort each one and write it to disk. Then I merge all pieces with a heap that always gives the smallest next element. That is external merge sort.
