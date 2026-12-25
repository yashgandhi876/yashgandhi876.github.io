## How a class is loaded

The JVM loads a class the first time it is needed, not at the start.

```flow
Load:read the bytecode
Verify:is it safe?
Prepare:static fields get 0 or null
Resolve:names become links
Initialize:static values and blocks run
```

Class loaders form a family: **Bootstrap** loads the core of Java, **Platform** loads other JDK modules, and **Application** loads your code. Each one asks its parent first. This is **parent delegation**, and it stops anyone from slipping in a fake `java.lang.String`.

## Reflection

Reflection lets code look at classes while running: which methods exist, which annotations they have. It can also call them. Spring, Hibernate, Jackson and JUnit are built on it.

```real A tiny test framework
import java.lang.annotation.*;
import java.lang.reflect.*;
@Retention(RetentionPolicy.RUNTIME)            // keep it, so we can read it while running
@Target(ElementType.METHOD)
@interface Check { String value(); }

class MathTests {
    @Check("adds") public void a() { if (2 + 2 != 4) throw new AssertionError(); }
    @Check("fails") public void b() { throw new AssertionError("expected 5"); }
    public void helper() { }
}

void main() throws Exception {
    Object tests = new MathTests();
    java.util.List<Method> methods = new java.util.ArrayList<>(java.util.List.of(MathTests.class.getDeclaredMethods()));
    methods.sort(java.util.Comparator.comparing(Method::getName));    // reflection gives no fixed order
    for (Method m : methods) {
        Check c = m.getAnnotation(Check.class);
        if (c == null) continue;
        try {
            m.invoke(tests);
            System.out.println("PASS " + c.value());
        } catch (InvocationTargetException e) {
            System.out.println("FAIL " + c.value() + ": " + e.getCause().getMessage());
        }
    }
}
===
PASS adds
FAIL fails: expected 5
```

That is the heart of JUnit in one screen. Reflection is slower, skips some compiler checks and can break encapsulation. Leave it to frameworks when you can.

## What an annotation really does

Nothing, by itself. It is a label. Something must read it: the compiler (`@Override`), a tool while building (Lombok, MapStruct), or a framework while running (`@Transactional`).

| Retention | Lives until | Example |
|---|---|---|
| `SOURCE` | compiling | `@Override` |
| `CLASS` | the class file, but not visible while running | tools that read bytecode |
| `RUNTIME` | while running | `@Test`, `@Autowired` |

## Tools that come with the JDK

| Command | What it answers |
|---|---|
| `jcmd` | Which Java programs run here, and what can I ask them? |
| `jcmd <pid> Thread.print` | What is every thread doing? Any deadlock? |
| `jcmd <pid> GC.heap_info` | How full is the heap? |
| `jcmd <pid> JFR.start duration=60s filename=a.jfr` | Where does the time go? Open the file in JDK Mission Control |
| `jshell` | What does this line of Java do? |
| `javap -c Main` | What bytecode did the compiler make? |
| `jdeps app.jar` | Which modules does this app need? |

> The app is slow in production. First measure: processor, memory, threads, database. Take three thread dumps ten seconds apart. A thread stuck at the same line in all three is your clue.

## Practice

```problem stackvm | Build a tiny JVM | medium
The JVM calculates with a pile of numbers. `push 5` puts a number on it. `add`, `sub` and `mul` take two numbers and put back the result. Return what is on top at the end.
fn: int run(List<String> code)
test: ["push 2", "push 3", "add"] => 5
test: ["push 7", "push 2", "sub"] => 5
test: ["push 2", "push 3", "add", "push 4", "mul"] => 20
test: ["push 9"] => 9
hint: A Deque<Integer> is the pile. split(" ") separates the word and the number.
hint: Take b first, then a. For sub the answer is a - b.
after: The bytecode for (2 + 3) * 4 looks almost like this. Try javap -c on a class of yours.
java:
int run(List<String> code) {
  Deque<Integer> pile = new ArrayDeque<>();
  for (String line : code) {
    String[] p = line.split(" ");
    if (p[0].equals("push")) {
      pile.push(Integer.parseInt(p[1]));
      continue;
    }
    int b = pile.pop(), a = pile.pop();
    pile.push(switch (p[0]) {
      case "add" -> a + b;
      case "sub" -> a - b;
      default -> a * b;
    });
  }
  return pile.pop();
}
```

```quiz You write @Fast on a method. The annotation is your own. What does it change?
* Nothing, until some code reads it | Right. An annotation is only a label.
- The JVM runs the method faster | The JVM doesn’t know your label.
- The method runs in its own thread | Only a framework that reads the label could do that, such as Spring with @Async.
```

```quiz A class has a static block that prints “loaded”. When does it print?
* Once, when the class is first used | Right. For example at the first new or the first static call.
- When the program starts | The JVM loads classes only when they are needed.
- For every new object | That is what instance blocks and constructors do.
```

?* What is reflection, and where is it used?
Looking at and using classes, methods and fields while the program runs. Frameworks use it to create beans, map JSON and find tests. It is slower and skips compile-time checks.

?* What is a class loader?
The part of the JVM that finds and loads classes. Bootstrap, Platform and Application loaders each ask their parent first.

? When is a class initialized?
When you first create an object, call a static method, or use a static field that is not a compile-time constant. It happens once, and the JVM makes it safe for threads.

? What are annotations? Do they run code?
They are labels with data. They do nothing alone; a compiler, build tool or framework reads them and acts.

? Your Java app is slow. What do you do?
Measure first. Check processor, memory, GC pauses and database time, take thread dumps, record a JFR profile, then fix the biggest cause and measure again.

? What is a Java module?
A named group of packages with a `module-info.java` that says what it needs and what it shares. The JDK itself is made of modules. Many apps still use the classpath.

? How do you benchmark a small method correctly?
Use JMH. A simple loop with `System.nanoTime()` misleads you, because the JIT warms up and may remove code whose result is never used.
