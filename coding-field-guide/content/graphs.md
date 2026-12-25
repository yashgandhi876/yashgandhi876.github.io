= You know Asha. Asha knows Ravi. Ravi knows somebody at the company where you want to work. Friends of friends of friends: that is a graph. The question “over how many people do I get there?” is a breadth-first search.

## Dots and lines

A graph has **nodes** (people, cities, web pages) and **edges** (friendships, roads, links). Edges can have a direction, and they can have a cost. A tree is a graph too, just without circles.

| How to store it | Is there an edge a–b? | All neighbours | Space |
|---|---|---|---|
| list of neighbours | O(neighbours) | fast | O(n + edges) |
| table n × n | O(1) | O(n) | O(n²) |

Nearly always the list of neighbours is right. Many problems also hide the graph: in a **grid** every box is a node, and its neighbours are up, down, left and right.

```code Edges to neighbour lists
java:
List<List<Integer>> neighbours(int n, int[][] edges) {
  List<List<Integer>> next = new ArrayList<>();
  for (int i = 0; i < n; i++) next.add(new ArrayList<>());
  for (int[] e : edges) { next.get(e[0]).add(e[1]); next.get(e[1]).add(e[0]); }
  return next;
}
void main() {
  List<List<Integer>> next = neighbours(4, new int[][]{{0, 1}, {0, 2}, {2, 3}});
  for (int i = 0; i < 4; i++) System.out.println(i + " knows " + next.get(i).size());
}
js:
function neighbours(n, edges) {
  const next = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) { next[a].push(b); next[b].push(a); }
  return next;
}
neighbours(4, [[0, 1], [0, 2], [2, 3]]).forEach((list, i) => console.log(i + ' knows ' + list.length));
```

! In JavaScript `Array(n).fill([])` puts the **same** list into all places. Use `Array.from({ length: n }, () => [])`.

## Wide or deep

@demo flood

- **BFS** (breadth first): like a stone in water, ring by ring. Uses a **queue**. The first time you reach something is the shortest way, if all steps cost the same.
- **DFS** (depth first): one way to the end, then back. Uses recursion or a **stack**. Good for “can I get there?”, areas, and circles.

> Mark a node as seen when you **put it into** the queue, not when you take it out. Otherwise it gets in many times.

Both cost O(nodes + edges). In a grid that is O(rows · columns).

## Circles

- **Without direction:** you reach a node you have already seen, and it isn’t the one you came from.
- **With direction:** you reach a node that is still on your current way. “Seen before” alone isn’t enough. That is why people use three colours: new, on my way, done.

```problem islands | Count the islands | medium
In the grid “1” is land and “0” is water. Land boxes that touch at a side belong to one island. How many islands are there?
fn: int islands(char[][] grid)
test: [["1", "1", "0"], ["0", "1", "0"], ["0", "0", "1"]] => 2
test: [["1"]] => 1
test: [["0"]] => 0
test: [["1", "0", "1"], ["0", "1", "0"], ["1", "0", "1"]] => 5
test: [["1", "1", "1"], ["1", "0", "1"], ["1", "1", "1"]] => 1
hint: Each time you find new land, count one more, and then sink the whole island.
hint: Sinking: write 0 and go to all four neighbours.
after: O(rows · columns). Each box is visited a few times at most.
java:
int islands(char[][] grid) {
  int count = 0;
  for (int r = 0; r < grid.length; r++)
    for (int c = 0; c < grid[0].length; c++)
      if (grid[r][c] == '1') { count++; sink(grid, r, c); }
  return count;
}
void sink(char[][] g, int r, int c) {
  if (r < 0 || c < 0 || r == g.length || c == g[0].length || g[r][c] != '1') return;
  g[r][c] = '0';
  sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}
js:
function islands(grid) {
  const sink = (r, c) => {
    if (grid[r]?.[c] !== '1') return;
    grid[r][c] = '0';
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  let count = 0;
  grid.forEach((row, r) => row.forEach((x, c) => { if (grid[r][c] === '1') { count++; sink(r, c); } }));
  return count;
}
```

