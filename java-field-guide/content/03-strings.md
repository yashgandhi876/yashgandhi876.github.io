@chapter strings | Strings | Why they never change, and why == lies
A `String` is an object that holds text, and it is **immutable**: once made, it never changes. Methods such as `toUpperCase()` give you a new string and leave the old one alone.
```java A very common beginner bug
String name = "rhea";
name.toUpperCase();                 // the result is thrown away
System.out.println(name);
name = name.toUpperCase();          // keep the new string
System.out.println(name);
```
```out
rhea
RHEA
```
@topic The string pool
Programs use the same text again and again. So Java keeps one shared copy of every literal in the **string pool**, like one library book that many people read. `new String("java")` ignores the pool and makes a separate copy.
`==` asks “is it the same object?”. `equals` asks “is it the same text?”. You almost always want `equals`.
@demo pool
@topic Why did they make it immutable?
- **Safe sharing.** The pool works only because nobody can change the shared copy.
- **Security.** A file name or web address cannot change after it was checked.
- **Threads.** Many threads can read it with no locks.
- **Fast map keys.** The hash code never changes, so it is worked out once and remembered.
@topic StringBuilder
Because strings never change, joining inside a loop makes a new string every round and copies all the old text. For 10,000 rounds that is about 50 million copied characters. `StringBuilder` keeps one growing buffer instead.
```java Building text
StringBuilder sb = new StringBuilder();
for (int i = 1; i <= 5; i++) sb.append(i).append(' ');
System.out.println(sb.toString().trim());
System.out.println(sb.reverse().toString().trim());

String line = "Tea" + " costs " + 20;      // one line like this is fine: javac handles it well
System.out.println(line);
System.out.println(1 + 2 + "3" + 4 + 5);   // left to right: numbers add until the first text
```
```out
1 2 3 4 5
5 4 3 2 1
Tea costs 20
3345
```
| | Can change? | Safe for many threads? | Use it for |
|---|---|---|---|
| `String` | No | Yes | Almost everything |
| `StringBuilder` | Yes | No | Building text in a loop |
| `StringBuffer` | Yes | Yes, each method is locked | Old code; rarely needed |
@topic Methods worth knowing
```java Everyday string work
String csv = " Pune, Delhi ,Surat ";
for (String city : csv.split(",")) System.out.print("[" + city.strip() + "]");
System.out.println();
System.out.println(String.join(" > ", "a", "b", "c"));
System.out.println("   ".isBlank() + " " + "   ".isEmpty());
System.out.println("ha".repeat(3));
System.out.println("banana".indexOf("an") + " " + "banana".lastIndexOf("an"));
System.out.println("banana".substring(1, 4));       // from 1, up to but not including 4
System.out.println("apple".compareTo("banana"));    // negative: apple comes first
System.out.println("%s scored %.1f".formatted("Rhea", 91.256));
String json = """
    { "name": "Rhea" }
    """;                                             // text block, Java 15
System.out.print(json);
```
```out
[Pune][Delhi][Surat]
a > b > c
true false
hahaha
1 3
ana
-1
Rhea scored 91.3
{ "name": "Rhea" }
```
@topic Characters are not always one char
A `char` is 16 bits. An emoji needs two of them. So `length()` counts UTF-16 units, not what a person would call characters.
```java length() and emoji
String s = "Hi👋";
System.out.println(s.length());
System.out.println(s.codePointCount(0, s.length()));
```
```out
4
3
```
@can
- Say which of `==` and `equals` to use for text, and why the other sometimes seems to work
- Give three reasons for immutability
- Explain when `+` is fine and when you need `StringBuilder`
@qa
?* Why is String immutable in Java?
It makes the shared pool safe, protects values such as paths after they were checked, lets threads share strings without locks, and lets the hash code be cached, which makes strings good map keys.
?* What is the difference between == and equals for strings?
`==` checks whether both variables point to the same object. `equals` compares the characters. Literals are shared, so `==` may give true by luck; never depend on it.
?* What is the string pool?
A table of shared strings inside the heap. Literals and constant expressions go in automatically, and `intern()` returns the pooled copy of a string.
?* How many objects does new String("java") create?
One or two. The literal `"java"` is put in the pool if it was not there yet, and `new` always makes one more object outside the pool.
?* String vs StringBuilder vs StringBuffer?
`String` never changes. `StringBuilder` can change and is fast, but is not safe to share between threads. `StringBuffer` locks every method, so it is slower and rarely needed.
? What does intern() do?
It returns the pool’s copy of the text, adding it first if needed. Two interned strings with the same text are the same object.
? Why is char[] sometimes preferred over String for passwords?
You can wipe an array after use. A string stays in memory until it is collected, and may show up in a heap dump. It lowers the risk; it does not remove it.
? What is the difference between isEmpty and isBlank?
`isEmpty` is true only for length 0. `isBlank` (Java 11) is also true when there are only spaces.
? How do you reverse a string?
`new StringBuilder(s).reverse().toString()`. In an interview, also be ready to do it with two pointers on a `char[]`.
? strip() vs trim()?
Both remove space at the ends. `strip` (Java 11) knows all Unicode spaces; `trim` removes only characters up to the normal space.
