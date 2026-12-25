= You are in a new city and look for a restaurant. You can start to run. Or you look at the map for one minute and then walk. In a coding interview most people run. The ones who look at the map first arrive earlier.

## What the interviewer wants to see

It isn’t only “does the code work”. Interviewers mostly look at four things:

| They look at | Good sign |
|---|---|
| Understanding | you ask about empty input, size and special cases |
| Thinking | you compare two ways and say what each one costs |
| Code | clear names, small parts, it runs |
| Checking | you test with an example yourself and find your own mistakes |

A person who finds a simple solution, explains it well and improves it with a hint often does better than someone who types the perfect answer in silence.

## Six steps

@demo steps

1. **Repeat** the problem in your own words. Ask questions: Can it be empty? Are there negative numbers? How big is it? Is it sorted?
2. **Example** by hand. A small one, on paper. Watch what your head does.
3. **Simple way first.** “I could try all pairs. That is O(n²).” Now you have something.
4. **Better way.** Ask: What do I calculate twice? What would I like to know at once? Would sorting help?
5. **Code** it, while you say what you are doing.
6. **Test** with your example and with a nasty one: empty, one element, all the same.

> Say the simple way out loud, even if it is slow. It shows that you understood, and you have a safety net.

## One problem, all six steps

“Give me the second biggest number in a list.”

- **Repeat and ask:** Does the biggest count twice in `[5, 5, 3]`? Let’s say: we want the second biggest **different** number, so 3. And if there is none? Return -1.
- **Example:** `[4, 9, 7]` gives 7.
- **Simple way:** sort, then walk back from the end. Costs O(n log n).
- **Better way:** walk once and remember two numbers, the best and the second best. O(n).
- **Code and test:**

```code Walk once, remember two
java:
int second(int[] nums) {
  int best = -1, next = -1;                 // all numbers are 0 or more
  for (int x : nums) {
    if (x > best) { next = best; best = x; }
    else if (x > next && x < best) next = x;
  }
  return next;
}
void main() {
  System.out.println(second(new int[]{4, 9, 7}));
  System.out.println(second(new int[]{5, 5, 3}));
  System.out.println(second(new int[]{2}));
}
js:
function second(nums) {
  let best = -1, next = -1;                 // all numbers are 0 or more
  for (const x of nums) {
    if (x > best) { next = best; best = x; }
    else if (x > next && x < best) next = x;
  }
  return next;
}
console.log(second([4, 9, 7]));
console.log(second([5, 5, 3]));
console.log(second([2]));
```

## How the problems on this page work

Every problem has examples, hints and tests. Choose Java or JavaScript, write your answer, and press “Check my answer”. Your code runs here in the browser. Try for 20 minutes before you look at the solution. If you have to look, no problem: read it, close it, and write it yourself. Come back to it after three days.

```problem second | Second biggest | easy
Return the second biggest different number. All numbers are 0 or more. If there is no second one, return -1.
fn: int secondBiggest(int[] nums)
test: [4, 9, 7] => 7
test: [5, 5, 3] => 3
test: [2] => -1
test: [] => -1
test: [8, 8] => -1
test: [1, 2, 3, 4] => 3
test: [0, 6] => 0
hint: You need to remember two numbers while you walk.
hint: When you find a new best, the old best becomes the second best.
after: One walk: O(n) time, O(1) space.
java:
int secondBiggest(int[] nums) {
  int best = -1, next = -1;
  for (int x : nums) {
    if (x > best) { next = best; best = x; }
    else if (x > next && x < best) next = x;
  }
  return next;
}
js:
function secondBiggest(nums) {
  let best = -1, next = -1;
  for (const x of nums) {
    if (x > best) { next = best; best = x; }
    else if (x > next && x < best) next = x;
  }
  return next;
}
```

```problem fizz | FizzBuzz | easy
For the numbers from 1 to n, return a list of texts: `Fizz` if the number can be divided by 3, `Buzz` for 5, `FizzBuzz` for both, else the number itself.
fn: List<String> fizzBuzz(int n)
test: 5 => ["1", "2", "Fizz", "4", "Buzz"]
test: 1 => ["1"]
test: 15 => ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]
hint: Which case do you have to check first?
hint: Check for 15 before 3 and 5. Or put the text together from two parts.
after: O(n). A warm-up question: they look at clean code, not at cleverness.
java:
List<String> fizzBuzz(int n) {
  List<String> out = new ArrayList<>();
  for (int i = 1; i <= n; i++) {
    String s = "";
    if (i % 3 == 0) s += "Fizz";
    if (i % 5 == 0) s += "Buzz";
    out.add(s.isEmpty() ? String.valueOf(i) : s);
  }
  return out;
}
js:
function fizzBuzz(n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    let s = '';
    if (i % 3 === 0) s += 'Fizz';
    if (i % 5 === 0) s += 'Buzz';
    out.push(s || String(i));
  }
  return out;
}
```

```quiz The interviewer gives you a problem. What do you do first?
* Repeat it in your own words and ask about special cases | Right. Two minutes here can save ten later.
- Start typing, time is short | Fast code for the wrong problem helps nobody.
- Say that you know the answer already | If you do know it, say so honestly, and still explain it.
```

?* What do you do when you are stuck?
Say it out loud: “I am stuck at this point”. Then go back to a small example and do it by hand. Ask what information is missing or calculated twice. Go through the usual helpers: a hash map, sorting, two pointers, a stack. Taking a hint is fine. Silence is worse than a hint.
?* How do you test your code without a computer?
I take a small example and go through the code line by line, and write down the variables. Then the edge cases: empty, one element, duplicates, negative numbers, already sorted, and very big values.
? Should I mention the slow solution?
Yes, in one or two sentences with its cost. It shows understanding and gives a base to improve. I only code it if I don’t find a better one in time.
? What if I already know the problem?
Say so. Then the interviewer can choose another one or see how well you explain. Pretending to discover it is easy to notice.
?+ How much should I talk while coding?
Short sentences about decisions: “I use a map here, because I need to look up quickly”. Not every line. If you need quiet to think, say “give me a minute”.
?+ Which language should I use?
The one you know best. You want to think about the problem, not about syntax. You should know its list, map, set, queue and sorting by heart.
