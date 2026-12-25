= Java has corners where the answer isn’t what you expect. Interviewers love them, because they show whether you know the rule behind it. Read, decide, then press an answer. After that you can run the code and change it.

Don’t learn the answers by heart. Learn the sentence that explains each one.

## Texts and numbers

```guessreal Same text, same object?
String a = "java";
String b = "ja" + "va";
String c = new String("java");
System.out.println((a == b) + " " + (a == c));
===
* true false
- false false
- true true
> The compiler joins two literals into one, so `b` is the pooled "java". `new` makes a separate object.
```

```guess Adding with text
System.out.println(1 + 2 + "3" + 4 + 5);
===
* 3345
- 12345
- 339
> Java works from left to right. 1 + 2 is 3; after the first text, everything is joined as text.
```

```guess A char surprise
char c = 'A';
System.out.println(c + 1);
===
* 66
- B
- A1
> In maths a char becomes an int. `(char) (c + 1)` would give B.
```

```guess Integer cache
Integer a = 1000, b = 1000;
System.out.println((a == b) + " " + a.equals(b));
===
* false true
- true true
- false false
> 1000 is outside the shared range −128 to 127, so these are two objects with the same value.
```

```guess Smallest double
System.out.println(Double.MIN_VALUE > 0);
===
* true
- false
> `Double.MIN_VALUE` is the smallest **positive** double. The lowest number is `-Double.MAX_VALUE`.
```

```guess The absolute value
System.out.println(Math.abs(Integer.MIN_VALUE) > 0);
===
* false
- true
- It throws an exception
> +2147483648 does not fit in an int, so the answer overflows back to the same negative number.
```

```guess Odd check
int n = -3;
System.out.println(n % 2 == 1);
===
* false
- true
> -3 % 2 is -1. Check `n % 2 != 0` instead.
```

```guess Compound assignment
int i = 5;
i = i++ + ++i;
System.out.println(i);
===
* 12
- 11
- 13
> `i++` gives 5 and makes i 6. `++i` makes it 7 and gives 7. 5 + 7 is 12.
```

```guess Ternary and null
Integer a = null;
try {
    int b = true ? a : 0;
    System.out.println(b);
} catch (NullPointerException e) { System.out.println("NPE"); }
===
* NPE
- 0
- null
> One side is an int, so the other is unboxed too, and unboxing null throws.
```

## Who answers the call?

```guess Which overload?
class A {
    void hi(Object o) { System.out.println("object"); }
    void hi(String s) { System.out.println("string"); }
}
Object x = "tea";
new A().hi(x);
===
* object
- string
- It does not compile
> Overloads are chosen by the compiler from the variable’s type, which is Object here.
```

```guess Which override?
class A { String hi() { return "A"; } }
class B extends A { String hi() { return "B"; } }
A x = new B();
System.out.println(x.hi());
===
* B
- A
- It does not compile
> Overridden methods are chosen while running, by the real object.
```

```guessreal Fields are different
class A { String n = "A"; }
class B extends A { String n = "B"; }
A x = new B();
System.out.println(x.n);
===
* A
- B
- It does not compile
> Fields are not overridden. The variable’s type decides.
```

```guess Constructor calls a child method
class P { P() { show(); } void show() { System.out.println("P"); } }
class C extends P { int n = 7; void show() { System.out.println(n); } }
new C();
===
* 0
- 7
- P
> The parent’s constructor runs first. The child’s `n` is still 0 at that time.
```

```guess Null and overloads
class A {
    void f(Object o) { System.out.println("object"); }
    void f(String s) { System.out.println("string"); }
}
new A().f(null);
===
* string
- object
- It does not compile
> Both fit, so the compiler takes the more specific one: String is a child of Object.
```

## Lists, streams and finally

```guess Who wins the return?
class T {
    int f() {
        int x = 1;
        try { return x; } finally { x = 2; }
    }
}
System.out.println(new T().f());
===
* 1
- 2
- It does not compile
> The value 1 is saved before `finally` runs. Changing `x` later does not change the saved value.
```

```guess Remove what?
List<Integer> list = new ArrayList<>(List.of(3, 2, 1));
list.remove(1);
System.out.println(list);
===
* [3, 1]
- [3, 2]
- [2, 1]
> An `int` argument means an index, so the item at index 1 goes.
```

```guess A lazy stream
Stream.of(1, 2, 3).filter(n -> { System.out.print(n); return true; });
System.out.println("done");
===
* done
- 123done
- done123
> There is no last step such as `toList()`, so the filter never runs.
```

```guess Changing a list from Arrays.asList
String[] arr = {"a", "b"};
List<String> list = Arrays.asList(arr);
arr[0] = "z";
System.out.println(list);
===
* [z, b]
- [a, b]
- It throws an exception
> The list is a view of the same array. `set` works on it, but `add` throws.
```

```guessreal Set of shorts
Set<Short> s = new HashSet<>();
for (short i = 0; i < 5; i++) { s.add(i); s.remove(i - 1); }
System.out.println(s.size());
===
* 5
- 1
- 0
> `i - 1` is an int, so `remove` looks for an Integer. A Short is never equal to an Integer, and nothing is removed.
```

```guess Swallowed exception
class T {
    @SuppressWarnings("finally")
    int f() {
        try { throw new RuntimeException("lost"); } finally { return 5; }
    }
}
System.out.println(new T().f());
===
* 5
- It throws RuntimeException: lost
- It does not compile
> A return in `finally` replaces everything, even an exception. Never do it.
```

?* What does System.out.println(0.1 + 0.2 == 0.3) print?
false. A `double` can’t store 0.1 exactly, so the sum is 0.30000000000000004. Compare with a small tolerance, or use `BigDecimal`.

?* Can you change a final list?
Yes. `final` protects the variable, not the object. You can’t assign another list, but `add` works. `List.of(…)` gives a list that nobody can change.

? What does "" + null give?
The text `null`. Joining text turns a null into the word null, and there is no exception.

? What does Math.round(-2.5) give?
-2. It rounds a half towards the bigger number, so 2.5 becomes 3 and -2.5 becomes -2.

? What is the result of 'a' + 'b'?
195. In calculations a `char` becomes an `int`: 97 + 98. With text in front, `"" + 'a' + 'b'`, you get `ab`.

?+ How do you answer such a question when you don’t know?
Say which rule might decide: “Overloads are chosen by the compiler, so I look at the type of the variable.” The way you think counts more than the lucky answer.
