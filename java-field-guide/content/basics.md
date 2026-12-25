= A program is a list of small orders, like a recipe: put this in a box, if it is too sweet do that, repeat until the pot is full. This chapter has the few words you need for every program.

If you know another language, read only the tables and do the tasks.

## Boxes with a type

In Java every variable has a **type**, and it never changes. That is the big difference to JavaScript or Python.

```java Four boxes
int cups = 3;
double price = 12.5;
boolean open = true;
String name = "Rhea";
final int MAX = 10;              // final: this box can be filled only once
cups = cups + 1;
System.out.println(name + " pays " + cups * price + ", open: " + open + ", at most " + MAX);
===
Rhea pays 50.0, open: true, at most 10
```

```bad The compiler protects you
int cups = 3;
cups = "three";      // error: a text doesn’t fit into an int
```

You find such a mistake while writing, not at night on the server. With `var cups = 3;` the compiler finds out the type by itself. It is still an `int` forever.

## Choose

```java if, and a short form
int marks = 72;
if (marks >= 90) {
    System.out.println("great");
} else if (marks >= 50) {
    System.out.println("passed");
} else {
    System.out.println("try again");
}
String word = marks >= 50 ? "yes" : "no";     // condition ? if true : if false
System.out.println(word);
===
passed
yes
```

| Sign | Means |
|---|---|
| `==`, `!=` | the same, not the same. For texts use `equals` |
| `<`, `<=`, `>`, `>=` | smaller, bigger |
| `&&` | and. Stops at the first false |
| `\|\|` | or. Stops at the first true |
| `!` | not |

That `&&` stops early is useful: in `s != null && s.length() > 3` the second part never runs for null.

## Repeat

Watch what a loop does, line by line.

@demo loop

| Loop | Use it when |
|---|---|
| `for (int i = 0; i < n; i++)` | you count or need the place |
| `for (String s : names)` | you want every item |
| `while (condition)` | you don’t know how often |
| `do { … } while (condition);` | it must run at least once |

`break` leaves the loop. `continue` goes on with the next round.

```java Four loops
for (int i = 1; i <= 3; i++) System.out.print(i + " ");
for (String s : new String[]{"tea", "bun"}) System.out.print(s + " ");
int n = 40;
while (n > 5) n = n / 2;
System.out.print(n + " ");
for (int i = 0; i < 100; i++) {
    if (i % 2 == 0) continue;      // skip even numbers
    if (i > 5) break;              // enough
    System.out.print(i + " ");
}
===
1 2 3 tea bun 5 1 3 5 
```

! The most common loop bug is one round too many or too few. With `i <= array.length` the last round reads behind the end and throws `ArrayIndexOutOfBoundsException`.

## Methods: give the recipe a name

A method has a **return type**, a name and **parameters**. `void` means that it gives nothing back.

```java Small pieces with good names
int area(int width, int height) {
    return width * height;
}

boolean isEven(int n) {
    return n % 2 == 0;
}

void greet(String name) {
    System.out.println("Hi " + name);
}

void main() {
    greet("Amit");
    System.out.println(area(3, 4));
    System.out.println(isEven(area(3, 5)));
}
===
Hi Amit
12
false
```

Two methods may have the same name if their parameters differ. That is **overloading**: `print(int)` and `print(String)`.

## Calling yourself

A method may call itself with a smaller problem. That is **recursion**. It needs an end, or the pile of calls gets too high.

```java Factorial: 5 × 4 × 3 × 2 × 1
long factorial(int n) {
    if (n <= 1) return 1;                // the end
    return n * factorial(n - 1);         // a smaller problem
}

void main() {
    System.out.println(factorial(5) + " " + factorial(20));
}
===
120 2432902008176640000
```

With `int` instead of `long`, 13! would already be wrong, without any error.

## Practice

