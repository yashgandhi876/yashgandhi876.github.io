/* Made by build.mjs from content/puzzles.md */
window.PUZZLES = [
 {
  "title": "Same text, same object?",
  "code": "String a = \"java\";\nString b = \"ja\" + \"va\";\nString c = new String(\"java\");\nSystem.out.println((a == b) + \" \" + (a == c));",
  "right": "true false",
  "wrong": [
   "false false",
   "true true"
  ],
  "why": "The compiler joins two literals into one, so `b` is the pooled \"java\". `new` makes a separate object."
 },
 {
  "title": "Adding with text",
  "code": "System.out.println(1 + 2 + \"3\" + 4 + 5);",
  "right": "3345",
  "wrong": [
   "12345",
   "339"
  ],
  "why": "Java works from left to right. 1 + 2 is 3; after the first text, everything is joined as text."
 },
 {
  "title": "Which overload?",
  "code": "class A {\n    void hi(Object o) { System.out.println(\"object\"); }\n    void hi(String s) { System.out.println(\"string\"); }\n}\nObject x = \"tea\";\nnew A().hi(x);",
  "right": "object",
  "wrong": [
   "string",
   "It does not compile"
  ],
  "why": "Overloads are chosen by the compiler from the variable’s type, which is Object here."
 },
 {
  "title": "Which override?",
  "code": "class A { String hi() { return \"A\"; } }\nclass B extends A { String hi() { return \"B\"; } }\nA x = new B();\nSystem.out.println(x.hi());",
  "right": "B",
  "wrong": [
   "A",
   "It does not compile"
  ],
  "why": "Overridden methods are chosen while running, by the real object."
 },
 {
  "title": "Fields are different",
  "code": "class A { String n = \"A\"; }\nclass B extends A { String n = \"B\"; }\nA x = new B();\nSystem.out.println(x.n);",
  "right": "A",
  "wrong": [
   "B",
   "It does not compile"
  ],
  "why": "Fields are not overridden. The variable’s type decides."
 },
 {
  "title": "Who wins the return?",
  "code": "class T {\n    int f() {\n        int x = 1;\n        try { return x; } finally { x = 2; }\n    }\n}\nSystem.out.println(new T().f());",
  "right": "1",
  "wrong": [
   "2",
   "It does not compile"
  ],
  "why": "The value 1 is saved before `finally` runs. Changing `x` later does not change the saved value."
 },
 {
  "title": "Remove what?",
  "code": "java.util.List<Integer> list = new java.util.ArrayList<>(java.util.List.of(3, 2, 1));\nlist.remove(1);\nSystem.out.println(list);",
  "right": "[3, 1]",
  "wrong": [
   "[3, 2]",
   "[2, 1]"
  ],
  "why": "An `int` argument means an index, so the item at index 1 goes."
 },
 {
  "title": "A char surprise",
  "code": "char c = 'A';\nSystem.out.println(c + 1);",
  "right": "66",
  "wrong": [
   "B",
   "A1"
  ],
  "why": "In maths a char becomes an int. `(char) (c + 1)` would give B."
 },
 {
  "title": "A lazy stream",
  "code": "java.util.stream.Stream.of(1, 2, 3).filter(n -> { System.out.print(n); return true; });\nSystem.out.println(\"done\");",
  "right": "done",
  "wrong": [
   "123done",
   "done123"
  ],
  "why": "There is no last step such as `toList()`, so the filter never runs."
 },
 {
  "title": "Integer cache",
  "code": "Integer a = 1000, b = 1000;\nSystem.out.println((a == b) + \" \" + a.equals(b));",
  "right": "false true",
  "wrong": [
   "true true",
   "false false"
  ],
  "why": "1000 is outside the shared range −128 to 127, so these are two objects with the same value."
 },
 {
  "title": "Smallest double",
  "code": "System.out.println(Double.MIN_VALUE > 0);",
  "right": "true",
  "wrong": [
   "false"
  ],
  "why": "`Double.MIN_VALUE` is the smallest **positive** double. The lowest number is `-Double.MAX_VALUE`."
 },
 {
  "title": "The absolute value",
  "code": "System.out.println(Math.abs(Integer.MIN_VALUE) > 0);",
  "right": "false",
  "wrong": [
   "true",
   "It throws an exception"
  ],
  "why": "+2147483648 does not fit in an int, so the answer overflows back to the same negative number."
 },
 {
  "title": "Changing a list from Arrays.asList",
  "code": "String[] arr = {\"a\", \"b\"};\njava.util.List<String> list = java.util.Arrays.asList(arr);\narr[0] = \"z\";\nSystem.out.println(list);",
  "right": "[z, b]",
  "wrong": [
   "[a, b]",
   "It throws an exception"
  ],
  "why": "The list is a view of the same array. `set` works on it, but `add` throws."
 },
 {
  "title": "Constructor calls a child method",
  "code": "class P { P() { show(); } void show() { System.out.println(\"P\"); } }\nclass C extends P { int n = 7; void show() { System.out.println(n); } }\nnew C();",
  "right": "0",
  "wrong": [
   "7",
   "P"
  ],
  "why": "The parent’s constructor runs first. The child’s `n` is still 0 at that time."
 },
 {
  "title": "Odd check",
  "code": "int n = -3;\nSystem.out.println(n % 2 == 1);",
  "right": "false",
  "wrong": [
   "true"
  ],
  "why": "-3 % 2 is -1. Check `n % 2 != 0` instead."
 },
 {
  "title": "Set of shorts",
  "code": "java.util.Set<Short> s = new java.util.HashSet<>();\nfor (short i = 0; i < 5; i++) { s.add(i); s.remove(i - 1); }\nSystem.out.println(s.size());",
  "right": "5",
  "wrong": [
   "1",
   "0"
  ],
  "why": "`i - 1` is an int, so `remove` looks for an Integer. A Short is never equal to an Integer, and nothing is removed."
 },
 {
  "title": "Swallowed exception",
  "code": "class T {\n    @SuppressWarnings(\"finally\")\n    int f() {\n        try { throw new RuntimeException(\"lost\"); } finally { return 5; }\n    }\n}\nSystem.out.println(new T().f());",
  "right": "5",
  "wrong": [
   "It throws RuntimeException: lost",
   "It does not compile"
  ],
  "why": "A return in `finally` replaces everything, even an exception. Never do it."
 },
 {
  "title": "Null and overloads",
  "code": "class A {\n    void f(Object o) { System.out.println(\"object\"); }\n    void f(String s) { System.out.println(\"string\"); }\n}\nnew A().f(null);",
  "right": "string",
  "wrong": [
   "object",
   "It does not compile"
  ],
  "why": "Both fit, so the compiler takes the more specific one: String is a child of Object."
 },
 {
  "title": "Compound assignment",
  "code": "int i = 5;\ni = i++ + ++i;\nSystem.out.println(i);",
  "right": "12",
  "wrong": [
   "11",
   "13"
  ],
  "why": "`i++` gives 5 and makes i 6. `++i` makes it 7 and gives 7. 5 + 7 is 12."
 },
 {
  "title": "Ternary and null",
  "code": "Integer a = null;\ntry {\n    int b = true ? a : 0;\n    System.out.println(b);\n} catch (NullPointerException e) { System.out.println(\"NPE\"); }",
  "right": "NPE",
  "wrong": [
   "0",
   "null"
  ],
  "why": "One side is an int, so the other is unboxed too, and unboxing null throws."
 }
];
