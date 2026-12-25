= A treasure hunt: each note tells you where the next note is. You can’t jump to note 7. You have to follow the trail. But to put a new note in between, you only change one other note. That is a linked list.

## What it is

Each **node** has a value and an arrow to the next node. The last one points to `null`. You only get the first one, the **head**.

```code Make a list and walk along it
java:
void main() {
  ListNode head = new ListNode(1, new ListNode(2, new ListNode(3)));
  for (ListNode n = head; n != null; n = n.next) System.out.println(n.val);
}
js:
const head = new ListNode(1, new ListNode(2, new ListNode(3)));
for (let n = head; n; n = n.next) console.log(n.val);
```

`ListNode` with `val` and `next` is already there in all boxes of this page.

| | Array | Linked list |
|---|---|---|
| place i | O(1) | O(n) |
| add at the front | O(n) | O(1) |
| add after a node you hold | O(n) | O(1) |
| memory | tight, fast to read | extra arrow for each element |

In daily work you rarely need one. In interviews they come up often, because they show whether you can keep track of pointers.

## Move 1: turn the arrows

@demo reverse

> Save the next node **before** you turn the arrow. Else the rest of the list is gone.

## Move 2: fast and slow

One runner takes one step, the other two. When the fast one is at the end, the slow one is in the middle. And if there is a **circle**, the fast one catches the slow one, like on a running track.

@demo hare

## Move 3: a dummy in front

Often the first node is a special case: what if exactly this one has to go? Put a **dummy node** in front of the head. Then every real node has one before it. At the end return `dummy.next`.

```code Remove all 7s
java:
ListNode remove(ListNode head, int x) {
  ListNode dummy = new ListNode(0, head), n = dummy;
  while (n.next != null) {
    if (n.next.val == x) n.next = n.next.next;   // jump over it
    else n = n.next;
  }
  return dummy.next;
}
void main() {
  ListNode list = new ListNode(7, new ListNode(1, new ListNode(7, new ListNode(2))));
  for (ListNode n = remove(list, 7); n != null; n = n.next) System.out.println(n.val);
}
js:
function remove(head, x) {
  const dummy = new ListNode(0, head);
  let n = dummy;
  while (n.next) {
    if (n.next.val === x) n.next = n.next.next;  // jump over it
    else n = n.next;
  }
  return dummy.next;
}
const list = new ListNode(7, new ListNode(1, new ListNode(7, new ListNode(2))));
for (let n = remove(list, 7); n; n = n.next) console.log(n.val);
```

```problem revlist | Reverse a list | easy
Turn the list round and return the new head. In the examples a list is written as an array.
fn: ListNode reverse(ListNode head)
test: [1, 2, 3, 4, 5] => [5, 4, 3, 2, 1]
test: [1, 2] => [2, 1]
test: [] => []
test: [9] => [9]
hint: You need three things: the node before, the current node, and the next one.
hint: Save next, turn the arrow, then move both one step on.
after: O(n) time, O(1) space. With recursion it is short too, but needs O(n) stack.
java:
ListNode reverse(ListNode head) {
  ListNode before = null, now = head;
  while (now != null) {
    ListNode next = now.next;
    now.next = before;
    before = now;
    now = next;
  }
  return before;
}
js:
function reverse(head) {
  let before = null, now = head;
  while (now) {
    const next = now.next;
    now.next = before;
    before = now;
    now = next;
  }
  return before;
}
```

```problem circle | Is there a circle? | easy
Does following the arrows lead in a circle? Use O(1) extra space.
fn: boolean hasCircle(Loop head)
test: {"list": [3, 2, 0, -4], "back": 1} => true
test: {"list": [1, 2], "back": -1} => false
test: {"list": [1], "back": 0} => true
test: {"list": [], "back": -1} => false
test: {"list": [1, 2, 3, 4, 5], "back": -1} => false
hint: A set with all visited nodes works, but needs O(n) space.
hint: Two runners, one twice as fast. What happens on a round track?
after: Floyd’s algorithm. O(n) time, O(1) space. In a circle the distance shrinks by one with each step, so they must meet.
java:
boolean hasCircle(ListNode head) {
  ListNode slow = head, fast = head;
  while (fast != null && fast.next != null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow == fast) return true;
  }
  return false;
}
js:
function hasCircle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
```

