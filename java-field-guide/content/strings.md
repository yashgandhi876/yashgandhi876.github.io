= A `String` is an object that holds text, and it is **immutable**: once made, it never changes. Methods such as `toUpperCase()` give you a new string and leave the old one alone.

```java A very common beginner bug
String name = "rhea";
name.toUpperCase();                 // the result is thrown away
System.out.println(name);
name = name.toUpperCase();          // keep the new string
System.out.println(name);
===
rhea
RHEA
```

## The string pool

Programs use the same text again and again. So Java keeps one shared copy of every literal in the **string pool**, like one library book that many people read. `new String("java")` ignores the pool and makes a separate copy.

`==` asks “is it the same object?”. `equals` asks “is it the same text?”. You almost always want `equals`.

@demo pool

## Why did they make it immutable?

- **Safe sharing.** The pool works only because nobody can change the shared copy.
- **Security.** A file name or web address cannot change after it was checked.
- **Threads.** Many threads can read it with no locks.
- **Fast map keys.** The hash code never changes, so it is worked out once and remembered.

## StringBuilder

Because strings never change, joining inside a loop makes a new string every round and copies all the old text. For 10,000 rounds that is about 50 million copied characters. `StringBuilder` keeps one growing buffer instead.

```java Building text
StringBuilder sb = new StringBuilder();
for (int i = 1; i <= 5; i++) sb.append(i).append(' ');
System.out.println(sb.toString().trim());
System.out.println(sb.reverse().toString().trim());

String line = "Tea" + " costs " + 20;      // one line like this is fine: javac handles it well
System.out.println(line);
System.out.println(1 + 2 + "3" + 4 + 5);   // left to right: numbers add until the first text
===
1 2 3 4 5
5 4 3 2 1
Tea costs 20
3345
```

|  | Can change? | Safe for many threads? | Use it for |
|---|---|---|---|
| `String` | No | Yes | Almost everything |
| `StringBuilder` | Yes | No | Building text in a loop |
| `StringBuffer` | Yes | Yes, each method is locked | Old code; rarely needed |

## Methods worth knowing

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
===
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

## Characters are not always one char

A `char` is 16 bits. An emoji needs two of them. So `length()` counts UTF-16 units, not what a person would call characters.

```java length() and emoji
String s = "Hi👋";
System.out.println(s.length());
System.out.println(s.codePointCount(0, s.length()));
===
4
3
```

## Practice

```problem mask | Hide the card number | easy
Show only the last four digits. The others become `*`. Texts with four or fewer characters stay as they are.
fn: String mask(String card)
test: "4111222233334444" => "************4444"
test: "12345" => "*2345"
test: "1234" => "1234"
test: "" => ""
hint: How many characters are hidden? card.length() - 4.
hint: "*".repeat(n) makes n stars. substring(n) gives the rest.
after: substring(n) begins at place n and goes to the end.
java:
String mask(String card) {
  if (card.length() <= 4) return card;
  int hidden = card.length() - 4;
  return "*".repeat(hidden) + card.substring(hidden);
}
```

```problem words | Turn the words around | medium
`I like tea` becomes `tea like I`. There may be several spaces between words, and at the ends. The result has only one between them.
fn: String turn(String text)
test: "I like tea" => "tea like I"
test: "  hello   world " => "world hello"
test: "one" => "one"
test: "   " => ""
hint: First strip(), then split("\\s+"). It splits at one or more spaces.
hint: Go from the last word to the first, and collect in a StringBuilder.
after: strip first, or the first piece of split would be empty.
java:
String turn(String text) {
  String[] words = text.strip().split("\\s+");
  StringBuilder sb = new StringBuilder();
  for (int i = words.length - 1; i >= 0; i--) {
    sb.append(words[i]);
    if (i > 0) sb.append(' ');
  }
  return sb.toString();
}
```

```problem squeeze | Make text shorter | medium
Write how often a letter comes in a row: `aaabcc` becomes `a3b1c2`.
fn: String squeeze(String s)
test: "aaabcc" => "a3b1c2"
test: "z" => "z1"
test: "" => ""
test: "aabbaa" => "a2b2a2"
hint: Count while the next letter is the same.
hint: When it changes, or at the end, append the letter and the count.
after: O(n) with a StringBuilder. With + in the loop it would be O(n²).
java:
String squeeze(String s) {
  StringBuilder sb = new StringBuilder();
  int count = 0;
  for (int i = 0; i < s.length(); i++) {
    count++;
    if (i == s.length() - 1 || s.charAt(i) != s.charAt(i + 1)) {
      sb.append(s.charAt(i)).append(count);
      count = 0;
    }
  }
  return sb.toString();
}
```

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
