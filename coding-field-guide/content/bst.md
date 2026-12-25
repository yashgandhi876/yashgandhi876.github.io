= The game “higher or lower”, but as a tree. At every fork stands a number. Smaller? Go left. Bigger? Go right. After each fork about half of the numbers are gone.

## The rule

In a **binary search tree** (BST), for every node: **all** values on the left are smaller, **all** on the right are bigger. Not only the direct children, but everything below.

@demo search

| | Balanced tree | Tree that is a chain |
|---|---|---|
| search, insert, delete | O(log n) | O(n) |
| all values sorted | O(n) | O(n) |

If you insert 1, 2, 3, 4, 5 in this order, each one goes to the right. The “tree” is a list, and all speed is gone.

> Real libraries use trees that **balance themselves**. Java’s `TreeMap` is a red-black tree. Databases use B-trees, with hundreds of keys in each node. JavaScript has no sorted map built in.

## Inorder is sorted

Left, me, right gives all values in order. So “the third smallest” is an inorder walk that stops after three.

```code Build, then walk in order
java:
TreeNode insert(TreeNode n, int x) {
  if (n == null) return new TreeNode(x);
  if (x < n.val) n.left = insert(n.left, x);
  else n.right = insert(n.right, x);
  return n;
}
void walk(TreeNode n) {
  if (n == null) return;
  walk(n.left);
  System.out.println(n.val);
  walk(n.right);
}
void main() {
  TreeNode root = null;
  for (int x : new int[]{5, 2, 8, 1, 4}) root = insert(root, x);
  walk(root);
}
js:
function insert(n, x) {
  if (!n) return new TreeNode(x);
  if (x < n.val) n.left = insert(n.left, x);
  else n.right = insert(n.right, x);
  return n;
}
function walk(n) {
  if (!n) return;
  walk(n.left);
  console.log(n.val);
  walk(n.right);
}
let root = null;
for (const x of [5, 2, 8, 1, 4]) root = insert(root, x);
walk(root);
```

## Sorted map in Java

`TreeMap` and `TreeSet` answer questions that a hash map can’t: the nearest key below (`floorKey`), above (`ceilingKey`), the first, the last, a range.

## Delete: three cases

1. The node is a leaf: take it away.
2. It has one child: the child moves up.
3. It has two children: put the **next bigger value** in its place (the smallest one in the right part), and delete that one below.

```problem validbst | Is it a search tree? | medium
Check whether the tree follows the rule: everything on the left is smaller, everything on the right is bigger. Equal values are not allowed.
fn: boolean isSearchTree(TreeNode root)
test: [2, 1, 3] => true
test: [5, 1, 4, null, null, 3, 6] => false
test: [5, 4, 6, null, null, 3, 7] => false
test: [1, 1] => false
test: [] => true
test: [8, 3, 10, 1, 6, null, 14] => true
hint: Comparing only with the direct children is wrong. Look at the third example.
hint: Give each node a range it must lie in. Going left lowers the upper border, going right raises the lower one.
hint: Another way: walk inorder and check that the values rise.
after: O(n) time. In Java use long or null for the borders, else Integer.MIN_VALUE makes trouble.
java:
boolean isSearchTree(TreeNode root) { return ok(root, Long.MIN_VALUE, Long.MAX_VALUE); }
boolean ok(TreeNode n, long low, long high) {
  if (n == null) return true;
  if (n.val <= low || n.val >= high) return false;
  return ok(n.left, low, n.val) && ok(n.right, n.val, high);
}
js:
function isSearchTree(root, low = -Infinity, high = Infinity) {
  if (!root) return true;
  if (root.val <= low || root.val >= high) return false;
  return isSearchTree(root.left, low, root.val) && isSearchTree(root.right, root.val, high);
}
```

