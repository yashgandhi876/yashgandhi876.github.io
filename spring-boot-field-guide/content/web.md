= At the entrance of a big hotel stands one receptionist. Every guest comes there first. The receptionist looks at the wish, knows which room is responsible, and leads the guest there. In Spring this person is called **DispatcherServlet**.

## The way of a request

@demo request

1. The web server (Tomcat) takes the request and gives it a thread.
2. **Filters** may look at it first, for example Spring Security.
3. The **DispatcherServlet** asks: which method fits `GET /books/7`?
4. It gets the parameters ready: turns `"7"` into a number, JSON into an object.
5. It calls **your method**.
6. The return value is turned into JSON and sent back.

You only write number five.

## Getting things out of a request

```run Four places where data can be
record NewBook(String title, int price) {}

@RestController
@RequestMapping("/books")
class BookController {
  @GetMapping("/{id}")
  String one(@PathVariable long id) { return "book " + id; }

  @GetMapping
  String search(@RequestParam String q, @RequestParam(defaultValue = "1") int page) {
    return "search " + q + ", page " + page;
  }
  @PostMapping
  String add(@RequestBody NewBook book) { return "added " + book; }

  @GetMapping("/lang")
  String lang(@RequestHeader(name = "Accept-Language", defaultValue = "en") String lang) { return lang; }
}
=== run
GET /books/7
GET /books?q=tea
GET /books?q=tea&page=3
POST /books {"title": "Salt", "price": 15}
GET /books/lang
```

| Annotation | Where the value stands | Use it for |
|---|---|---|
| `@PathVariable` | in the path: `/books/7` | **which** thing |
| `@RequestParam` | after the `?`: `?q=tea&page=3` | filter, sort, page |
| `@RequestBody` | in the body, as JSON | new or changed data |
| `@RequestHeader` | in the headers | extra information |

If something doesn't fit, Spring answers `400 Bad Request` before your method is called:

```run Wrong input never reaches you
@RestController class C {
  @GetMapping("/double") int twice(@RequestParam int n) { return n * 2; }
}
=== run
GET /double?n=4
GET /double?n=four
GET /double
POST /double?n=4
```

## JSON by itself

Return an object, and Spring makes JSON from it. A library called **Jackson** does the work. For a record it takes all parts, for a class the public getters.

```run Objects become JSON
record Book(long id, String title, List<String> tags) {}

class Person {
  private final String name = "Asha";
  private final String password = "secret";
  public String getName() { return name; }
  public boolean isActive() { return true; }
}
@RestController class C {
  @GetMapping("/book") Book book() { return new Book(1, "Tea", List.of("food", "asia")); }
  @GetMapping("/person") Person person() { return new Person(); }
}
=== run
GET /book
GET /person
```

`password` has no getter, so it isn't in the answer. Don't rely on that. Use a separate record for the outside, more about it in [layers](layers.html).

## Status codes: the short answer before the long one

```run The right code and a Location
record Book(Long id, String title) {}

@RestController
@RequestMapping("/books")
class BookController {
  private final Map<Long, Book> books = new TreeMap<>(Map.of(1L, new Book(1L, "Tea")));

  @GetMapping("/{id}")
  ResponseEntity<Book> one(@PathVariable Long id) {
    Book book = books.get(id);
    return book == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(book);
  }
  @PostMapping
  ResponseEntity<Book> add(@RequestBody Book in) {
    Book saved = new Book(2L, in.title());
    books.put(2L, saved);
    return ResponseEntity.created(URI.create("/books/2")).body(saved);
  }
  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remove(@PathVariable Long id) { books.remove(id); }
}
=== run
GET /books/1
POST /books {"title": "Salt"}
GET /books/2
DELETE /books/2
GET /books/2
```

| Code | Meaning |
|---|---|
| 200, 201, 204 | fine; created (with `Location`); fine, and there is nothing to say |
| 400, 422 | your request makes no sense |
| 401, 403 | I don't know you; I know you, but you may not |
| 404, 409 | not there; conflicts with what is there |
| 500, 503 | my mistake; I'm overloaded or being repaired |

The rule: **4 means you, 5 means me.**

## REST in one minute

Addresses are **things**, the method says **what to do**.

| Good | Not so good |
|---|---|
| `GET /orders/5` | `GET /getOrder?id=5` |
| `POST /orders` | `POST /createOrder` |
| `DELETE /orders/5` | `GET /orders/5/delete` |

- `GET` changes nothing. `PUT` and `DELETE` may be repeated without harm. `POST` may not: twice means two orders.
- `PUT` replaces the whole thing, `PATCH` changes a part.

A `GET` that deletes is dangerous. Browsers and search engines follow links in advance.

