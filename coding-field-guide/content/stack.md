= You wash plates and put them on a pile. The one you put on last is the one you take first. That is a **stack**. At the counter it is the other way round: who comes first is served first. That is a **queue**.

## Two simple rules

| | Rule | You know it from |
|---|---|---|
| Stack | last in, first out (LIFO) | undo, the back button, open method calls |
| Queue | first in, first out (FIFO) | printer jobs, messages, [BFS in graphs](graphs.html) |

All operations cost O(1). In Java use `ArrayDeque` for both. The old class `Stack` is synchronized and slow. In JavaScript an array is a fine stack (`push`, `pop`). As a queue it is weak: `shift()` can cost O(n). For small inputs it doesn’t matter; for big ones move an index forward.

## Brackets: the classic one

A closing bracket must fit the **last** open one. “The last one” is the signal for a stack.

@demo brackets

```code Check brackets
java:
boolean valid(String s) {
  Deque<Character> open = new ArrayDeque<>();
  for (char c : s.toCharArray()) {
    if (c == '(') open.push(')');
    else if (c == '[') open.push(']');
    else if (c == '{') open.push('}');
    else if (open.isEmpty() || open.pop() != c) return false;
  }
  return open.isEmpty();
}
void main() {
  System.out.println(valid("([]{})") + " " + valid("([)]") + " " + valid("(("));
}
js:
function valid(s) {
  const pair = { '(': ')', '[': ']', '{': '}' }, open = [];
  for (const c of s) {
    if (pair[c]) open.push(pair[c]);
    else if (open.pop() !== c) return false;
  }
  return open.length === 0;
}
console.log(valid('([]{})') + ' ' + valid('([)]') + ' ' + valid('(('));
```

! Two mistakes happen all the time: popping from an empty stack (`)` comes first), and forgetting to check at the end that nothing is left open.

## The monotonic stack: who is waiting?

“For each day: how many days until it gets warmer?” Each day waits until a warmer one comes. The waiting days lie on a stack. A warm day wakes up all colder ones at the top.

@demo warmer

The values on the stack always go down from bottom to top. That is why it is called **monotonic**. Every day goes on once and comes off once: O(n).

> “The next bigger”, “the next smaller”, “how far can I see”: think of a monotonic stack.

```problem brackets | Do the brackets fit? | easy
The text has only the characters `()[]{}`. Return true if every bracket is closed by the right one, in the right order.
fn: boolean valid(String s)
test: "()[]{}" => true
test: "(]" => false
test: "([)]" => false
test: "{[]}" => true
test: "((" => false
test: ")" => false
test: "" => true
hint: Which open bracket does a closing one have to match? The last one.
hint: Push open ones. For a closing one, pop and compare. At the end the stack must be empty.
after: O(n) time and space.
java:
boolean valid(String s) {
  Deque<Character> open = new ArrayDeque<>();
  for (char c : s.toCharArray()) {
    if (c == '(') open.push(')');
    else if (c == '[') open.push(']');
    else if (c == '{') open.push('}');
    else if (open.isEmpty() || open.pop() != c) return false;
  }
  return open.isEmpty();
}
js:
function valid(s) {
  const pair = { '(': ')', '[': ']', '{': '}' }, open = [];
  for (const c of s) {
    if (pair[c]) open.push(pair[c]);
    else if (open.pop() !== c) return false;
  }
  return open.length === 0;
}
```

```problem warm | Days until it gets warmer | medium
For each day, return how many days you have to wait for a warmer day. If none comes, 0.
fn: int[] waitDays(int[] temps)
test: [73, 74, 75, 71, 69, 72, 76, 73] => [1, 1, 4, 2, 1, 1, 0, 0]
test: [30, 40, 50, 60] => [1, 1, 1, 0]
test: [30, 30, 30] => [0, 0, 0]
test: [90, 80, 70, 95] => [3, 2, 1, 0]
hint: Keep the places of the days that still wait on a stack.
hint: Is today warmer than the day on top? Then this day has its answer. Pop it, and look at the next one.
after: O(n): each day goes on the stack once and comes off at most once.
java:
int[] waitDays(int[] temps) {
  int[] out = new int[temps.length];
  Deque<Integer> waiting = new ArrayDeque<>();
  for (int i = 0; i < temps.length; i++) {
    while (!waiting.isEmpty() && temps[waiting.peek()] < temps[i]) {
      int day = waiting.pop();
      out[day] = i - day;
    }
    waiting.push(i);
  }
  return out;
}
js:
function waitDays(temps) {
  const out = temps.map(() => 0), waiting = [];
  temps.forEach((t, i) => {
    while (waiting.length && temps[waiting.at(-1)] < t) {
      const day = waiting.pop();
      out[day] = i - day;
    }
    waiting.push(i);
  });
  return out;
}
```

