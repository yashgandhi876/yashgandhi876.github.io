= A famous person has an assistant at the door. Everybody who wants something must pass the assistant. "Your ID, please." "I'll write down the time." Only then you get in. The famous person does nothing but the real work. In Spring this assistant is called a **proxy**.

This is the most important chapter for understanding Spring. `@Transactional`, `@Async`, `@Cacheable` and `@PreAuthorize` all work with this one trick. And all of them have the same trap.

## The assistant at the door

A proxy is an object that looks like your bean from outside. It has the same methods. When Spring sees that a bean needs something extra, it puts the **proxy** into the container and not your object. All others get the proxy.

```run Who is really there?
@Service class Plain { void work() {} }
@Service class Special { @Transactional void work() {} }

void demo(Plain a, Special b) {
  System.out.println(a.getClass().getSimpleName());
  System.out.println(b.getClass().getSimpleName());
}
```

The second name is strange. `Special$$SpringCGLIB$$0` is a class that Spring made while starting. It is a **subclass** of `Special`. Each of its methods does something before and after, and then calls your real object.

@demo proxy

## Writing your own aspect

Suppose you want to know how long each method takes. You could write the same three lines into forty methods. Or you write them once, and say where they apply. That is **aspect-oriented programming** (AOP).

```run One rule for many methods
@Aspect
@Component
class Watch {
  @Around("execution(* app.*Service.*(..))")
  Object log(ProceedingJoinPoint call) throws Throwable {
    System.out.println("> " + call.getSignature().getName());
    try {
      return call.proceed();                       // now the real method
    } finally {
      System.out.println("< " + call.getSignature().getName());
    }
  }
}

@Service class TeaService {
  String cook(String kind) { System.out.println("  cooking " + kind); return kind + " tea"; }
}

void demo(TeaService tea) { System.out.println(tea.cook("mint")); }
```

The words you need:

| Word | Meaning |
|---|---|
| **Aspect** | the class with the extra behaviour |
| **Advice** | the extra code itself, with its time: `@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`, `@Around` |
| **Pointcut** | the rule that says for which methods it applies |
| **Join point** | one place where it can apply. In Spring always a method call |

`execution(* app.*Service.*(..))` reads like this: any return type, in the package `app`, classes whose name ends with `Service`, any method, any parameters.

Often an annotation of your own is clearer than a rule about names. You see it right at the method:

```run Your own annotation
@Retention(RetentionPolicy.RUNTIME)
@interface Audited { String value(); }

@Aspect @Component class AuditAspect {
  @AfterReturning("@annotation(audited)")
  void write(JoinPoint call, Audited audited) {
    System.out.println("audit: " + audited.value() + " " + Arrays.toString(call.getArgs()));
  }
}
@Service class Accounts {
  @Audited("closed") void close(int id) { System.out.println("closing " + id); }
  void look(int id) { System.out.println("looking at " + id); }
}
void demo(Accounts a) { a.look(7); a.close(7); }
```

Good uses: logs, timing, permissions, transactions, trying again. Bad use: business rules. Nobody finds them there.

## The back door: self-invocation

Now the trap that comes up in almost every interview. The assistant stands at the **front** door. What if somebody who is already inside talks to somebody else inside?

```run The inner call has no assistant
@Aspect @Component class Watch {
  @Before("execution(* app.Mail.*(..))")
  void before(JoinPoint call) { System.out.println("assistant sees " + call.getSignature().getName()); }
}
@Service class Mail {
  void sendAll() {
    send("a@x.com");              // the same as this.send(...)
    send("b@x.com");
  }
  void send(String to) { System.out.println("  to " + to); }
}
void demo(Mail mail) {
  mail.sendAll();
  mail.send("c@x.com");
}
```

`sendAll` was seen. The two `send` calls inside of it were **not**. `this` is your real object, not the proxy. The call never passes the door.

> If a method calls its neighbour in the same class, all annotations that work with proxies are ignored: `@Transactional`, `@Async`, `@Cacheable`, `@Retryable`, `@PreAuthorize`. No error, no warning.

@demo selfcall

What to do:

1. **Move the method to another bean.** That is nearly always the best. Often the class was doing two jobs anyway.
2. Use a template in the code, such as `TransactionTemplate`. Then you need no proxy.
3. Let the bean inject itself (`@Lazy Mail self`) and call `self.send()`. It works, but looks odd.

## What a proxy can't do

- **`private` methods**: a subclass doesn't see them.
- **`final` methods and classes**: a subclass can't override them.
- **`static` methods**: they don't belong to an object.
- **Calls in the constructor or in `@PostConstruct`**: the proxy isn't there yet.

A `final` method is nasty. The call lands on the proxy object itself, and its fields are empty:

```run A final method on a proxy
@Service class Counter {
  private final List<String> names = List.of("Asha", "Ben");
  @Transactional int open()   { return names.size(); }
  final Object closed() { return names; }
}
void demo(Counter c) {
  System.out.println(c.open());
  System.out.println(c.closed());
}
```