```problem fizz | FizzBuzz | easy
Return a list from 1 to n. Multiples of 3 become `Fizz`, multiples of 5 `Buzz`, and multiples of both `FizzBuzz`.
fn: List<String> fizz(int n)
test: 5 => ["1", "2", "Fizz", "4", "Buzz"]
test: 15 => ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]
test: 0 => []
hint: Look at “both” first. If you look at 3 first, 15 becomes only Fizz.
hint: String.valueOf(i) turns a number into text.
after: The order of the questions matters. The most special case comes first.
java:
List<String> fizz(int n) {
  List<String> r = new ArrayList<>();
  for (int i = 1; i <= n; i++) {
    if (i % 15 == 0) r.add("FizzBuzz");
    else if (i % 3 == 0) r.add("Fizz");
    else if (i % 5 == 0) r.add("Buzz");
    else r.add(String.valueOf(i));
  }
  return r;
}
```

```problem digits | Add the digits | easy
`472` gives 4 + 7 + 2 = 13. Use only numbers, no text. The number is never negative.
fn: int digits(int n)
test: 472 => 13
test: 0 => 0
test: 9 => 9
test: 1000000 => 1
hint: n % 10 is the last digit.
hint: n / 10 cuts it off. Repeat while n > 0.
after: % 10 and / 10 together take a number apart, from right to left.
java:
int digits(int n) {
  int sum = 0;
  while (n > 0) {
    sum += n % 10;
    n /= 10;
  }
  return sum;
}
```

```problem prime | Is it a prime number? | easy
A prime number is bigger than 1 and can only be divided by 1 and itself.
fn: boolean isPrime(int n)
test: 7 => true
test: 1 => false
test: 9 => false
test: 2 => true
test: 999983 => true
hint: Try all numbers from 2 on. If n % i is 0, it is not prime.
hint: You can stop when i * i > n.
after: Stopping at the root makes it fast: for a million, 1,000 rounds instead of a million.
java:
boolean isPrime(int n) {
  if (n < 2) return false;
  for (int i = 2; i * i <= n; i++) {
    if (n % i == 0) return false;
  }
  return true;
}
```

```problem triangle | Draw a triangle | medium
Return the lines of a pyramid with n rows of stars. There are spaces on the left, but none on the right.
fn: List<String> triangle(int n)
test: 3 => ["  *", " ***", "*****"]
test: 1 => ["*"]
test: 0 => []
hint: Row i, counted from 1, has 2 * i - 1 stars and n - i spaces.
hint: " ".repeat(n - i) + "*".repeat(2 * i - 1)
after: For every pattern question: write down for row 1, 2 and 3 how many of each sign, and find the rule.
java:
List<String> triangle(int n) {
  List<String> rows = new ArrayList<>();
  for (int i = 1; i <= n; i++) rows.add(" ".repeat(n - i) + "*".repeat(2 * i - 1));
  return rows;
}
```

?* What is the difference between while and do-while?
`while` checks before the first round, so it may run zero times. `do-while` checks after it, so it runs at least once.

?* What is the difference between break, continue and return?
`break` leaves the loop. `continue` skips to the next round. `return` leaves the whole method.

? Is Java statically typed? What does that mean?
Yes. The type of every variable is known while compiling and never changes. Many mistakes are found before the program runs.

? What is recursion, and what can go wrong?
A method that calls itself with a smaller problem. Without an end, or with too many levels, the stack is full and you get a `StackOverflowError`.

? What is a ternary operator?
`condition ? a : b`. It gives back a or b. It is good for a short choice of a value. For more than that, `if` is easier to read.

? What does short-circuit mean?
`&&` and `||` stop as soon as the result is clear. So `s != null && s.isEmpty()` is safe.

?+ What is the difference between a parameter and an argument?
The parameter is the variable in the method header. The argument is the value you pass when you call it.

?+ How do you leave two nested loops at once?
Put the loops in their own method and use `return`. Java also has labels, `break outer;`, but a method is easier to read.
