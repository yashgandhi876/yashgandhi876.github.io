@chapter run | How Java runs | From your text file to a running program
Think of a recipe written in English that must be cooked in many kitchens. Java first translates it into one simple kitchen language called **bytecode**. Every kitchen has a cook who understands bytecode. That cook is the **JVM** (Java Virtual Machine).
@flow Main.java:what you write > javac:the compiler > Main.class:bytecode > JVM:runs it on Windows, Mac or Linux
Your file is the same everywhere. Only the JVM is different on each system. That is what “write once, run anywhere” means.
```java Main.java, the classic form
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}
```
```out
Hello, Java!
```
Read the odd words one at a time. `public` lets the JVM call it from outside. `static` lets it run before any object exists. `void` means it returns nothing. `args` holds the words typed after the program name.
```bash In your terminal
javac Main.java      # makes Main.class
java Main            # runs it

java Main.java       # Java 11 and later: both steps in one, for a single file
```
@topic Interpreter first, then JIT
The JVM starts by reading bytecode one instruction at a time. That starts fast but runs slowly. Meanwhile it counts which methods run often. Those **hot** methods are compiled to real machine code by the **JIT** (just-in-time) compiler.
This is why a Java server is often slower in its first minute and then speeds up. People call that the **warm-up**.
@topic JDK, JRE and JVM
| Name | What it is | Who needs it |
|---|---|---|
| JVM | The engine that runs bytecode | Everyone, as part of the others |
| JRE | JVM + the standard library | Someone who only runs Java apps |
| JDK | JRE + `javac`, `jcmd`, `jshell` and other tools | You, the developer |
Since Java 11, Oracle and OpenJDK no longer offer a separate JRE download, though some vendors still do. You install a JDK, or build a small custom runtime with `jlink`.
@topic Which version should I use?
A new Java comes out every six months, in March and September. Some are **LTS** (long-term support), which means vendors fix them for years. Most companies stay on LTS versions: 8, 11, 17, 21 and 25.
This guide works on Java 21 and Java 25. When something needs a certain version, the text says so. Java 27, from September 2026, is the newest, but it is not an LTS.
> Learn on 25 or 21. In an interview, always say which version your last project used and one thing you liked in it.
@topic The short form in Java 25
Since Java 25 a small program does not need a class or `static`. It is good for learning and scripts. Interviews and older projects still use the classic form.
```java25 Hello.java, Java 25 and later
void main() {
    IO.println("Hello, Java!");
}
```
```out
Hello, Java!
```
@can
- Explain what happens between saving `Main.java` and seeing its output
- Say what each word in `public static void main(String[] args)` does
- Explain why a Java app gets faster after it has run for a while
@qa
?* What is the difference between JDK, JRE and JVM?
The JVM runs bytecode. The JRE is the JVM plus the standard library, enough to run apps. The JDK is all of that plus the compiler and tools, so developers install the JDK.
?* Why is Java called platform independent?
`javac` produces bytecode, not machine code. Any system with a JVM can run the same bytecode. Java programs are platform independent, but the JVM itself is not: each system has its own build.
?* What is the JIT compiler?
Part of the JVM that turns often-used bytecode into machine code while the program runs. It can also use what it has seen, for example inlining a method that is always the same one.
?* Is Java compiled or interpreted?
Both. `javac` compiles source to bytecode. The JVM then interprets the bytecode, and compiles the hot parts to machine code.
? Why is main static?
In the classic form the JVM calls `main` without creating an object of your class first. Since Java 25 an instance `main` is also allowed; the JVM then creates the object with a no-argument constructor.
? Can we have more than one main method?
Yes. You can overload `main` with other parameters, and each class can have its own. The JVM prefers the one with `String[]`.
? What does LTS mean, and which Java versions are LTS?
Long-term support: vendors ship fixes for years. LTS versions are 8, 11, 17, 21 and 25. Other versions get updates only until the next one, six months later.