```problem rpn | A calculator with a stack | medium
The parts come in the order “numbers first, then the sign”: `["2", "1", "+", "3", "*"]` means (2 + 1) * 3. Signs are + - * /. Division cuts off the part after the point, towards zero.
fn: int calculate(String[] parts)
test: ["2", "1", "+", "3", "*"] => 9
test: ["4", "13", "5", "/", "+"] => 6
test: ["18"] => 18
test: ["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"] => 22
test: ["7", "-2", "/"] => -3
hint: A number goes on the stack. A sign takes the two top numbers and puts the result back.
hint: Watch the order for - and /: the number you pop first is the right one.
after: O(n). This way of writing is called reverse Polish notation. Calculators and the Java virtual machine work like this.
java:
int calculate(String[] parts) {
  Deque<Integer> stack = new ArrayDeque<>();
  for (String p : parts) {
    if (p.length() == 1 && "+-*/".contains(p)) {
      int b = stack.pop(), a = stack.pop();
      stack.push(switch (p) { case "+" -> a + b; case "-" -> a - b; case "*" -> a * b; default -> a / b; });
    } else stack.push(Integer.parseInt(p));
  }
  return stack.pop();
}
js:
function calculate(parts) {
  const stack = [], run = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b) };
  for (const p of parts) {
    if (run[p]) {
      const b = stack.pop(), a = stack.pop();
      stack.push(run[p](a, b));
    } else stack.push(Number(p));
  }
  return stack.pop();
}
```

```problem twostacks | A queue from two stacks | easy
Build a queue. Inside, use only two stacks: put on top, take from top.
cls: MyQueue
op: MyQueue()
op: void push(int x)
op: int pop()
op: int peek()
op: boolean empty()
test: MyQueue(); push(1); push(2); peek(); pop(); empty() => [1, 1, false]
test: MyQueue(); push(5); pop(); empty() => [5, true]
test: MyQueue(); push(1); push(2); pop(); push(3); pop(); pop(); empty() => [1, 2, 3, true]
hint: If you tip one pile over onto another one, the order turns round.
hint: One stack for coming in, one for going out. Only when “out” is empty, tip over everything from “in”.
after: Each element is moved at most once, so all operations are O(1) on average over time.
java:
class MyQueue {
  private final Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
  MyQueue() {}
  void push(int x) { in.push(x); }
  int pop() { tip(); return out.pop(); }
  int peek() { tip(); return out.peek(); }
  boolean empty() { return in.isEmpty() && out.isEmpty(); }
  private void tip() {
    if (out.isEmpty()) while (!in.isEmpty()) out.push(in.pop());
  }
}
js:
class MyQueue {
  constructor() { this.in = []; this.out = []; }
  push(x) { this.in.push(x); }
  pop() { this.tip(); return this.out.pop(); }
  peek() { this.tip(); return this.out.at(-1); }
  empty() { return !this.in.length && !this.out.length; }
  tip() {
    if (!this.out.length) while (this.in.length) this.out.push(this.in.pop());
  }
}
```

```problem histogram | Biggest rectangle in the bars | hard
Bars of width 1 stand next to each other. Find the area of the biggest rectangle that fits into them.
fn: int biggest(int[] bars)
test: [2, 1, 5, 6, 2, 3] => 10
test: [2, 4] => 4
test: [1] => 1
test: [3, 3, 3] => 9
test: [6, 2, 5, 4, 5, 1, 6] => 12
test: [] => 0
hint: For each bar: how far can it stretch to the left and right before a lower one comes?
hint: Keep places with rising heights on a stack. A lower bar ends all higher ones.
hint: Add a bar of height 0 at the end, so that everything gets off the stack.
after: O(n) time and space. One of the harder uses of a monotonic stack.
java:
int biggest(int[] bars) {
  Deque<Integer> rising = new ArrayDeque<>();
  int best = 0;
  for (int i = 0; i <= bars.length; i++) {
    int h = i == bars.length ? 0 : bars[i];
    while (!rising.isEmpty() && bars[rising.peek()] >= h) {
      int height = bars[rising.pop()];
      int left = rising.isEmpty() ? -1 : rising.peek();
      best = Math.max(best, height * (i - left - 1));
    }
    rising.push(i);
  }
  return best;
}
js:
function biggest(bars) {
  const rising = [];
  let best = 0;
  for (let i = 0; i <= bars.length; i++) {
    const h = i === bars.length ? 0 : bars[i];
    while (rising.length && bars[rising.at(-1)] >= h) {
      const height = bars[rising.pop()];
      const left = rising.length ? rising.at(-1) : -1;
      best = Math.max(best, height * (i - left - 1));
    }
    rising.push(i);
  }
  return best;
}
```

```quiz You have to undo the last changes in an editor, step by step. What do you need?
* A stack | Right. The last change is undone first.
- A queue | It would undo the oldest change first.
- A sorted array | Nothing needs to be compared here.
```

?* What is the difference between a stack and a queue?
A stack gives back what came last, a queue what came first. Stacks are used for undo, brackets and method calls. Queues for jobs, messages and breadth-first search.
?* Why ArrayDeque and not Stack in Java?
Stack extends Vector. It is synchronized, which costs time without helping, and it lets you reach into the middle. ArrayDeque is faster and can be a stack or a queue. It doesn’t allow null.
?* How do you check balanced brackets?
Push each open one. For each closing one, the top of the stack must be its partner. At the end the stack must be empty. O(n) time and space.
? What is a monotonic stack?
A stack whose values are always in rising or falling order. Before I push a new value, I pop all that break the order. For the popped ones, the new value is the next bigger or smaller one. All in O(n).
? What is the call stack?
Each method call puts a frame with its variables on a stack, and takes it off when it returns. Recursion that is too deep fills it up: StackOverflowError in Java, a RangeError in JavaScript.
?+ Can you build a stack from queues?
Yes. With one queue: after each push, turn it so that the new element is at the front. Push then costs O(n), pop O(1).
