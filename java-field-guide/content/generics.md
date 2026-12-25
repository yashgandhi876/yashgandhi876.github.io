= A `List<String>` is a box with a label: “only strings”. The compiler reads the label and stops you from putting a number in. Without it, you would find the mistake later, in front of your users.

```java One method, any type
<T extends Comparable<T>> T biggest(List<T> items) {     // T must know how to compare itself
    T best = items.get(0);
    for (T item : items) if (item.compareTo(best) > 0) best = item;
    return best;
}

record Pair<A, B>(A first, B second) {}

void main() {
    System.out.println(biggest(List.of(3, 9, 4)));
    System.out.println(biggest(List.of("tea", "water", "coffee")));
    System.out.println(new Pair<>("Rhea", 91).second() + 1);        // no cast needed
}
===
9
water
92
```

## The labels are removed

After checking, the compiler takes the labels off. This is **type erasure**. While the program runs, a `List<String>` and a `List<Integer>` are both just a `List`.

```java Erasure, visible
List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());
===
true
```

That explains the odd rules: you cannot write `new T()`, `new T[10]` or `x instanceof List<String>` for an unknown list, and you cannot overload two methods that differ only in `List<String>` and `List<Integer>`.

## Why List<Integer> is not a List<Number>

It feels wrong, because an `Integer` is a `Number`. But if Java allowed it, you could add a `Double` to a list of integers:

```bad This does not compile
List<Integer> ints = new ArrayList<>();
List<Number> numbers = ints;      // error: incompatible types
numbers.add(3.14);                // or this would put 3.14 among the integers
```

## Wildcards: extends to read, super to write

When a method should accept lists of related types, use a **wildcard**.

| You write | It accepts | You can read | You can add |
|---|---|---|---|
| `List<Number>` | only `List<Number>` | `Number` | any `Number` |
| `List<? extends Number>` | `List<Integer>`, `List<Double>`… | `Number` | nothing (except null) |
| `List<? super Integer>` | `List<Integer>`, `List<Number>`, `List<Object>` | only `Object` | `Integer` |

Remember **PECS**: Producer Extends, Consumer Super. If the list gives you values, use `extends`. If it takes your values, use `super`.

```java Both in one method
double sum(List<? extends Number> from) {            // it produces numbers
    double total = 0;
    for (Number n : from) total += n.doubleValue();
    return total;
}

void addThree(List<? super Integer> to) {            // it consumes integers
    for (int i = 1; i <= 3; i++) to.add(i);
}

void main() {
    List<Number> box = new ArrayList<>(List.of(0.5));
    addThree(box);
    System.out.println(box + " " + sum(box));
    System.out.println(sum(List.of(1, 2)));                     // a List<Integer> works too
}
===
[0.5, 1, 2, 3] 6.5
3.0
```

## Practice

```problem gstack | A pile for any type | medium
Write a class `Pile<T>` with an `ArrayList` inside. `pop` returns the last item and removes it, or returns null if the pile is empty.
cls: Pile
op: Pile()
op: void push(String item)
op: String pop()
op: int size()
test: Pile(); push("a"); push("b"); pop(); size(); pop(); pop() => ["b", 1, "a", null]
test: Pile(); size() => [0]
test: Pile(); push("x"); pop(); push("y"); pop() => ["x", "y"]
hint: class Pile<T> { private final List<T> items = new ArrayList<>(); … }
hint: void push(T item), and T pop(). The list has removeLast() since Java 21.
after: The same class works for Pile<String> and Pile<Integer>, and the compiler keeps them apart.
start:
class Pile<T> {
  // your code
}
java:
class Pile<T> {
  private final List<T> items = new ArrayList<>();

  void push(T item) {
    items.add(item);
  }
  T pop() {
    return items.isEmpty() ? null : items.removeLast();
  }
  int size() {
    return items.size();
  }
}
```

```problem gmax | The biggest of anything | medium
Write one generic method `biggest` that works for numbers and for texts. Return null for an empty list.
fn: String test(List<Integer> numbers, List<String> words)
test: [3, 9, 4], ["tea", "water"] => "9 water"
test: [-5, -2], ["b", "a", "c"] => "-2 c"
test: [], ["x"] => "null x"
hint: <T extends Comparable<T>> T biggest(List<T> items)
hint: a.compareTo(b) > 0 means that a is bigger.
after: The bound extends Comparable gives you compareTo. Without it, the compiler knows nothing about T.
start:
// write biggest here

String test(List<Integer> numbers, List<String> words) {
  return biggest(numbers) + " " + biggest(words);
}
java:
<T extends Comparable<T>> T biggest(List<T> items) {
  T best = null;
  for (T item : items) {
    if (best == null || item.compareTo(best) > 0) best = item;
  }
  return best;
}

String test(List<Integer> numbers, List<String> words) {
  return biggest(numbers) + " " + biggest(words);
}
```

```quiz A method should print the numbers of any list: List<Integer>, List<Double> and so on. Which parameter?
* List<? extends Number> | Right. The list produces numbers for you: Producer Extends.
- List<Number> | It accepts only exactly List<Number>, not a List<Integer>.
- List<? super Number> | It accepts List<Number> and List<Object>, but not a List<Integer>.
```

?* What are generics, and why use them?
Type parameters for classes and methods. The compiler catches wrong types early, you write no casts, and one class works for many types.

?* What is type erasure?
The compiler checks generic types and then removes them, putting in casts where needed. At run time `List<String>` is just `List`. It keeps new code working with code from before Java 5.

?* What is the difference between ? extends T and ? super T?
`? extends T` means T or a child: safe to read as T, not to add. `? super T` means T or a parent: safe to add a T, but you read only `Object`. Rule: Producer Extends, Consumer Super.

? Why is List<Integer> not a subtype of List<Number>?
Because then a `Double` could be added to a list of integers through the second name. Generics are **invariant**. Arrays are not, so the same mistake with arrays compiles and throws `ArrayStoreException` later.

? What is a bounded type parameter?
A limit such as `<T extends Comparable<T>>`. It lets you call the methods of that bound on T.

? What is a raw type?
Using `List` without a type. It exists only for old code. It switches the checks off, so avoid it.

? List<?> vs List<Object>?
`List<?>` accepts a list of any type, but you cannot add to it. `List<Object>` accepts only exactly that type, and you can add anything.

? Can you use primitives with generics?
No, `List<int>` does not compile. Use `List<Integer>`, or an `int[]` or `IntStream` when speed matters.