```problem kth | The k-th smallest | medium
Return the k-th smallest value of a search tree. k starts at 1.
fn: int kthSmallest(TreeNode root, int k)
test: [3, 1, 4, null, 2], 1 => 1
test: [5, 3, 6, 2, 4, null, null, 1], 3 => 3
test: [1], 1 => 1
test: [5, 3, 6, 2, 4, null, null, 1], 6 => 6
hint: Which walk visits the values in rising order?
hint: With your own stack you can stop as soon as you have counted k.
after: O(height + k). If asked often, store the size of each subtree in the node: then O(height).
java:
int kthSmallest(TreeNode root, int k) {
  Deque<TreeNode> stack = new ArrayDeque<>();
  TreeNode n = root;
  while (true) {
    while (n != null) { stack.push(n); n = n.left; }
    n = stack.pop();
    if (--k == 0) return n.val;
    n = n.right;
  }
}
js:
function kthSmallest(root, k) {
  const stack = [];
  let n = root;
  while (true) {
    while (n) { stack.push(n); n = n.left; }
    n = stack.pop();
    if (--k === 0) return n.val;
    n = n.right;
  }
}
```

```problem lca | The nearest common boss | medium
Find the lowest node that has both values a and b below it (or is one of them). Here the tree is **any** binary tree, not a search tree. Both values are in it. Return the value of the node.
fn: int common(TreeNode root, int a, int b)
test: [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1 => 3
test: [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4 => 5
test: [1, 2], 1, 2 => 1
test: [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 7, 6 => 5
hint: Ask both sides: is a or b in you?
hint: If both sides say yes, you are the answer. If only one does, pass its answer up.
after: O(n). In a search tree it is easier: go down until a and b no longer lie on the same side. O(height).
java:
int common(TreeNode root, int a, int b) { return find(root, a, b).val; }
TreeNode find(TreeNode n, int a, int b) {
  if (n == null || n.val == a || n.val == b) return n;
  TreeNode l = find(n.left, a, b), r = find(n.right, a, b);
  if (l != null && r != null) return n;
  return l != null ? l : r;
}
js:
function common(root, a, b) {
  const find = n => {
    if (!n || n.val === a || n.val === b) return n;
    const l = find(n.left), r = find(n.right);
    return l && r ? n : l || r;
  };
  return find(root).val;
}
```

```problem build | Sorted array to tree | easy
Build a balanced search tree from a sorted array. If there are two middle elements, take the left one as root.
fn: TreeNode build(int[] nums)
test: [1, 2, 3] => [2, 1, 3]
test: [1, 2, 3, 4, 5, 6, 7] => [4, 2, 6, 1, 3, 5, 7]
test: [1, 3] => [1, null, 3]
test: [] => []
hint: The middle is the root. Then half of the numbers are on each side.
hint: Left half and right half are the same problem again. Pass on places, don’t copy arrays.
after: O(n) time. Copying the halves would make it O(n log n).
java:
TreeNode build(int[] nums) { return part(nums, 0, nums.length - 1); }
TreeNode part(int[] nums, int lo, int hi) {
  if (lo > hi) return null;
  int mid = (lo + hi) / 2;
  return new TreeNode(nums[mid], part(nums, lo, mid - 1), part(nums, mid + 1, hi));
}
js:
function build(nums, lo = 0, hi = nums.length - 1) {
  if (lo > hi) return null;
  const mid = Math.floor((lo + hi) / 2);
  return new TreeNode(nums[mid], build(nums, lo, mid - 1), build(nums, mid + 1, hi));
}
```

```quiz You insert 1, 2, 3, 4, 5, 6 one after the other into a simple search tree. How deep does it get?
- 3 | Only if it balances itself.
* 6 | Right. Each number goes to the right of the last one. It is really a list.
- 2 | Two levels hold at most three values.
```

?* What is a binary search tree?
A binary tree where everything on the left of a node is smaller and everything on the right is bigger. Search, insert and delete go down one path, so they cost O(height). Balanced that is O(log n), in the worst case O(n).
?* Hash map or search tree?
The hash map is faster for single keys: O(1) on average. The tree keeps order: smallest, biggest, next one, ranges, all in O(log n). And it has no expensive resizing.
?* How do you check whether a tree is a search tree?
I give each node a lower and an upper border. Comparing only with the children isn’t enough, because a deep node can break the rule of the root. Or I walk inorder and check that the values rise.
? What is a red-black tree?
A search tree that keeps itself roughly balanced with colours and rotations. No path is more than twice as long as another. TreeMap and TreeSet in Java use it.
? Why do databases use B-trees?
Reading from disk is slow, so they want few levels. A B-tree node holds hundreds of keys. Three or four levels are enough for millions of rows.
?+ How do you delete a node with two children?
I take the smallest value of the right part, the next bigger one. I write it into the node and delete it below, where it has at most one child.
