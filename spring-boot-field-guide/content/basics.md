= Imagine you open a restaurant. You could buy every pot, table and lamp yourself. Or you rent a restaurant that is ready: kitchen, tables, electricity, all there. You only bring your recipes. Spring Boot is that ready restaurant. Your recipes are your classes.

## What Spring is, and what Boot adds

**Spring** (the Spring Framework) is a big toolbox for Java programs. Its heart is a **container**: a place that creates your objects, connects them, and looks after them. Around it there are tools for web pages, databases, security and more.

**Spring Boot** is Spring, already set up. Before Boot, a new project meant days of settings. Boot looks at which libraries you have, and sets up what people usually want.

| | Spring | Spring Boot |
|---|---|---|
| What it is | the toolbox | the toolbox, unpacked and ready |
| Web server | you install one | one is built in (Tomcat) |
| Settings | you write them all | good defaults, you change what you need |
| Versions of libraries | you find ones that fit together | Boot picks a set that fits |
| Start | copy a file to a server | `java -jar shop.jar` |

> Boot doesn't replace Spring. Everything in this guide that is about beans, transactions or web requests is Spring. Boot is the part that sets it up.

## A first program

Press Run. The box starts a small Spring Boot app, right here in the page. Then it sends the requests that stand below `=== run`.

```run A web app in one class
@RestController
class Hello {
  @GetMapping("/hello/{name}")
  String hello(@PathVariable String name) {
    return "Hello " + name;
  }
}
=== run
GET /hello/Asha
GET /goodbye
```

You wrote no server, no `new Hello()`, and no code that reads a web address. Three words did it:

- `@RestController` says: "Spring, please create this object. It answers web requests."
- `@GetMapping("/hello/{name}")` says: "Call this method for this address."
- `@PathVariable` says: "Put this part of the address in here."

Words with `@` are **annotations**. They do nothing by themselves. They are notes stuck to your code, and Spring reads the notes when it starts.

## What happens when it starts

@demo startup

In a real project you also have this small class. It is the door to the building:

```show The class that starts everything
@SpringBootApplication
public class ShopApplication {
  public static void main(String[] args) {
    SpringApplication.run(ShopApplication.class, args);
  }
}
```

`@SpringBootApplication` is three annotations in one:

- `@Configuration`: this class may contain settings in Java.
- `@ComponentScan`: look for my classes in this package and everything below it.
- `@EnableAutoConfiguration`: set up the usual things for the libraries you find.

! Spring only looks in the package of this class and below. If the class is in `com.shop.app` and your service in `com.shop.orders`, Spring never sees the service. Put the start class at the top, in `com.shop`.

In the boxes of this guide the start class is always there. We leave it out, and also the `import` lines, so that you see only what matters.

## Starters

A **starter** is a shopping list. `spring-boot-starter-webmvc` contains almost no code. It only says: take Spring's web part, Tomcat, and a JSON library, in versions that fit together. One line in the build file brings them all.

- `spring-boot-starter-webmvc`: web requests (up to Boot 3 it was called `starter-web`)
- `spring-boot-starter-data-jpa`: databases with Hibernate
- `spring-boot-starter-security`: login and permissions
- `spring-boot-starter-test`: tools for tests

```quiz You add the starter for JPA to a project and restart. Nothing else. What is new?
* Boot sees Hibernate and sets up the database parts | Right. What is on the list of libraries decides what Boot sets up. That is why it then also asks for a database address.
- Nothing, you must first write a configuration class | That was so before Boot. Now the library itself is the signal.
- Your classes are saved in the database | No. For that you must mark them as entities.
```

```task b1 | Write a controller with two addresses: `/ping` answers `pong`. `/twice/{n}` answers with the double of the number.
hint: @PathVariable int n. A String can be built with "" + n * 2.
start:
@RestController
class Numbers {

}
sol:
@RestController
class Numbers {
  @GetMapping("/ping")
  String ping() { return "pong"; }

  @GetMapping("/twice/{n}")
  String twice(@PathVariable int n) { return "" + n * 2; }
}
check:
=== run
GET /ping
GET /twice/21
GET /twice/0
```

## Which version?

This guide uses **Spring Boot 4** (Spring Framework 7, Hibernate 7). Many companies still run Boot 3. For the ideas there is almost no difference. What you may be asked:

- Boot 3 needed Java 17 and moved from `javax.` to `jakarta.` names. Boot 4 also starts at Java 17.
- Boot 4 split its automatic setup into many small modules, uses Jackson 3 for JSON, and brings `@Retryable` and API versions as part of Spring.

~ "Spring gives me the container that creates and connects my objects. Spring Boot adds starters, auto-configuration and a built-in server, so a project runs with very few settings."

?* What is the difference between Spring and Spring Boot?
Spring is the framework: the container for beans, plus web, data and security tools. Spring Boot sits on top. It adds starters (libraries that fit together), auto-configuration (sensible setup based on what is on the classpath), an embedded server, and extras for production such as health checks. You still write Spring code.

?* What does `@SpringBootApplication` do?
It combines three annotations. `@Configuration` (here `@SpringBootConfiguration`) allows bean methods in the class. `@ComponentScan` searches this package and all packages below it. `@EnableAutoConfiguration` sets up beans for the libraries that are present.

?* What is a starter?
A dependency that is only a list of other dependencies which work together. It saves you from choosing versions. It also triggers auto-configuration, because the classes of these libraries are now on the classpath.

? How can Spring Boot run without an installed web server?
The server is a normal library inside of the jar (Tomcat by default, Jetty is possible). When the app starts, Boot creates the server object, starts it on port 8080, and registers Spring's web part in it. The app contains the server, not the other way round.

? My service class isn't found. "No qualifying bean of type". What do you check?
First, does it have an annotation like `@Service`? Second, is it in the package of the start class or below? Third, is it switched off by a profile or a condition? Fourth, did I ask for the right type?

? What is in the jar that Boot builds?
Your classes, all libraries as jars inside the jar, and a small loader that can read them. It is called a fat jar or executable jar. `java -jar` is enough to run it.

?+ When would you not use Spring Boot?
For a tiny program or a library, where a container is more than you need. For functions that must start in milliseconds, unless you compile them to a native image. And where the team already has another framework that works well. For normal business services Boot is a safe choice.

?+ What changed from Boot 2 to 3, and from 3 to 4?
Boot 3: Java 17 as minimum, `jakarta` instead of `javax` packages, native images, better tracing. Boot 4: Spring Framework 7, auto-configuration split into modules (so some starters have new names), Jackson 3, Hibernate 7, and built-in retry and API versioning. The ideas of beans, proxies and transactions stayed the same.
