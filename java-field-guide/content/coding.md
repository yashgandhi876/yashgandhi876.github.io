= In a Java round you rarely get a riddle. You get a small everyday program, and they watch how you write Java: names, the right collection, edge cases. Talk while you type.

Data structures and algorithms have their own guide with 99 problems that you solve in the page: [Coding Problems](../coding-field-guide/). Here are the programs that are typical for Java interviews.

## Before you type

1. Say the problem in your own words.
2. Ask: can it be empty, null, negative? How big?
3. Say the simple way first, then the better one.
4. Write it, then test it by hand with one normal and one edge case.

## A cache that forgets the oldest

“Least recently used” goes out first. `LinkedHashMap` can keep entries in the order they were last used.

```java LRU in a few lines
class Lru<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    Lru(int max) { super(16, 0.75f, true); this.max = max; }       // true: order by last use
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > max; }
}

void main() {
    Lru<String, Integer> cache = new Lru<>(2);
    cache.put("a", 1); cache.put("b", 2);
    cache.get("a");                 // now b is the oldest
    cache.put("c", 3);
    System.out.println(cache.keySet());
}
===
[a, c]
```

If they want it by hand: a `HashMap` for finding, and a doubly linked list for the order. You can build it in [Build your own structure](../coding-field-guide/design.html).

## Producer and consumer

One thread makes things, another one takes them. The shelf between them has limited space. `BlockingQueue` does all the waiting.

```real With a BlockingQueue
BlockingQueue<String> shelf = new ArrayBlockingQueue<>(2);
Thread baker = new Thread(() -> {
    try {
        for (int i = 1; i <= 4; i++) shelf.put("bun " + i);        // waits when the shelf is full
        shelf.put("END");
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
});
baker.start();
for (String item; !(item = shelf.take()).equals("END"); ) System.out.print(item + ", ");
===
bun 1, bun 2, bun 3, bun 4, 
```

## Two threads take turns

One prints the odd numbers, the other one the even ones, but in the right order. This shows whether you understand `wait` and `notifyAll`.

```real Taking turns with wait and notifyAll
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

void main() throws Exception {
    Turns t = new Turns();
    Thread odd = new Thread(() -> { try { t.print(1, 6); } catch (InterruptedException e) { } });
    Thread even = new Thread(() -> { try { t.print(0, 6); } catch (InterruptedException e) { } });
    odd.start(); even.start();
    odd.join(); even.join();
}
===
1 2 3 4 5 6 
```

## Warm-ups

These are asked again and again, above all for a first job. Can you write each one in under five minutes?

```problem fib | Fibonacci | easy
0, 1, 1, 2, 3, 5, 8, … Each number is the sum of the two before it. Return number n, counted from 0.
fn: long fib(int n)
test: 0 => 0
test: 1 => 1
test: 10 => 55
test: 50 => 12586269025
hint: You only need the last two numbers.
hint: With plain recursion, fib(50) would need billions of calls.
after: O(n) time and O(1) space. Use long: fib(47) doesn’t fit in an int.
java:
long fib(int n) {
  long a = 0, b = 1;
  for (int i = 0; i < n; i++) {
    long next = a + b;
    a = b;
    b = next;
  }
  return a;
}
```

```problem leap | Leap year | easy
A year is a leap year if 4 divides it. But not if 100 divides it, unless 400 divides it too.
fn: boolean leap(int year)
test: 2024 => true
test: 1900 => false
test: 2000 => true
test: 2027 => false
hint: Two ways to be true: divided by 400, or by 4 and not by 100.
hint: year % 400 == 0 || (year % 4 == 0 && year % 100 != 0)
after: In a project you would write Year.isLeap(year).
java:
boolean leap(int year) {
  return year % 400 == 0 || (year % 4 == 0 && year % 100 != 0);
}
```

