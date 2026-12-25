= A company: the boss has two managers, each manager has people below. If you want to know how many people work there, you don’t count everyone yourself. You ask both managers: “How many are in your part?” They ask the same below. Then you add up: left + right + 1. That is all there is to thinking about trees.

## Words you need

- **Root**: the top node. **Leaf**: a node without children.
- **Depth**: how many steps down from the root. **Height**: how deep the deepest leaf is.
- **Binary tree**: each node has at most two children, left and right.
- **Balanced**: left and right are about equally deep. Then the height is about log₂(n).

In the examples a tree is written level by level: `[3, 9, 20, null, null, 15, 7]`. `null` means: nobody here.

## Think with recursion

Three questions solve most tree problems:

1. What do I say for **no node** (`null`)?
2. What do I ask my **left and right** child?
3. How do I make **my** answer from both?

@demo height

```code How deep is the tree?
java:
int depth(TreeNode n) {
  if (n == null) return 0;                              // 1. nobody here
  return 1 + Math.max(depth(n.left), depth(n.right));   // 2. ask both, 3. take the deeper one
}
void main() {
  TreeNode root = new TreeNode(3, new TreeNode(9), new TreeNode(20, new TreeNode(15), new TreeNode(7)));
  System.out.println(depth(root));
}
js:
function depth(n) {
  if (!n) return 0;                                     // 1. nobody here
  return 1 + Math.max(depth(n.left), depth(n.right));   // 2. ask both, 3. take the deeper one
}
const root = new TreeNode(3, new TreeNode(9), new TreeNode(20, new TreeNode(15), new TreeNode(7)));
console.log(depth(root));
```

> Trust the call. Don’t follow it down in your head. Believe that `depth(n.left)` is right, and only write your own small step.

## Four ways to walk

@demo walks

| Name | Order | Good for |
|---|---|---|
| Preorder | me, left, right | copy a tree, write it down |
| Inorder | left, me, right | sorted output of a [search tree](bst.html) |
| Postorder | left, right, me | delete, sizes, heights |
| Level order | row by row | shortest way, view from the side |

The first three go into the depth (**DFS**) and use the call stack. The last one goes wide (**BFS**) and uses a queue.

```code Level by level with a queue
java:
void main() {
  TreeNode root = new TreeNode(3, new TreeNode(9), new TreeNode(20, new TreeNode(15), new TreeNode(7)));
  Queue<TreeNode> queue = new ArrayDeque<>(List.of(root));
  while (!queue.isEmpty()) {
    StringBuilder row = new StringBuilder();
    for (int k = queue.size(); k > 0; k--) {          // exactly this row
      TreeNode n = queue.poll();
      row.append(n.val).append(" ");
      if (n.left != null) queue.add(n.left);
      if (n.right != null) queue.add(n.right);
    }
    System.out.println(row.toString().trim());
  }
}
js:
const root = new TreeNode(3, new TreeNode(9), new TreeNode(20, new TreeNode(15), new TreeNode(7)));
let row = [root];
while (row.length) {
  console.log(row.map(n => n.val).join(' '));
  row = row.flatMap(n => [n.left, n.right]).filter(Boolean);   // the next row
}
```

```problem invert | Mirror a tree | easy
Swap left and right everywhere and return the root.
fn: TreeNode mirror(TreeNode root)
test: [4, 2, 7, 1, 3, 6, 9] => [4, 7, 2, 9, 6, 3, 1]
test: [2, 1, 3] => [2, 3, 1]
test: [] => []
test: [1, 2] => [1, null, 2]
hint: What do you do for no node?
hint: Mirror both children, then swap them.
after: O(n) time: each node once. O(height) space for the calls.
java:
TreeNode mirror(TreeNode root) {
  if (root == null) return null;
  TreeNode left = mirror(root.left);
  root.left = mirror(root.right);
  root.right = left;
  return root;
}
js:
function mirror(root) {
  if (!root) return null;
  [root.left, root.right] = [mirror(root.right), mirror(root.left)];
  return root;
}
```

```problem levels | Row by row | medium
Return the values row by row, from top to bottom, each row from left to right.
fn: List<List<Integer>> rows(TreeNode root)
test: [3, 9, 20, null, null, 15, 7] => [[3], [9, 20], [15, 7]]
test: [1] => [[1]]
test: [] => []
test: [1, 2, 3, 4, null, null, 5] => [[1], [2, 3], [4, 5]]
hint: Use a queue. At the start of a round, exactly one row is in it.
hint: Note the size first, then take out exactly that many.
after: O(n) time and space.
java:
List<List<Integer>> rows(TreeNode root) {
  List<List<Integer>> out = new ArrayList<>();
  Queue<TreeNode> queue = new ArrayDeque<>();
  if (root != null) queue.add(root);
  while (!queue.isEmpty()) {
    List<Integer> row = new ArrayList<>();
    for (int k = queue.size(); k > 0; k--) {
      TreeNode n = queue.poll();
      row.add(n.val);
      if (n.left != null) queue.add(n.left);
      if (n.right != null) queue.add(n.right);
    }
    out.add(row);
  }
  return out;
}
js:
function rows(root) {
  const out = [];
  let row = root ? [root] : [];
  while (row.length) {
    out.push(row.map(n => n.val));
    row = row.flatMap(n => [n.left, n.right]).filter(Boolean);
  }
  return out;
}
```

