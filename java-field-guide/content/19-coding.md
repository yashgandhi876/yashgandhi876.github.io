@chapter coding | The coding round | Twelve small programs, with the thinking behind them
Talk while you code. First repeat the problem, then ask about edge cases, then say the simple way, then the better way. Try each one yourself before you open the answer. All of them were run on Java 21 and 25.
@topic 1. Is it a palindrome?
Two fingers, one at each end, moving inwards. O(n) time, no extra memory.
```java Palindrome
static boolean isPalindrome(String s) {
    int i = 0, j = s.length() - 1;
    while (i < j) {
        if (!Character.isLetterOrDigit(s.charAt(i))) i++;
        else if (!Character.isLetterOrDigit(s.charAt(j))) j--;
        else if (Character.toLowerCase(s.charAt(i++)) != Character.toLowerCase(s.charAt(j--))) return false;
    }
    return true;
}
---
System.out.println(isPalindrome("Nurses, run!") + " " + isPalindrome("java"));
```
```out
true false
```
@topic 2. Two numbers that add up to a target
Remember what you have seen. For each number, ask whether its partner has already passed. O(n) instead of O(n²).
```java Two sum
import java.util.*;
static int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> seen = new HashMap<>();        // value -> index
    for (int i = 0; i < a.length; i++) {
        Integer partner = seen.get(target - a[i]);
        if (partner != null) return new int[]{partner, i};
        seen.put(a[i], i);
    }
    return new int[0];
}
---
System.out.println(Arrays.toString(twoSum(new int[]{2, 7, 11, 15}, 26)));
```
```out
[2, 3]
```
@topic 3. Are the brackets balanced?
Push the closing bracket you expect. When one arrives, it must be the one on top.
```java Brackets
import java.util.*;
static boolean balanced(String s) {
    Deque<Character> expect = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        switch (c) {
            case '(' -> expect.push(')');
            case '[' -> expect.push(']');
            case '{' -> expect.push('}');
            case ')', ']', '}' -> { if (expect.isEmpty() || expect.pop() != c) return false; }
            default -> { }
        }
    }
    return expect.isEmpty();
}
---
System.out.println(balanced("{[()]}") + " " + balanced("(]") + " " + balanced("(("));
```
```out
true false false
```
@topic 4. Are two words anagrams?
Count letters up for one word and down for the other. Everything must end at zero.
```java Anagram, for a to z
static boolean anagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < a.length(); i++) { count[a.charAt(i) - 'a']++; count[b.charAt(i) - 'a']--; }
    for (int c : count) if (c != 0) return false;
    return true;
}
---
System.out.println(anagram("listen", "silent") + " " + anagram("tea", "tee"));
```
```out
true false
```
@topic 5. Longest part without a repeated letter
A window that slides. When a letter repeats, move the left side just past its last place.
```java Sliding window
import java.util.*;
static int longest(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0, left = 0;
    for (int right = 0; right < s.length(); right++) {
        Integer before = last.put(s.charAt(right), right);
        if (before != null) left = Math.max(left, before + 1);
        best = Math.max(best, right - left + 1);
    }
    return best;
}
---
System.out.println(longest("abcabcbb") + " " + longest("bbbb") + " " + longest("abba"));
```
```out
3 1 2
```
@topic 6. Binary search
Halve the sorted range each time: O(log n). Write the middle as `lo + (hi - lo) / 2`, because `lo + hi` can overflow.
```java Binary search
static int find(int[] a, int x) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == x) return mid;
        if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
---
System.out.println(find(new int[]{1, 4, 7, 9, 12}, 9) + " " + find(new int[]{1, 4, 7}, 5));
```
```out
3 -1
```
@topic 7. Biggest sum of neighbours
Walk along with a running sum. If it drops below the current number alone, start again from there. This is Kadane’s algorithm.
```java Maximum subarray
static int maxSum(int[] a) {
    int here = a[0], best = a[0];
    for (int i = 1; i < a.length; i++) {
        here = Math.max(a[i], here + a[i]);
        best = Math.max(best, here);
    }
    return best;
}
---
System.out.println(maxSum(new int[]{-2, 1, -3, 4, -1, 2, 1, -5, 4}) + " " + maxSum(new int[]{-3, -1}));
```
```out
6 -1
```
@topic 8. Reverse a linked list
Turn each arrow around, and keep a hand on the rest before you let go of it.
```java Reverse a list
class Node {
    int value; Node next;
    Node(int value, Node next) { this.value = value; this.next = next; }
}
static Node reverse(Node head) {
    Node before = null;
    while (head != null) {
        Node rest = head.next;
        head.next = before;
        before = head;
        head = rest;
    }
    return before;
}
---
Node n = reverse(new Node(1, new Node(2, new Node(3, null))));
for (; n != null; n = n.next) System.out.print(n.value + " ");
```
```out
3 2 1 
```
To find a loop in a list, use a slow and a fast pointer. If there is a loop, the fast one catches up with the slow one.
@topic 9. An LRU cache
“Least recently used” goes out first. `LinkedHashMap` can keep entries in the order they were last used.
```java LRU in a few lines
import java.util.*;
class Lru<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    Lru(int max) { super(16, 0.75f, true); this.max = max; }       // true: order by last use
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > max; }
}
---
Lru<String, Integer> cache = new Lru<>(2);
cache.put("a", 1); cache.put("b", 2);
cache.get("a");                 // now b is the oldest
cache.put("c", 3);
System.out.println(cache.keySet());
```
```out
[a, c]
```
If they want it by hand: a `HashMap` for finding, and a doubly linked list for the order. Both steps are O(1).
@topic 10. Producer and consumer
```java With a BlockingQueue
import java.util.concurrent.*;
---
BlockingQueue<String> shelf = new ArrayBlockingQueue<>(2);
Thread baker = new Thread(() -> {
    try {
        for (int i = 1; i <= 4; i++) shelf.put("bun " + i);        // waits when the shelf is full
        shelf.put("END");
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
baker.start();
for (String item; !(item = shelf.take()).equals("END"); ) System.out.print(item + ", ");
```
```out
bun 1, bun 2, bun 3, bun 4, 
```
@topic 11. Two threads print odd and even in turn
```java Taking turns with wait and notifyAll
class Turns {
    private int next = 1;
    synchronized void print(int remainder, int last) throws InterruptedException {
        while (next <= last) {
            if (next % 2 == remainder) {
                System.out.print(next++ + " ");
                notifyAll();
            } else wait();
        }
        notifyAll();
    }
}
---
Turns t = new Turns();
Thread odd = new Thread(() -> { try { t.print(1, 6); } catch (InterruptedException e) { } });
Thread even = new Thread(() -> { try { t.print(0, 6); } catch (InterruptedException e) { } });
odd.start(); even.start();
odd.join(); even.join();
```
```out
1 2 3 4 5 6 
```
@topic 12. The top K words
Count first, then keep only the best with a small heap. That is O(n log k), better than sorting everything.
```java Top K
import java.util.*;
static List<String> top(String text, int k) {
    Map<String, Integer> count = new HashMap<>();
    for (String w : text.split(" ")) count.merge(w, 1, Integer::sum);
    Queue<String> heap = new PriorityQueue<>(Comparator.<String>comparingInt(count::get)
            .thenComparing(Comparator.reverseOrder()));             // the weakest is on top
    for (String w : count.keySet()) { heap.add(w); if (heap.size() > k) heap.poll(); }
    LinkedList<String> out = new LinkedList<>();
    while (!heap.isEmpty()) out.addFirst(heap.poll());
    return out;
}
---
System.out.println(top("tea bun tea milk bun tea jam", 2));
```
```out
[tea, bun]
```
@topic Practise on your own computer
@practice
@can
- Solve six of these without looking, while talking out loud
- State time and memory for each one
