= Before a restaurant opens, somebody tastes the soup. A test tastes your code, every day, in milliseconds. It tells you at once when a change breaks something.

## Three parts

A good test has three parts: **prepare**, **do**, **check**. Its name says what should happen: `withdrawFailsIfTooLittleMoney`.

```java A test without any library
int half(int n) {
    return n / 2;
}

void check(String name, int want, int got) {
    System.out.println((want == got ? "PASS " : "FAIL ") + name + (want == got ? "" : ": should be " + want + ", was " + got));
}

void main() {
    check("half of 10", 5, half(10));
    check("half of 0", 0, half(0));
    check("half of 7 is rounded up", 4, half(7));
}
===
PASS half of 10
PASS half of 0
FAIL half of 7 is rounded up: should be 4, was 3
```

Is the code wrong, or the test? The test makes you answer that question before your users ask it.

In a project **JUnit** finds methods with `@Test` and runs them. `assertEquals(5, half(10))` replaces our `check`.

## Which cases?

Not every number, but every **kind** of case:

| Kind | For “withdraw money” |
|---|---|
| Normal | 30 from 100 |
| Edge | all 100 from 100 |
| Just over it | 101 from 100 |
| Empty | 0, or an empty account |
| Wrong | −5, or null |

Most bugs live at the edges. A test with 30 from 100 would never find `<` instead of `<=`.

@demo edges

## Give in what you need

This class makes its own mailer inside. A test would send real mails:

```java Hard to test
class SignUp {
    private final Mailer mailer = new Mailer();      // made inside: nobody can replace it
    void register(String email) { mailer.send(email); }
}
class Mailer { void send(String to) { System.out.println("a real mail to " + to); } }

void main() {
    new SignUp().register("rhea@tea.example");
}
===
a real mail to rhea@tea.example
```

Now it gets the mailer from outside. The test hands in a **fake** that only writes down the address:

```java Easy to test
interface Mailer { void send(String to); }
class SignUp {
    private final Mailer mailer;
    SignUp(Mailer mailer) { this.mailer = mailer; }        // given from outside: easy to test
    void register(String email) {
        if (!email.contains("@")) throw new IllegalArgumentException("Bad email");
        mailer.send(email);
    }
}

void main() {
    List<String> sent = new ArrayList<>();                     // prepare: a fake mailer
    SignUp signUp = new SignUp(sent::add);
    signUp.register("rhea@tea.example");                       // do
    System.out.println(sent.equals(List.of("rhea@tea.example")) ? "PASS" : "FAIL");   // check
}
===
PASS
```

This is **dependency injection**. It needs no framework, only a constructor parameter. The same trick works for the clock: pass in a `Clock` instead of calling `Instant.now()`.

| Stand-in | What it does |
|---|---|
| Stub | gives prepared answers |
| Fake | works, but simply. For example a map instead of a database |
| Mock | remembers the calls, and the test asks for them |

**Mockito** builds stubs and mocks for you: `when(repo.find(1)).thenReturn(tea)` and `verify(mailer).send("rhea@tea.example")`.

## Many small, few big

| Level | Tests | How many |
|---|---|---|
| Unit | one class, no network, no database | many, they take milliseconds |
| Integration | your code with a real database | some |
| End to end | the whole app, like a user | few, they are slow and fragile |

> A bug came back from a user? First write a test that fails because of it. Then repair the code. That bug will never come back unseen.

## Practice

```problem greet | Pass in the clock | medium
`Greeter` looks at the real clock, so its test would give another result each hour. Change it: it gets a `Supplier<Integer>` that says the hour. Before 12 it says `Good morning`, otherwise `Hello`.
fn: String greetAt(int hour)
test: 9 => "Good morning"
test: 11 => "Good morning"
test: 12 => "Hello"
test: 23 => "Hello"
hint: A field private final Supplier<Integer> hour, set in the constructor.
hint: hour.get() asks for the hour.
after: In production you pass a supplier that asks the real clock. In real projects, use java.time.Clock.
start:
class Greeter {
  String greet() {
    int hour = (int) (System.currentTimeMillis() / 3_600_000 % 24);
    return hour < 12 ? "Good morning" : "Hello";
  }
}

String greetAt(int hour) {
  Greeter g = new Greeter(() -> hour);
  return g.greet();
}
java:
class Greeter {
  private final Supplier<Integer> hour;
  Greeter(Supplier<Integer> hour) { this.hour = hour; }
  String greet() {
    return hour.get() < 12 ? "Good morning" : "Hello";
  }
}

String greetAt(int hour) {
  Greeter g = new Greeter(() -> hour);
  return g.greet();
}
```

```problem findbug | Find the bug at the edge | easy
Tickets cost 100. Children under 6 are free, and people from 60 on pay half. A user complains: “I am exactly 60 and paid 100.” Repair it. Look at the other edge too.
fn: int price(int age)
test: 5 => 0
test: 6 => 100
test: 59 => 100
test: 60 => 50
test: 80 => 50
hint: “Under 6” doesn’t include 6. “From 60 on” includes 60.
hint: Only two signs are wrong.
after: Test the numbers right at the edge and next to it: 5, 6, 59, 60.
start:
int price(int age) {
  if (age <= 6) return 0;
  if (age > 60) return 50;
  return 100;
}
java:
int price(int age) {
  if (age < 6) return 0;
  if (age >= 60) return 50;
  return 100;
}
```

```quiz All tests are green and 100 percent of the lines are covered. Is the code free of bugs?
* No. Coverage only says which lines ran | Right. A test without a check covers lines too, and finds nothing.
- Yes, every line was tested | Every line ran. Whether the result was checked is another question.
- Yes, if the tests are fast | Speed says nothing about correctness.
```

?* What makes a good unit test?
It is fast, checks one behaviour, doesn’t depend on other tests, the clock or the network, and its name says what should happen.

? What is the difference between a mock and a stub?
A stub gives prepared answers. A mock also checks that it was called in the way you expected.

? What makes code hard to test?
Creating dependencies inside with `new`, static calls, hidden clocks and randomness, and methods that do many things. Pass these in instead: for time, pass a `Clock`.

?* What do JUnit and Mockito do?
JUnit finds and runs tests and has the checks, such as `assertEquals` and `assertThrows`. Mockito makes stand-ins for the things a class depends on.

? What is the difference between unit and integration tests?
A unit test checks one class alone, with stand-ins. An integration test checks that several real parts work together, for example your code and a real database.

? How do you test that a method throws an exception?
With JUnit: `assertThrows(IllegalArgumentException.class, () -> account.deposit(-1))`. It also returns the exception, so you can check the message.

? What is test-driven development?
Write a test that fails, write just enough code to make it pass, then tidy up. The tests lead the design.

?+ Should you test private methods?
Not directly. Test them through the public ones. If a private method is so complicated that it needs its own test, it may want to be its own class.

?+ When do mocks hurt?
When a test repeats every call of the code. Then each small change breaks the test although the result is right. Check results where you can, calls only where you must.