```problem balanced | Is it balanced? | easy
A tree is balanced if, at every node, left and right differ in height by at most 1. Check it in O(n).
fn: boolean balanced(TreeNode root)
test: [3, 9, 20, null, null, 15, 7] => true
test: [1, 2, 2, 3, 3, null, null, 4, 4] => false
test: [] => true
test: [1, null, 2, null, 3] => false
test: [1, 2, 3, 4] => true
hint: The simple way asks for the height at each node again and again. That can cost O(n²).
hint: Let the height function return -1 as soon as something is out of balance.
after: O(n): one walk from the bottom up.
java:
boolean balanced(TreeNode root) { return height(root) >= 0; }
int height(TreeNode n) {                       // -1 means: not balanced
  if (n == null) return 0;
  int l = height(n.left), r = height(n.right);
  if (l < 0 || r < 0 || Math.abs(l - r) > 1) return -1;
  return 1 + Math.max(l, r);
}
js:
function balanced(root) {
  const height = n => {                        // -1 means: not balanced
    if (!n) return 0;
    const l = height(n.left), r = height(n.right);
    if (l < 0 || r < 0 || Math.abs(l - r) > 1) return -1;
    return 1 + Math.max(l, r);
  };
  return height(root) >= 0;
}
```

```problem diameter | The longest way | easy
How many steps has the longest way between any two nodes? It doesn’t have to go through the root.
fn: int longestWay(TreeNode root)
test: [1, 2, 3, 4, 5] => 3
test: [1, 2] => 1
test: [1] => 0
test: [] => 0
test: [1, 2, null, 3, 4, 5, null, null, 6] => 4
hint: The longest way has a highest node. From there it goes down on the left and on the right.
hint: While you calculate heights, look at left height + right height at each node, and keep the biggest.
after: O(n). The function returns the height, but on the side it collects the best value. This trick comes back often.
java:
int best;
int longestWay(TreeNode root) {
  best = 0;
  height(root);
  return best;
}
int height(TreeNode n) {
  if (n == null) return 0;
  int l = height(n.left), r = height(n.right);
  best = Math.max(best, l + r);
  return 1 + Math.max(l, r);
}
js:
function longestWay(root) {
  let best = 0;
  const height = n => {
    if (!n) return 0;
    const l = height(n.left), r = height(n.right);
    best = Math.max(best, l + r);
    return 1 + Math.max(l, r);
  };
  height(root);
  return best;
}
```

```problem maxpath | The best path sum | hard
A path goes from node to node, up and down, and uses each node at most once. Numbers can be negative. Find the biggest sum of a path with at least one node.
fn: int bestPath(TreeNode root)
test: [1, 2, 3] => 6
test: [-10, 9, 20, null, null, 15, 7] => 42
test: [-3] => -3
test: [2, -1] => 2
test: [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1] => 48
hint: It is like the longest way, with sums instead of steps.
hint: To the parent you can only give one side: me + the better child. For the best value you may use both.
hint: A negative side is worse than none: max(0, side).
after: O(n) time.
java:
int best;
int bestPath(TreeNode root) {
  best = Integer.MIN_VALUE;
  down(root);
  return best;
}
int down(TreeNode n) {
  if (n == null) return 0;
  int l = Math.max(0, down(n.left)), r = Math.max(0, down(n.right));
  best = Math.max(best, n.val + l + r);
  return n.val + Math.max(l, r);
}
js:
function bestPath(root) {
  let best = -Infinity;
  const down = n => {
    if (!n) return 0;
    const l = Math.max(0, down(n.left)), r = Math.max(0, down(n.right));
    best = Math.max(best, n.val + l + r);
    return n.val + Math.max(l, r);
  };
  down(root);
  return best;
}
```

```quiz You want to know the size of every folder on a disk, including subfolders. Which order do you need?
- Preorder: me first | You don’t know the size of the subfolders yet.
* Postorder: children first, then me | Right. A folder can only add up when its subfolders are done.
- Level order | From top to bottom you are always too early.
```

?* What are preorder, inorder and postorder?
Three orders of a depth-first walk. The name says when the node itself comes: before, between, or after its children. Inorder gives sorted values in a search tree. Postorder fits if a node needs the results of its children.
?* What is the difference between BFS and DFS on a tree?
DFS goes down one branch to the end, with recursion or a stack. BFS goes row by row with a queue. DFS needs memory for the height, BFS for the widest row. For the shortest way to a node I take BFS.
?* How do you approach a tree problem?
I think of one node: what do I return for null, what do I need from left and right, and how do I combine it? And I ask if the answer goes up to the parent or if I collect it on the side.
? What does a walk over a tree cost?
O(n) time, because each node is visited once. O(h) space for the call stack: log n if it is balanced, n if it is a chain.
?+ Can you walk a tree without recursion?
Yes, with my own stack. For preorder: pop a node, push right, then left. That helps with very deep trees, where recursion would overflow the stack.
?+ How do you save a tree as text and read it back?
Preorder with a mark for null, for example “1,2,#,#,3,#,#”. For reading I go through the parts in the same order and build recursively. Inorder alone isn’t enough, because different trees can give the same text.
