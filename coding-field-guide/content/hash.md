= At the coat check you hand in your jacket and get number 42. When you come back, nobody searches through all jackets. They walk straight to hook 42. A hash map does the same: it calculates a hook from the key.

## How it works inside

@demo buckets

1. The **hash function** makes a number out of the key.
2. Number modulo table size gives the **bucket**.
3. In the bucket there are only a few entries. The map compares them with `equals`.

Two keys in the same bucket are a **collision**. That is normal. The map keeps both, in a small list (or in Java in a small tree if it gets long). If the table gets too full, it doubles and spreads everything again.

> On average: put, get and contains cost O(1). In the worst case, if everything lands in one bucket, O(n). Java makes it O(log n) with trees.

## Three jobs

Nearly every interview problem with a map uses it for one of three things.

**1. Have I seen it?** Two sum: which partner does this number need, and was it already here?

@demo twosum

```code Two sum in one walk
java:
void main() {
  int[] nums = {2, 7, 11, 15};
  int target = 18;
  Map<Integer, Integer> where = new HashMap<>();      // number → place
  for (int i = 0; i < nums.length; i++) {
    int need = target - nums[i];
    if (where.containsKey(need)) System.out.println(where.get(need) + " and " + i);
    where.put(nums[i], i);
  }
}
js:
const nums = [2, 7, 11, 15];
const target = 18;
const where = new Map();                              // number → place
nums.forEach((x, i) => {
  const need = target - x;
  if (where.has(need)) console.log(where.get(need) + ' and ' + i);
  where.set(x, i);
});
```

**2. How often?** Count letters, words, votes.

```code Count
java:
void main() {
  Map<Character, Integer> count = new TreeMap<>();
  for (char c : "banana".toCharArray()) count.merge(c, 1, Integer::sum);
  for (char c : count.keySet()) System.out.println(c + " " + count.get(c));
}
js:
const count = new Map();
for (const c of 'banana') count.set(c, (count.get(c) || 0) + 1);
for (const c of [...count.keys()].sort()) console.log(c + ' ' + count.get(c));
```

**3. What belongs together?** Find a key that is the same for all members of a group. For anagrams: the sorted letters.

! In Java, a key needs matching `equals` and `hashCode`, and it must not change while it is in the map. An `int[]` as a key doesn’t work: two arrays with the same content are different keys. Make a string or a record from it. In JavaScript the same holds for arrays and objects as keys of a `Map`.

```problem two | Two sum | easy
Return the places of the two numbers that add up to target. There is exactly one pair. The smaller place comes first.
fn: int[] twoSum(int[] nums, int target)
test: [2, 7, 11, 15], 9 => [0, 1]
test: [3, 2, 4], 6 => [1, 2]
test: [3, 3], 6 => [0, 1]
test: [-1, -2, -3, -4, -5], -8 => [2, 4]
test: [0, 4, 3, 0], 0 => [0, 3]
hint: For each number you know exactly which partner it needs.
hint: Keep a map from number to place. Look for the partner before you put the number in.
after: O(n) time and O(n) space, instead of O(n²) for all pairs.
java:
int[] twoSum(int[] nums, int target) {
  Map<Integer, Integer> where = new HashMap<>();
  for (int i = 0; i < nums.length; i++) {
    Integer j = where.get(target - nums[i]);
    if (j != null) return new int[]{j, i};
    where.put(nums[i], i);
  }
  return new int[0];
}
js:
function twoSum(nums, target) {
  const where = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (where.has(need)) return [where.get(need), i];
    where.set(nums[i], i);
  }
  return [];
}
```

```problem anagrams | Group the anagrams | medium
Put words together that have the same letters. The order of the groups and inside of the groups doesn’t matter.
fn: List<List<String>> groups(String[] words)
any: deep
test: ["eat", "tea", "tan", "ate", "nat", "bat"] => [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]
test: [""] => [[""]]
test: ["a"] => [["a"]]
test: ["ab", "ba", "abb"] => [["ab", "ba"], ["abb"]]
hint: What do “eat” and “tea” have in common that you could use as a key?
hint: The sorted letters: aet.
after: n words with up to k letters: O(n · k log k). With letter counts as a key it is O(n · k).
java:
List<List<String>> groups(String[] words) {
  Map<String, List<String>> map = new HashMap<>();
  for (String w : words) {
    char[] c = w.toCharArray();
    Arrays.sort(c);
    map.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(w);
  }
  return new ArrayList<>(map.values());
}
js:
function groups(words) {
  const map = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(w);
  }
  return [...map.values()];
}
```

