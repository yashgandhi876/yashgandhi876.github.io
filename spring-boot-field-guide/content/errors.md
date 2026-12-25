= At a club there is a bouncer. No ticket, no entry. Inside there is one desk for complaints, not one at every table. Your program needs both: somebody who checks at the door, and one place for problems.

## Checking at the door

You write the rules on the fields. `@Valid` says: check it before my method is called.

```run Rules on a record
record SignUp(
  @NotBlank String name,
  @Email @NotNull String mail,
  @Min(18) int age,
  @Size(min = 8, max = 50) String password
) {}

@RestController class C {
  @PostMapping("/users")
  String add(@Valid @RequestBody SignUp in) { return "welcome " + in.name(); }
}
=== run
POST /users {"name": "Asha", "mail": "a@x.com", "age": 30, "password": "sunshine1"}
POST /users {"name": " ", "mail": "nope", "age": 7, "password": "short"}
```

The second request gets a 400, and your method never saw it. But the answer is poor: it doesn't say what was wrong. We change that in a moment.

| Rule | Meaning |
|---|---|
| `@NotNull` | must be there, may be empty |
| `@NotEmpty` | also not empty |
| `@NotBlank` | also not only spaces (for text) |
| `@Size(min, max)` | length of a text or a list |
| `@Min`, `@Max`, `@Positive` | numbers |
| `@Email`, `@Pattern(regexp = …)` | form of a text |
| `@Past`, `@Future` | dates |

! Two things people forget. Without `@Valid` nothing is checked, and nobody complains. And for an object inside of an object you need `@Valid` again on that field.

## One desk for all exceptions

If your code throws an exception and nobody catches it, Spring answers 500. A class with `@RestControllerAdvice` is the complaints desk for all controllers:

```run From exception to answer
class BookNotFound extends RuntimeException {
  BookNotFound(long id) { super("There is no book " + id); }
}

@Service class Books {
  String find(long id) {
    if (id != 1) throw new BookNotFound(id);
    return "Tea";
  }
}
@RestController class BookController {
  private final Books books;
  BookController(Books books) { this.books = books; }
  @GetMapping("/books/{id}") String one(@PathVariable long id) { return books.find(id); }
}

@RestControllerAdvice
class ErrorDesk {
  @ExceptionHandler
  ProblemDetail handle(BookNotFound e) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    problem.setTitle("Book not found");
    return problem;
  }
}
=== run
GET /books/1
GET /books/5
```

Look how clean the controller stays. No `try`, no `if`. The service speaks its own language ("there is no such book"), and the desk translates that into HTTP.

`ProblemDetail` is an agreed form for errors (RFC 9457). All your services can answer in the same way, and clients need to learn it only once.

@demo exceptions

## Saying what was wrong

```run All mistakes at once
record SignUp(@NotBlank String name, @Min(18) int age) {}

@RestController class C {
  @PostMapping("/users") String add(@Valid @RequestBody SignUp in) { return "welcome"; }
}
@RestControllerAdvice class ErrorDesk {
  @ExceptionHandler
  ResponseEntity<Map<String, String>> handle(MethodArgumentNotValidException e) {
    Map<String, String> errors = new TreeMap<>();
    e.getBindingResult().getFieldErrors()
        .forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
    return ResponseEntity.badRequest().body(errors);
  }
}
=== run
POST /users {"name": "", "age": 7}
```

Tell all mistakes at once. Nobody likes to fill in a form five times.

## What the outside may see

```run An unexpected mistake
@RestController class C {
  @GetMapping("/report") String report() {
    throw new IllegalStateException("password for db.internal is wrong");
  }
}
=== run
GET /report
```

The user sees only "Internal Server Error". The text about the database stays in the log. That is on purpose: details help attackers. Give the user a number, write the same number in the log, and support can find it.

## Which kind of exception?

- **Your own unchecked exceptions** (`extends RuntimeException`) for business problems: `BookNotFound`, `SeatTaken`.
- `ResponseStatusException` is good for a quick case in a controller. In a service it is out of place, because the service then knows about HTTP.
- Spring's own exceptions for wrong input already have fitting codes.

```quiz Where do you check that a mail address isn't used yet?
* In the service, and with a unique rule in the database | Right. The service gives a nice message. The database makes sure it holds even if two people come at the same moment.
- With an annotation on the record is enough | It could ask the database, but two requests at the same time would both hear “free”.
- In the browser | Good for quick help, but anybody can send requests without your page.
```