```problem mergelists | Merge two sorted lists | easy
Both lists are sorted. Zip them into one sorted list.
fn: ListNode merge(ListNode a, ListNode b)
test: [1, 2, 4], [1, 3, 4] => [1, 1, 2, 3, 4, 4]
test: [], [] => []
test: [], [0] => [0]
test: [5], [1, 2, 4] => [1, 2, 4, 5]
hint: A dummy node in front saves you from asking “is this the first one?”
hint: Always hang the smaller one at the end. If one list is empty, hang on the rest of the other.
after: O(n + m) time, O(1) space: only arrows change.
java:
ListNode merge(ListNode a, ListNode b) {
  ListNode dummy = new ListNode(0), end = dummy;
  while (a != null && b != null) {
    if (a.val <= b.val) { end.next = a; a = a.next; }
    else { end.next = b; b = b.next; }
    end = end.next;
  }
  end.next = a != null ? a : b;
  return dummy.next;
}
js:
function merge(a, b) {
  const dummy = new ListNode(0);
  let end = dummy;
  while (a && b) {
    if (a.val <= b.val) { end.next = a; a = a.next; }
    else { end.next = b; b = b.next; }
    end = end.next;
  }
  end.next = a || b;
  return dummy.next;
}
```

```problem nthend | Remove the n-th from the end | medium
Remove the n-th node counted from the end, in a single walk. n is always valid.
fn: ListNode remove(ListNode head, int n)
test: [1, 2, 3, 4, 5], 2 => [1, 2, 3, 5]
test: [1], 1 => []
test: [1, 2], 1 => [1]
test: [1, 2], 2 => [2]
hint: Two pointers with a distance of n. When the front one is at the end, where is the back one?
hint: You need the node before the one to remove. Start with a dummy.
after: O(n) time, one walk, O(1) space.
java:
ListNode remove(ListNode head, int n) {
  ListNode dummy = new ListNode(0, head), front = dummy, back = dummy;
  for (int i = 0; i < n; i++) front = front.next;
  while (front.next != null) { front = front.next; back = back.next; }
  back.next = back.next.next;
  return dummy.next;
}
js:
function remove(head, n) {
  const dummy = new ListNode(0, head);
  let front = dummy, back = dummy;
  for (let i = 0; i < n; i++) front = front.next;
  while (front.next) { front = front.next; back = back.next; }
  back.next = back.next.next;
  return dummy.next;
}
```

```problem reorder | From outside to inside | medium
Change the list 1, 2, 3, 4, 5 into 1, 5, 2, 4, 3: first, last, second, last but one, and so on. Change the arrows, not the values.
fn: void reorder(ListNode head)
test: [1, 2, 3, 4] => [1, 4, 2, 3]
test: [1, 2, 3, 4, 5] => [1, 5, 2, 4, 3]
test: [1] => [1]
test: [1, 2] => [1, 2]
hint: You already know all three moves for this.
hint: Find the middle, reverse the second half, then zip both halves together.
hint: Don’t forget to cut the list in the middle.
after: O(n) time, O(1) space. Middle, reverse and merge in one problem: that is why it is popular.
java:
void reorder(ListNode head) {
  ListNode slow = head, fast = head;
  while (fast.next != null && fast.next.next != null) { slow = slow.next; fast = fast.next.next; }
  ListNode now = slow.next, back = null;
  slow.next = null;                                   // cut
  while (now != null) { ListNode next = now.next; now.next = back; back = now; now = next; }
  ListNode front = head;
  while (back != null) {
    ListNode f = front.next, b = back.next;
    front.next = back;
    back.next = f;
    front = f;
    back = b;
  }
}
js:
function reorder(head) {
  let slow = head, fast = head;
  while (fast.next && fast.next.next) { slow = slow.next; fast = fast.next.next; }
  let now = slow.next, back = null;
  slow.next = null;                                   // cut
  while (now) { const next = now.next; now.next = back; back = now; now = next; }
  let front = head;
  while (back) {
    const f = front.next, b = back.next;
    front.next = back;
    back.next = f;
    front = f;
    back = b;
  }
}
```

```quiz You turn the arrow of a node to the one before it. What must you do first?
- Nothing | Then you lose the way to the rest of the list.
* Save the next node in a variable | Right. The arrow was the only way there.
- Copy the whole list | That costs memory and isn’t needed.
```

?* How do you find a circle in a linked list?
With two pointers: slow takes one step, fast takes two. If fast reaches the end, there is no circle. If they meet, there is one. O(n) time and O(1) space. A set of visited nodes is easier but needs O(n) space.
?* How do you reverse a linked list?
I walk along it with “before” and “now”. In each step I save the next node, turn the arrow of now to before, and move both on. At the end before is the new head.
?* When is a linked list better than an array?
If I often add or remove at the front or at a node that I already hold. For example in an LRU cache: a hash map finds the node, and the double linked list moves it in O(1). For most other things arrays are faster.
? How do you find the middle in one walk?
Fast and slow. When the fast pointer is at the end, the slow one stands in the middle.
? What is a dummy node for?
It stands before the head, so that removing or adding the first node is no special case. At the end I return dummy.next.
?+ Where does the circle start?
After both have met, I put one pointer back to the head. Then both take single steps. They meet exactly at the start of the circle, because the way from the head is as long as the rest of the circle, plus maybe full rounds.
?+ What is a double linked list?
Each node also knows the one before it. So you can remove a node in O(1) if you hold it, and walk in both directions. It costs one more pointer for each node.
