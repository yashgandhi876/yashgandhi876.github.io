# Spring Boot Field Guide

Spring Boot with JPA and Hibernate in plain words: 23 chapters, visual demos, tasks that check your code, a small Spring inside the page that shows every SQL line, and interview questions. Nothing to install.

**Use it here: https://yashgandhi.app/spring-boot-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. It runs every example and every solution, and stops if a solution is wrong or an example can't be read. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `run label`: Java that runs in the page, with the same output as a real Spring Boot. First the classes, then loose methods such as `void demo(Books books) { … }`, which run after the start and get beans as parameters. Imports are left out.
- `page label`: the same, but not compared with the real one.
- `show label`: only shown.
- `task id | question`: `hint:`, `test:` (`has` or `not`, a regular expression, `|`, and a message), `start:`, `sol:`, and at the end `check:` with code that is added to the answer before it runs. An answer is right if it prints the same as the solution. `test:` must stand before `start:`.

Inside a block, `=== application.yaml`, `=== application-prod.yaml`, `=== import.sql`, `=== args` and `=== env` start a file or settings, and `=== run` starts requests (`GET /x`, `POST /x {json}`, `asha:pw@ GET /me`). `=== with books` and `=== with bank` add the shared classes from `content/with`.

## How the practice works

Everything is our own code and runs in the browser:

- `java.js` reads and runs Java, `javalib.js` has strings, collections, streams, dates and futures.
- `spring.js`: beans, settings, profiles, conditions, proxies, aspects, events, cache, async, retry, validation.
- `web.js`: requests, JSON, filters, errors and security.
- `jpa.js`: mapping, the persistence context, transactions, JPQL and repositories, with the SQL text of Hibernate.
- `lab.js` shows the output and grades the tasks. `with.js` is made by `build.mjs`.

Known differences, not used in the examples: native SQL queries don't run, and some long error texts are shorter.

## Tests

- `node test/run.mjs`: checks every solution, that wrong answers are refused, and the links.
- `REAL=/folder node test/run.mjs`: also runs all examples and solutions with a real Spring Boot 4.2 on H2 and compares what they print. The folder needs `lib/` with the jars (`mvn dependency:copy-dependencies -f test/pom.xml -DoutputDirectory=/folder/lib`) and `h/` with the compiled harness (`javac -d /folder/h test/Run.java`). It takes about 7 minutes with Java 21. `ONLY="a|b"` runs only some.
- `node guide-kit/test/browser.cjs spring-boot-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.