```problem armstrong | Armstrong number | medium
153 has three digits, and 1³ + 5³ + 3³ = 153. Such a number is an Armstrong number. The power is the number of digits.
fn: boolean armstrong(int n)
test: 153 => true
test: 154 => false
test: 9474 => true
test: 7 => true
test: 10 => false
hint: String.valueOf(n).length() gives the number of digits.
hint: Take the digits apart with % 10 and / 10. Multiply in a small loop.
after: Math.pow works too, but it calculates with double. A loop with int stays exact.
java:
boolean armstrong(int n) {
  int digits = String.valueOf(n).length(), sum = 0;
  for (int rest = n; rest > 0; rest /= 10) {
    int power = 1;
    for (int i = 0; i < digits; i++) power *= rest % 10;
    sum += power;
  }
  return sum == n;
}
```

```problem letters | How often is each letter? | easy
Count the letters, ignoring big and small. Skip everything that isn’t a letter. The map is sorted by letter.
fn: Map<Character, Integer> letters(String s)
test: "Tea at 8" => "{a=2, e=1, t=2}"
test: "" => "{}"
test: "Zz!" => "{z=2}"
hint: for (char c : s.toLowerCase().toCharArray())
hint: Character.isLetter(c), and merge on a TreeMap.
after: Ask in the interview: does the order matter? HashMap, LinkedHashMap or TreeMap depends on it.
java:
Map<Character, Integer> letters(String s) {
  Map<Character, Integer> map = new TreeMap<>();
  for (char c : s.toLowerCase().toCharArray()) {
    if (Character.isLetter(c)) map.merge(c, 1, Integer::sum);
  }
  return map;
}
```

```problem firstonce | First letter that comes only once | medium
Return it as text, or `-` if there is none.
fn: String firstOnce(String s)
test: "swiss" => "w"
test: "aabb" => "-"
test: "" => "-"
test: "java" => "j"
hint: Two walks: first count, then look for the first letter with the count 1.
hint: For the second walk, go over the text, not over the map.
after: O(n). With a LinkedHashMap you could also walk over the map, because it remembers the order.
java:
String firstOnce(String s) {
  Map<Character, Integer> count = new HashMap<>();
  for (char c : s.toCharArray()) count.merge(c, 1, Integer::sum);
  for (char c : s.toCharArray()) {
    if (count.get(c) == 1) return String.valueOf(c);
  }
  return "-";
}
```

```problem dups | Which ones come twice? | easy
Return all numbers that come more than once. Each only once in the answer, in the order in which the repeat is noticed.
fn: List<Integer> repeats(int[] a)
test: [1, 2, 1, 3, 2, 1] => [1, 2]
test: [1, 2, 3] => []
test: [5, 5, 5] => [5]
hint: set.add(x) returns false if x was already there.
hint: Use a second set that remembers the order for the answer.
after: The return value of add saves you a call of contains.
java:
List<Integer> repeats(int[] a) {
  Set<Integer> seen = new HashSet<>(), twice = new LinkedHashSet<>();
  for (int x : a) if (!seen.add(x)) twice.add(x);
  return new ArrayList<>(twice);
}
```

?* How do you swap two numbers without a third variable?
`a = a + b; b = a - b; a = a - b;` or three times XOR. Add that nobody should do this in a real project: a third variable is clearer and just as fast.

?* How do you find duplicates in a list?
Walk over it and add each item to a `HashSet`. If `add` returns false, the item was there before. O(n) time and O(n) space.

?* How would you make an LRU cache in Java?
The short way is a `LinkedHashMap` with access order and `removeEldestEntry`. By hand it is a `HashMap` plus a doubly linked list, so that both `get` and `put` are O(1).

? How do you solve producer and consumer?
With a `BlockingQueue` of limited size: `put` waits when it is full, `take` waits when it is empty. By hand it is `synchronized`, `wait` in a loop and `notifyAll`.

? Why do you write List on the left and ArrayList on the right?
The rest of the code then depends only on the interface. You can choose another list later by changing one place.

?+ How would you test this method?
Name the cases: normal, empty, one item, all the same, very large, null if it is allowed. Naming them without being asked makes a good impression.

?+ Your solution works. What would you improve?
Talk about names, time and space, and what happens with a million items. Say what you would leave as it is, and why.
