= An array is a row of numbered boxes, like the seats in a cinema row. All boxes hold the same type. The number of boxes is fixed when you build the row.

```java Build, read, change
int[] marks = new int[3];                // three boxes, all 0
marks[0] = 80;
marks[2] = 95;
String[] days = {"Mon", "Tue"};          // filled at once
System.out.println(marks[0] + " " + marks[1] + " " + marks.length + " " + days[1]);
try {
    marks[3] = 1;                        // the places are 0, 1 and 2
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println(e.getMessage());
}
===
80 0 3 Tue
Index 3 out of bounds for length 3
```

New boxes are never random: numbers are 0, `boolean` is false, and objects are null.

`length` is a field, without brackets. A `String` has `length()`, and a list has `size()`. Interviewers like to see that you know.

## Two names, one array

An array is an object. The variable holds only the way to it.

@demo alias

```java Assign or copy
int[] a = {1, 2, 3};
int[] b = a;                             // the same array
int[] c = a.clone();                     // a new array with the same values
b[0] = 99;
System.out.println(a[0] + " " + c[0]);
int[] longer = Arrays.copyOf(a, 5);      // a copy with two more boxes
System.out.println(Arrays.toString(longer));
System.out.println(a == c);
System.out.println(Arrays.equals(new int[]{1, 2}, new int[]{1, 2}));
===
99 1
[99, 2, 3, 0, 0]
false
true
```

! `a.equals(b)` on arrays works like `==`. Use `Arrays.equals`. And `System.out.println(a)` prints something like `[I@1b6d3586`. Use `Arrays.toString`.

## The helpers in Arrays

| Method | What it does |
|---|---|
| `Arrays.toString(a)` | text you can read |
| `Arrays.sort(a)` | sorts the array itself |
| `Arrays.fill(a, 7)` | puts 7 in every box |
| `Arrays.copyOfRange(a, 1, 4)` | a copy of the places 1, 2 and 3 |
| `Arrays.binarySearch(a, x)` | finds x quickly, only in a sorted array |
| `Arrays.stream(a).sum()` | an array as a stream |

## Rows of rows

Java has no real tables. A `int[][]` is an array whose boxes hold other arrays. So the rows may have different lengths.

```java A grid
int[][] seats = new int[2][3];           // 2 rows, 3 columns
seats[1][2] = 7;
System.out.println(Arrays.deepToString(seats));
int[][] uneven = {{1}, {2, 3}, {4, 5, 6}};
int sum = 0;
for (int[] row : uneven)
    for (int x : row) sum += x;
System.out.println(sum + " " + uneven[2].length);
===
[[0, 0, 0], [0, 0, 7]]
21 3
```

## As many as you like

A parameter with three dots takes any number of values. Inside the method it is an array. That is called **varargs**.

```java Varargs
int sum(int... numbers) {
    int s = 0;
    for (int n : numbers) s += n;
    return s;
}

void main() {
    System.out.println(sum() + " " + sum(1) + " " + sum(1, 2, 3));
}
===
0 1 6
```

## Array or list?

| | Array | ArrayList |
|---|---|---|
| Size | fixed | grows |
| Holds | primitives and objects | only objects |
| Add in the middle | you move everything yourself | `add(i, x)` |
| Use it when | the size is known, or speed counts | nearly always |

> An array can’t grow. `ArrayList` hides that: it builds a bigger array and copies everything.

## Practice

```problem maxmin | Biggest and smallest | easy
Return the smallest and the biggest number, in this order. The array has at least one number.
fn: int[] range(int[] a)
test: [3, 9, 1] => [1, 9]
test: [5] => [5, 5]
test: [-4, -9] => [-9, -4]
hint: Start with a[0], not with 0. Otherwise an array of negative numbers goes wrong.
hint: One walk is enough for both.
after: Starting with 0 is the classic mistake. The third test catches it.
java:
int[] range(int[] a) {
  int min = a[0], max = a[0];
  for (int x : a) {
    min = Math.min(min, x);
    max = Math.max(max, x);
  }
  return new int[]{min, max};
}
```

```problem secondbig | The second biggest number | medium
Return the second biggest different number in one walk, without sorting. If there is none, return -1. All numbers are positive.
fn: int second(int[] a)
test: [5, 9, 9, 3] => 5
test: [1, 2] => 1
test: [7, 7] => -1
test: [4] => -1
test: [3, 8, 5] => 5
hint: Keep two variables: first and second.
hint: A new biggest one? The old first becomes second.
hint: Bigger than second and smaller than first? Then only second changes.
after: O(n). Say in the interview why you skip equal numbers.
java:
int second(int[] a) {
  int first = -1, second = -1;
  for (int x : a) {
    if (x > first) {
      second = first;
      first = x;
    } else if (x > second && x < first) {
      second = x;
    }
  }
  return second;
}
```

```problem zeros | Zeros to the end | medium
Move all zeros to the end. The others keep their order. Change the array itself.
fn: void move(int[] a)
test: [0, 1, 0, 3] => [1, 3, 0, 0]
test: [1, 2] => [1, 2]
test: [0, 0] => [0, 0]
test: [] => []
hint: Keep the place where the next number that isn’t 0 belongs.
hint: At the end, fill the rest with 0.
after: The caller sees the change, because both have the way to the same array.
java:
void move(int[] a) {
  int to = 0;
  for (int x : a) if (x != 0) a[to++] = x;
  while (to < a.length) a[to++] = 0;
}
```

```problem turn | Swap rows and columns | medium
Return a new grid in which the rows of the old one are the columns. All rows have the same length, and there is at least one box.
fn: int[][] flip(int[][] g)
test: [[1, 2, 3], [4, 5, 6]] => [[1, 4], [2, 5], [3, 6]]
test: [[7]] => [[7]]
test: [[1], [2]] => [[1, 2]]
hint: The new grid has g[0].length rows and g.length columns.
hint: r[j][i] = g[i][j]
after: This is called transposing a matrix.
java:
int[][] flip(int[][] g) {
  int[][] r = new int[g[0].length][g.length];
  for (int i = 0; i < g.length; i++)
    for (int j = 0; j < g[0].length; j++) r[j][i] = g[i][j];
  return r;
}
```

?* What is the difference between an array and an ArrayList?
An array has a fixed size and can hold primitives. An `ArrayList` grows by itself, holds only objects and has many helpful methods. Inside it uses an array.

?* How do you compare two arrays?
With `Arrays.equals(a, b)`, or `Arrays.deepEquals` for arrays in arrays. `==` and `a.equals(b)` only ask whether it is the same object.

? What are the default values in a new array?
0 for numbers, false for `boolean`, the character with code 0 for `char`, and null for objects.

? length, length() and size()?
`array.length` is a field. `text.length()` is a method of `String`. `list.size()` is a method of the collections.

? How do you copy an array?
`a.clone()`, `Arrays.copyOf(a, a.length)` or `System.arraycopy` into an existing array. All of them make a shallow copy: objects inside are shared.

? What is a jagged array?
An array of arrays whose rows have different lengths. It works because every row is its own object.

?+ Why does Arrays.asList(intArray) not give a list of numbers?
A generic type can’t be a primitive, so the whole `int[]` becomes the only item. Use `Arrays.stream(a).boxed().toList()`.

?+ Which sort does Arrays.sort use?
For primitives a quick sort with two pivots, which isn’t stable. For objects TimSort, a merge sort that is stable, so equal items keep their order.