```problem maze | Shortest way through a maze | medium
0 is free, 1 is a wall. How many steps does the shortest way from the top left to the bottom right take? You can go up, down, left and right. Return -1 if there is no way.
fn: int shortest(int[][] maze)
test: [[0, 0, 0], [1, 1, 0], [0, 0, 0]] => 4
test: [[0, 1], [1, 0]] => -1
test: [[0]] => 0
test: [[1]] => -1
test: [[0, 0, 0, 0], [0, 1, 1, 0], [0, 0, 1, 0], [1, 0, 0, 0]] => 6
hint: All steps cost the same. So it is a BFS.
hint: Go ring by ring: take out exactly the boxes that are in the queue now, then add one step.
after: O(rows · columns). DFS would find a way too, but not surely the shortest.
java:
int shortest(int[][] maze) {
  int rows = maze.length, cols = maze[0].length;
  if (maze[0][0] == 1) return -1;
  int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
  Queue<int[]> queue = new ArrayDeque<>();
  queue.add(new int[]{0, 0});
  maze[0][0] = 1;                                       // a visited box is like a wall
  for (int steps = 0; !queue.isEmpty(); steps++) {
    for (int k = queue.size(); k > 0; k--) {
      int[] at = queue.poll();
      if (at[0] == rows - 1 && at[1] == cols - 1) return steps;
      for (int[] d : dirs) {
        int r = at[0] + d[0], c = at[1] + d[1];
        if (r < 0 || c < 0 || r == rows || c == cols || maze[r][c] == 1) continue;
        maze[r][c] = 1;
        queue.add(new int[]{r, c});
      }
    }
  }
  return -1;
}
js:
function shortest(maze) {
  const rows = maze.length, cols = maze[0].length;
  if (maze[0][0] === 1) return -1;
  let ring = [[0, 0]];
  maze[0][0] = 1;                                       // a visited box is like a wall
  for (let steps = 0; ring.length; steps++) {
    const next = [];
    for (const [r, c] of ring) {
      if (r === rows - 1 && c === cols - 1) return steps;
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (maze[y]?.[x] !== 0) continue;
        maze[y][x] = 1;
        next.push([y, x]);
      }
    }
    ring = next;
  }
  return -1;
}
```

```problem oranges | Rotten oranges | medium
0 is empty, 1 a fresh orange, 2 a rotten one. Each minute a rotten orange spoils its neighbours up, down, left and right. After how many minutes is no fresh one left? Return -1 if that never happens.
fn: int minutes(int[][] box)
test: [[2, 1, 1], [1, 1, 0], [0, 1, 1]] => 4
test: [[2, 1, 1], [0, 1, 1], [1, 0, 1]] => -1
test: [[0, 2]] => 0
test: [[1]] => -1
test: [[2, 1, 1, 1, 2]] => 2
hint: It starts in several places at once. Put all rotten ones into the queue at the beginning.
hint: Count the fresh ones. If some are left at the end, return -1.
after: O(rows · columns). This is a BFS with several starts.
java:
int minutes(int[][] box) {
  int rows = box.length, cols = box[0].length, fresh = 0, time = 0;
  Queue<int[]> queue = new ArrayDeque<>();
  for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++) {
      if (box[r][c] == 2) queue.add(new int[]{r, c});
      if (box[r][c] == 1) fresh++;
    }
  int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
  while (fresh > 0 && !queue.isEmpty()) {
    time++;
    for (int k = queue.size(); k > 0; k--) {
      int[] at = queue.poll();
      for (int[] d : dirs) {
        int r = at[0] + d[0], c = at[1] + d[1];
        if (r < 0 || c < 0 || r == rows || c == cols || box[r][c] != 1) continue;
        box[r][c] = 2;
        fresh--;
        queue.add(new int[]{r, c});
      }
    }
  }
  return fresh == 0 ? time : -1;
}
js:
function minutes(box) {
  let ring = [], fresh = 0, time = 0;
  box.forEach((row, r) => row.forEach((x, c) => { if (x === 2) ring.push([r, c]); if (x === 1) fresh++; }));
  while (fresh && ring.length) {
    time++;
    const next = [];
    for (const [r, c] of ring)
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]])
        if (box[y]?.[x] === 1) { box[y][x] = 2; fresh--; next.push([y, x]); }
    ring = next;
  }
  return fresh ? -1 : time;
}
```

