= A pilot practises the emergency landing in a simulator and not with passengers. You can crash a hundred times, it costs nothing, and you learn. Tests are the simulator for your code. The more real the simulator, the more expensive. So you need several kinds.

## The pyramid

@demo pyramid

| Kind | Starts | How fast | Finds |
|---|---|---|---|
| **Unit test** | nothing, only your class | thousandths of a second | mistakes in rules |
| **Slice test** | one layer of Spring | a second or two | wrong addresses, wrong queries |
| **Full test** | the whole app, with a real database | many seconds | things that don't fit together |

Many small ones, a few big ones.

## Unit test: no Spring at all

The most important insight: for most tests you need **no** Spring. With [constructor injection](beans.html) your class is a normal class. You call `new` and put in something fake.

```run A test by hand
interface Mailer { void send(String to); }

@Component class RealMailer implements Mailer {
  public void send(String to) { throw new IllegalStateException("no mail server here!"); }
}
@Service class SignUp {
  private final Mailer mailer;
  SignUp(Mailer mailer) { this.mailer = mailer; }
  boolean join(String mail) {
    if (!mail.contains("@")) return false;
    mailer.send(mail);
    return true;
  }
}
void test() {
  List<String> sent = new ArrayList<>();
  SignUp signUp = new SignUp(to -> sent.add(to));        // a fake mailer in half a line

  System.out.println("good mail: " + signUp.join("a@x.com"));
  System.out.println("bad mail:  " + signUp.join("nope"));
  System.out.println("sent:      " + sent);
}
```

No real mail went out, no server was needed, and it took no time. In a real project the same looks like this, with JUnit, AssertJ and Mockito:

```show The same with JUnit and Mockito
@ExtendWith(MockitoExtension.class)
class SignUpTest {
  @Mock Mailer mailer;
  @InjectMocks SignUp signUp;

  @Test
  void sendsNoMailToAWrongAddress() {
    assertThat(signUp.join("nope")).isFalse();
    verify(mailer, never()).send(any());
  }
}
```

A test has three parts: **prepare, do, check**. And its name says what should be true. If it goes red, you want to know what is broken without reading it.

## Stand-ins: mock, stub, fake

- **Stub**: gives a fixed answer. "The rate is 88."
- **Mock**: also remembers what was called. "Was a mail sent?"
- **Fake**: a small thing that really works, for example a store with a `Map`.

Don't replace everything. If a test only checks that A calls B and B calls C, it breaks with every rebuild and finds no mistake.

## Slices: a layer with Spring

```show Three common slices
@WebMvcTest(BookController.class)   // only web: addresses, JSON, validation, security
class BookControllerTest {
  @Autowired MockMvcTester mvc;
  @MockitoBean Books books;         // the service is replaced

  @Test void unknownBookIs404() {
    when(books.find(9)).thenThrow(new BookNotFound(9));
    assertThat(mvc.get().uri("/books/9")).hasStatus(404);
  }
}

@DataJpaTest                        // only database: entities, repositories, queries
@JsonTest                           // only JSON
```

`@DataJpaTest` rolls back after each test, so that the tests don't disturb each other. That has a dark side: without a commit there may be no flush, and then a broken rule in the database isn't noticed. Call `flush()` in the test.

@demo slices

## Real database: Testcontainers

Many people test with H2, a small database in memory. It is fast, but it isn't PostgreSQL. What works there can break in production. **Testcontainers** starts a real PostgreSQL in Docker for the test and throws it away afterwards.

```show A real database for the test
@SpringBootTest
@Testcontainers
class OrderFlowTest {
  @Container @ServiceConnection
  static PostgreSQLContainer db = new PostgreSQLContainer("postgres:18");
}
```

`@ServiceConnection` tells Boot the address and password. You don't have to write any of it down.

## Why are the tests so slow?

Spring keeps a started app and uses it again for the next test class, but only if the settings are **exactly the same**. Every different `@MockitoBean` and every other profile starts a new app. 40 different combinations are 40 starts. Take one common base class for full tests, and `@DirtiesContext` only in emergencies.