```problem streak | Longest run of numbers | medium
The list isn’t sorted. How long is the longest run of numbers that follow each other, such as 1, 2, 3, 4? Aim for O(n), so don’t sort.
fn: int longestRun(int[] nums)
test: [100, 4, 200, 1, 3, 2] => 4
test: [0, 3, 7, 2, 5, 8, 4, 6, 0, 1] => 9
test: [] => 0
test: [1, 1, 1] => 1
test: [-1, 0, 1, 5] => 3
hint: Put everything into a set. Then “is x + 1 there?” costs O(1).
hint: Only start to count at the beginning of a run: when x - 1 is not in the set.
after: O(n). There is a loop in a loop, but every number is only visited twice.
java:
int longestRun(int[] nums) {
  Set<Integer> set = new HashSet<>();
  for (int x : nums) set.add(x);
  int best = 0;
  for (int x : set) {
    if (set.contains(x - 1)) continue;       // not the start of a run
    int end = x;
    while (set.contains(end + 1)) end++;
    best = Math.max(best, end - x + 1);
  }
  return best;
}
js:
function longestRun(nums) {
  const set = new Set(nums);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue;            // not the start of a run
    let end = x;
    while (set.has(end + 1)) end++;
    best = Math.max(best, end - x + 1);
  }
  return best;
}
```

```problem subsum | Parts with sum k | medium
How many parts of the list (neighbours) add up to exactly k? Numbers can be negative.
fn: int countParts(int[] nums, int k)
test: [1, 1, 1], 2 => 2
test: [1, 2, 3], 3 => 2
test: [1, -1, 0], 0 => 3
test: [5], 5 => 1
test: [3, 4, 7, 2, -3, 1, 4, 2], 7 => 4
hint: Think of the running total. A part from i to j has the sum total(j) - total(i - 1).
hint: At each place ask: how often did I see the total (now - k) before?
hint: Start the map with “total 0 was seen once”, for parts that begin at the start.
after: O(n) time and space. Prefix sums plus a hash map: a very common pair.
java:
int countParts(int[] nums, int k) {
  Map<Integer, Integer> seen = new HashMap<>();
  seen.put(0, 1);
  int total = 0, count = 0;
  for (int x : nums) {
    total += x;
    count += seen.getOrDefault(total - k, 0);
    seen.merge(total, 1, Integer::sum);
  }
  return count;
}
js:
function countParts(nums, k) {
  const seen = new Map([[0, 1]]);
  let total = 0, count = 0;
  for (const x of nums) {
    total += x;
    count += seen.get(total - k) || 0;
    seen.set(total, (seen.get(total) || 0) + 1);
  }
  return count;
}
```

```quiz Two different keys have the same hash code. What happens in the map?
- The second one replaces the first one | Only if equals also says that they are the same.
* Both are kept in the same bucket and told apart with equals | Right. That is a collision, and it is normal.
- There is an error | Collisions happen all the time.
```

?* How does a hash map work?
It calculates a number from the key with a hash function and takes it modulo the table size. That gives a bucket. In the bucket it compares the few entries with equals. If the table gets too full, by default at 75 percent in Java, it doubles and the entries move. On average get and put are O(1).
?* What is a collision and how is it solved?
Two keys land in the same bucket. Either each bucket holds a list (chaining, as in Java, which turns long lists into trees), or the map looks for the next free place (open addressing).
?* When do you use a set and when a map?
A set if I only want to know whether something is there. A map if I need something along with it: the place, the number, the group.
? Why can’t I use a changing object as a key?
Its hash code changes, so the map looks in a different bucket and doesn’t find it any more. Keys should be immutable.
?+ Two sum if the list is sorted?
Then two pointers from both ends find it in O(n) with O(1) extra space. No map needed.
?+ When is a sorted map better?
If I need order: the smallest key, the next bigger key, or all keys in a range. TreeMap does that in O(log n). A hash map can’t.