`null`, although the field is `final` and filled. The proxy was created without calling your constructor. So its own copy of the field stays empty.

## Two ways to build a proxy

- **CGLIB**: a subclass, made at the start. Works for normal classes. It is what Boot uses.
- **JDK dynamic proxy**: part of Java, works only for interfaces. Spring Data uses it for repositories. That is why you can write only an interface and still get an object.

```quiz `placeOrder()` has no annotation. It calls `save()` in the same class, which is `@Transactional`. A controller calls `placeOrder()`. Is there a transaction in `save()`?
* No | Right. The call from inside doesn't pass the proxy. Put `@Transactional` on `placeOrder`, or move `save` to another bean.
- Yes, the annotation is on it | The annotation is only a note. It needs somebody at the door who reads it.
- Only if `save()` is public | Visibility doesn't help here. The problem is that the proxy is not asked.
```

```task p1 | Write the aspect `Guard`: before **every** method of `Safe`, print `check` and the name of the method, like `check open`.
hint: @Before("execution(* app.Safe.*(..))") with a parameter JoinPoint p. The name: p.getSignature().getName().
start:
@Aspect @Component
class Guard {

}
@Service class Safe {
  void open() { System.out.println("open"); }
  void close() { System.out.println("closed"); }
}
sol:
@Aspect @Component
class Guard {
  @Before("execution(* app.Safe.*(..))")
  void check(JoinPoint p) { System.out.println("check " + p.getSignature().getName()); }
}
@Service class Safe {
  void open() { System.out.println("open"); }
  void close() { System.out.println("closed"); }
}
check:
void check(Safe s) { s.open(); s.close(); }
```

```task p2 | `importAll` calls `importOne` in the same class, so `importOne` has no transaction. Repair it by moving `importOne` into its own bean `RowImporter`. The method stays `@Transactional`.
hint: @Service class RowImporter with the method. Importer gets it through the constructor.
start:
@Service class Importer {
  void importAll(int rows) {
    for (int i = 1; i <= rows; i++) importOne(i);
  }
  @Transactional
  void importOne(int row) {
    System.out.println(row + " " + TransactionSynchronizationManager.isActualTransactionActive());
  }
}
sol:
@Service class Importer {
  private final RowImporter one;
  Importer(RowImporter one) { this.one = one; }
  void importAll(int rows) {
    for (int i = 1; i <= rows; i++) one.importOne(i);
  }
}
@Service class RowImporter {
  @Transactional
  void importOne(int row) {
    System.out.println(row + " " + TransactionSynchronizationManager.isActualTransactionActive());
  }
}
check:
void check(Importer i, RowImporter r) { i.importAll(2); }
```

~ "Spring puts a proxy in front of the bean. Transactions, caching, async and security are done by this proxy. A call inside of the same class goes to `this`, so it bypasses the proxy and the annotation has no effect."

?* What is AOP, and where does Spring use it?
A way to write things that are needed in many places, such as logs or transactions, once and apart from the business code. Spring uses it for `@Transactional`, `@Cacheable`, `@Async`, `@Retryable` and method security.

?* Why does `@Transactional` not work when I call the method from the same class?
Because Spring works with a proxy around the bean. Only calls from outside pass the proxy. A call on `this` goes directly to the real object. I move the method to another bean, or use `TransactionTemplate`.

?* What is the difference between a JDK proxy and a CGLIB proxy?
A JDK proxy implements interfaces and is part of Java. CGLIB creates a subclass, so it also works without an interface, but not for `final` classes or methods. Spring Boot uses CGLIB by default. Repositories are JDK proxies.

? Explain aspect, advice, pointcut and join point.
The aspect is the class. The advice is the code that should run, for example before a method. The pointcut is the rule that picks the methods. A join point is a place where advice can run, in Spring always a method execution.

? What is the difference between `@Around` and `@Before`?
`@Before` runs before the method and can only stop it with an exception. `@Around` surrounds it. It decides whether to call it at all, can change arguments and the result, and must call `proceed()` itself.

? In which order do several aspects run?
By `@Order`: the smallest number is the outermost layer. It goes in first and comes out last, like the skins of an onion. For example a retry must be outside of the transaction, so that each attempt gets a new one.

?+ What is the difference between Spring AOP and AspectJ?
Spring AOP works with proxies while the program runs, only for beans, only for method calls. AspectJ changes the bytecode. It can also reach fields, constructors, private methods and inner calls. It needs an additional build step or agent. Spring borrows the annotations of AspectJ.

?+ How would you find out in a running app if a call went through the proxy?
Look at the stack trace: there are lines with `CglibAopProxy` or `TransactionInterceptor`. For transactions, `TransactionSynchronizationManager.isActualTransactionActive()` tells it, or a debug log of `org.springframework.transaction`.