```quiz A discount rule with six cases should be tested. Which kind of test?
* A unit test with six rows of values | Right. No Spring, no database. JUnit's `@ParameterizedTest` runs one test with many values.
- A @SpringBootTest per case | It works, but costs seconds for something that takes a millisecond.
- @WebMvcTest | The rule has nothing to do with the web.
```

```task j1 | `Greeter` creates its clock itself, so nobody can test it. Give it the clock through the constructor, so that the check can put in a fixed hour.
hint: interface Hour has the method now(). Greeter(Hour hour) { this.hour = hour; }
start:
interface Hour { int now(); }

@Component class RealHour implements Hour {
  public int now() { return LocalTime.now().getHour(); }
}
@Service class Greeter {
  private final Hour hour = new RealHour();
  String greet() { return hour.now() < 12 ? "Good morning" : "Good day"; }
}
sol:
interface Hour { int now(); }

@Component class RealHour implements Hour {
  public int now() { return LocalTime.now().getHour(); }
}
@Service class Greeter {
  private final Hour hour;
  Greeter(Hour hour) { this.hour = hour; }
  String greet() { return hour.now() < 12 ? "Good morning" : "Good day"; }
}
check:
void check() {
  System.out.println(new Greeter(() -> 8).greet());
  System.out.println(new Greeter(() -> 15).greet());
}
```

```task j2 | Write the fake store `FakeStock`, which works with a `Map` and implements `Stock`. `put` stores, `count` returns the number, or 0 if the thing is unknown.
hint: rows.getOrDefault(item, 0)
start:
interface Stock {
  void put(String item, int n);
  int count(String item);
}
class FakeStock implements Stock {
  public void put(String item, int n) { }
  public int count(String item) { return 0; }
}
sol:
interface Stock {
  void put(String item, int n);
  int count(String item);
}
class FakeStock implements Stock {
  private final Map<String, Integer> rows = new HashMap<>();
  public void put(String item, int n) { rows.put(item, n); }
  public int count(String item) { return rows.getOrDefault(item, 0); }
}
check:
void check() {
  Stock s = new FakeStock();
  s.put("tea", 3);
  s.put("tea", 5);
  System.out.println(s.count("tea") + " " + s.count("salt"));
}
```

?* What is the difference between a unit test and an integration test?
A unit test checks one class without Spring and with stand-ins for everything around it. An integration test checks whether several parts work together, with a Spring context and often a real database. The first are fast and many, the second slow and few.

?* What do `@SpringBootTest`, `@WebMvcTest` and `@DataJpaTest` do?
`@SpringBootTest` starts the whole app. `@WebMvcTest` only the web layer, services must be replaced. `@DataJpaTest` only the JPA part, each test in a transaction that is rolled back.

?* What is the difference between `@Mock` and `@MockitoBean`?
`@Mock` comes from Mockito and makes a stand-in without Spring. `@MockitoBean` puts the stand-in into the Spring context and replaces the real bean there. It took over from Boot's `@MockBean`, which was removed in Boot 4.

? Mock or stub?
A stub gives prepared answers, and you check the result. With a mock you check whether and how it was called. I prefer checking results. Calls only where the call **is** the result, for example sending a mail.

? Why Testcontainers instead of H2?
Because the test then runs against the same database as production, with the same SQL dialect, the same locks and the same migrations. H2 has other rules and hides mistakes.

? How do you test a method with `@Transactional`?
Its rules in a unit test. That it really rolls back, in a test with a real database, and **without** `@Transactional` on the test itself. Otherwise the outer transaction of the test hides the behaviour.

?+ How do you speed up a slow test suite?
More unit tests instead of `@SpringBootTest`, few different contexts so that the cache works, one shared container for all test classes, run in parallel. First measure which contexts are started.

?+ How do you test code with time or chance?
Hand in a `Clock` or a source of random numbers through the constructor, and use a fixed one in the test. For things in the background, wait with Awaitility until the condition is true, not with `Thread.sleep`.