```quiz A client sends the same `PUT /books/7` twice, because the first answer got lost. How bad is that?
* Not bad, the result is the same as after one | Right. PUT is idempotent: “the book should be like this” is still true the second time.
- There are now two books | That would happen with POST /books.
- The second one must fail with 409 | Only if you check versions. A plain repetition isn't a conflict.
```

## Many requests at once

Each request has its own thread. While your method waits for a database, this thread waits as well. Tomcat has 200 threads by default. If all wait, the next guest stands in the queue.

Since Java 21 there are **virtual threads**. They cost almost nothing, and waiting is free. One line switches them on:

```show Virtual threads for requests
spring:
  threads:
    virtual:
      enabled: true
```

```task w1 | Write `GET /greet`. The parameter `name` is optional, without it the answer is `Hello guest`. With it, `Hello` and the name.
hint: @RequestParam(defaultValue = "guest") String name
start:
@RestController
class Greeter {

}
sol:
@RestController
class Greeter {
  @GetMapping("/greet")
  String greet(@RequestParam(defaultValue = "guest") String name) { return "Hello " + name; }
}
check:
=== run
GET /greet
GET /greet?name=Asha
```

```task w2 | A list of notes. `POST /notes` with `{"text": "…"}` answers **201** with the header `Location: /notes/1` (then `/2` …) and the note with its id. `GET /notes/{id}` answers the note or **404**.
hint: ResponseEntity.created(URI.create("/notes/" + id)).body(note) and ResponseEntity.notFound().build()
start:
record Note(Integer id, String text) {}

@RestController
@RequestMapping("/notes")
class NoteController {
  private final List<Note> notes = new ArrayList<>();

  @PostMapping
  Note add(@RequestBody Note in) {
    Note note = new Note(notes.size() + 1, in.text());
    notes.add(note);
    return note;
  }
}
sol:
record Note(Integer id, String text) {}

@RestController
@RequestMapping("/notes")
class NoteController {
  private final List<Note> notes = new ArrayList<>();

  @PostMapping
  ResponseEntity<Note> add(@RequestBody Note in) {
    Note note = new Note(notes.size() + 1, in.text());
    notes.add(note);
    return ResponseEntity.created(URI.create("/notes/" + note.id())).body(note);
  }
  @GetMapping("/{id}")
  ResponseEntity<Note> one(@PathVariable int id) {
    if (id < 1 || id > notes.size()) return ResponseEntity.notFound().build();
    return ResponseEntity.ok(notes.get(id - 1));
  }
}
check:
=== run
POST /notes {"text": "milk"}
POST /notes {"text": "eggs"}
GET /notes/2
GET /notes/9
```

?* What happens between a request arriving and your controller method?
Tomcat accepts it and takes a thread. The filter chain runs, for example security. The DispatcherServlet asks the handler mappings for the fitting method, runs interceptors, converts parameters and body with argument resolvers and message converters, and calls the method. The return value goes back through a message converter as JSON.

?* What is the difference between `@Controller` and `@RestController`?
`@RestController` is `@Controller` plus `@ResponseBody`. The return value is the body of the answer. With plain `@Controller` a returned text is the name of a page (view) that a template engine draws.

?* `@RequestParam`, `@PathVariable`, `@RequestBody`: when which?
Path variable to name one thing, `/books/7`. Request parameter for options such as filter and page. Request body for structured data in POST, PUT and PATCH.

?* Which HTTP methods are idempotent?
GET, HEAD, PUT and DELETE. Calling them several times leaves the same state as calling once. POST isn't, and PATCH doesn't have to be. For POST you can use an idempotency key, so that repeating an order doesn't order twice.

? PUT or PATCH?
PUT sends the complete new state. What is missing gets emptied. PATCH sends only the changes. For PATCH you must be able to tell "not sent" from "sent as null", and that needs some care in Java.

? How do you version an API?
Common ways: in the path (`/v1/books`), in a header, or in a parameter. The path is the easiest to see and to test. Spring 7 supports versions directly with `@GetMapping(version = "1.1")`. Better than many versions: only add fields, never change their meaning.

? How do you handle a big list?
In pages, with `Pageable`. Always with an upper limit for the size. For endless lists that change a lot, continue after the last seen id (keyset paging) rather than with page numbers.

?+ Is a controller thread-safe?
It is a singleton, and many threads call it at the same time. It is safe as long as it has no changing fields. The map in the example above would be a mistake in real life. There you use a database, or at least a `ConcurrentHashMap`.

?+ Virtual threads or WebFlux?
Both help when many requests wait for other systems. Virtual threads keep the simple style: one line after the other. WebFlux is reactive, a different way of writing that runs through all of the code. For most services virtual threads are now the easier choice. Reactive streams still fit for data that flows without end.