```task e1 | `POST /orders` should only accept orders with a `product` that isn't blank, and a `count` from 1 to 100. Wrong ones get 400.
hint: Annotations on the record, and @Valid in front of @RequestBody.
start:
record NewOrder(String product, int count) {}

@RestController class Orders {
  @PostMapping("/orders")
  String add(@RequestBody NewOrder order) { return "ok"; }
}
sol:
record NewOrder(@NotBlank String product, @Min(1) @Max(100) int count) {}

@RestController class Orders {
  @PostMapping("/orders")
  String add(@Valid @RequestBody NewOrder order) { return "ok"; }
}
check:
=== run
POST /orders {"product": "tea", "count": 1}
POST /orders {"product": "tea", "count": 100}
POST /orders {"product": "tea", "count": 101}
POST /orders {"product": "  ", "count": 5}
POST /orders {"product": "tea", "count": 0}
```

```task e2 | The service throws `OutOfStock`. Turn it into **409 Conflict** with a `ProblemDetail`, whose detail is the message of the exception. Don't touch the controller.
hint: @RestControllerAdvice with an @ExceptionHandler method. HttpStatus.CONFLICT.
start:
class OutOfStock extends RuntimeException {
  OutOfStock(String what) { super(what + " is sold out"); }
}
@RestController class Shop {
  @PostMapping("/buy/{what}")
  String buy(@PathVariable String what) {
    if (what.equals("tea")) throw new OutOfStock(what);
    return "sold";
  }
}
sol:
class OutOfStock extends RuntimeException {
  OutOfStock(String what) { super(what + " is sold out"); }
}
@RestController class Shop {
  @PostMapping("/buy/{what}")
  String buy(@PathVariable String what) {
    if (what.equals("tea")) throw new OutOfStock(what);
    return "sold";
  }
}
@RestControllerAdvice class Desk {
  @ExceptionHandler
  ProblemDetail handle(OutOfStock e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
  }
}
check:
=== run
POST /buy/tea
POST /buy/milk
```

~ "Services throw business exceptions and know nothing about HTTP. One `@RestControllerAdvice` turns them into status codes, with `ProblemDetail` as the common form."

?* How do you handle exceptions in Spring Boot?
With one class annotated with `@RestControllerAdvice` and methods with `@ExceptionHandler`. It maps my business exceptions to status codes and a common error form, usually `ProblemDetail`. Unknown exceptions become 500 with a general text and a full entry in the log.

?* How does validation work?
Annotations from Jakarta Validation stand on the fields, and `@Valid` on the parameter starts the check. Hibernate Validator does it. If something is wrong, Spring throws `MethodArgumentNotValidException` and answers 400 before the controller method runs.

?* Difference between `@NotNull`, `@NotEmpty` and `@NotBlank`?
`@NotNull` only forbids null. `@NotEmpty` also forbids empty text or an empty list. `@NotBlank` is for text and also forbids text made of only spaces.

? What is the difference between `@Valid` and `@Validated`?
`@Valid` is from the standard and goes into nested objects. `@Validated` is from Spring. It can check groups of rules, and on a class it switches on checks of method parameters through a proxy.

? How do you write your own rule?
An annotation with `@Constraint(validatedBy = …)` and a class that implements `ConstraintValidator`, with the method `isValid`. A good example is a rule over two fields, such as "end after start". It stands on the class.

? Which handler wins if several fit?
First the controller's own `@ExceptionHandler`, then the advice classes in their order. Inside of one class the handler whose exception type is closest to the thrown one.

? Where should validation happen?
In several places, with different jobs. The controller checks the form: is it a number, is it there? The service checks business rules: may this customer order? The database has the last word: unique, not null, foreign keys.

?+ Why does an exception in a filter not reach `@RestControllerAdvice`?
Filters run before the DispatcherServlet, and the advice belongs to it. An exception there goes to the server and then to `/error`. For security there are separate places: `AuthenticationEntryPoint` and `AccessDeniedHandler`.

?+ 400 or 422 for a rule that was broken?
Both are used. 400 is what Spring does by default. 422 says more exactly: I could read it, but the content doesn't work. More important than the choice is that all of your services do the same.