```problem ladder | From word to word | hard
Change one letter at a time to get from `from` to `to`. Every step must be a word from the list. How many words does the shortest way have, with start and end? Return 0 if there is no way.
fn: int ladder(String from, String to, List<String> words)
test: "hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"] => 5
test: "hit", "cog", ["hot", "dot", "dog", "lot", "log"] => 0
test: "a", "c", ["a", "b", "c"] => 2
test: "cat", "dog", ["cot", "cog", "dog"] => 4
hint: Where is the graph? Words are nodes. Two words are neighbours if they differ in one letter.
hint: Shortest way, every step costs the same: BFS.
hint: To find neighbours, replace each letter by a to z and look in a set. Take found words out of the set.
after: For n words with L letters: O(n · L · 26) new words. Comparing all pairs would be O(n² · L).
java:
int ladder(String from, String to, List<String> words) {
  Set<String> left = new HashSet<>(words);
  Queue<String> queue = new ArrayDeque<>(List.of(from));
  for (int count = 1; !queue.isEmpty(); count++) {
    for (int k = queue.size(); k > 0; k--) {
      String w = queue.poll();
      if (w.equals(to)) return count;
      for (int i = 0; i < w.length(); i++) {
        for (char c = 'a'; c <= 'z'; c++) {
          String next = w.substring(0, i) + c + w.substring(i + 1);
          if (left.remove(next)) queue.add(next);
        }
      }
    }
  }
  return 0;
}
js:
function ladder(from, to, words) {
  const left = new Set(words);
  let ring = [from];
  for (let count = 1; ring.length; count++) {
    const next = [];
    for (const w of ring) {
      if (w === to) return count;
      for (let i = 0; i < w.length; i++) {
        for (const c of 'abcdefghijklmnopqrstuvwxyz') {
          const n = w.slice(0, i) + c + w.slice(i + 1);
          if (left.delete(n)) next.push(n);
        }
      }
    }
    ring = next;
  }
  return 0;
}
```

```quiz You want the shortest way in a graph where each step costs the same. What do you take?
* BFS | Right. It goes ring by ring, so the first hit is the shortest.
- DFS | It finds a way, but maybe a very long one.
- Dijkstra | It works, but does more than needed. All steps cost the same.
```

?* What is the difference between BFS and DFS?
BFS visits all neighbours first, ring by ring, with a queue. It finds the shortest way if all steps cost the same. DFS follows one way to the end, with recursion or a stack. It needs less code and is good for reachability, circles and orders. Both take O(nodes + edges).
?* How can you store a graph?
As a list of neighbours for each node: O(n + e) space, good for most graphs. Or as an n × n table: O(1) to check an edge, but O(n²) space, good for small, dense graphs.
?* How do you find a circle in a graph with directions?
DFS with three states: new, on the current way, done. If I reach a node that is on the current way, there is a circle. Or topological sort: if not all nodes can be ordered, there is one.
? How do you see that a problem is a graph?
There are things and connections: neighbours in a grid, courses that need others, words that differ in one letter. Then “shortest”, “reachable”, “how many groups” are graph questions.
? What happens if you mark nodes too late in a BFS?
If I mark when taking out instead of putting in, the same node can get into the queue many times. The result is still right, but time and memory can explode.
?+ How would you find the shortest way between two people in a big social network?
A BFS from both sides at the same time. They meet in the middle. If everyone has 100 friends and the way is 6 long, that is about 2 · 100³ people instead of 100⁶.
