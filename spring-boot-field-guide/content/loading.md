= You want to bake a cake and need five eggs. You go to the shop and buy one egg. You go home. You go again and buy the second one. Nobody would do that. But programs with Hibernate do it all day long. It is called the N+1 problem.

## Lazy: only when needed

An author has books. Should Hibernate always load them too? Often you only want the name. So a relation can be **lazy**: Hibernate puts in a stand-in, and loads when you touch it. Or **eager**: always loaded at once.

```run The second select comes when it is needed
=== with books
void demo(Authors authors, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    Author asha = authors.findById(1L).get();
    System.out.println("got " + asha.getName());
    System.out.println("books: " + asha.getBooks().size());
  });
}
```

| Relation | Normal behaviour |
|---|---|
| `@OneToMany`, `@ManyToMany` | lazy |
| `@ManyToOne`, `@OneToOne` | **eager** |

> Make everything lazy: always write `@ManyToOne(fetch = FetchType.LAZY)`. You can load more in a single query at any time. But you can never switch off an eager relation for one query.

## Too late: LazyInitializationException

```run The desk is already gone
=== with books
void demo(Authors authors) {
  Author asha = authors.findById(1L).get();     // the transaction ends in here
  System.out.println(asha.getName());
  System.out.println(asha.getBooks().size());   // now nobody is there to load
}
```

The stand-in wants to load. But the [persistence context](context.html) is closed. This is one of the most common exceptions with Hibernate. Good answers:

1. Load what you need in **the query** (`join fetch`, see below).
2. Do the work inside of a `@Transactional` service method, and return a DTO.

Bad answers: `EAGER` everywhere, or calling `size()` just so that it loads.

## The N+1 problem

```run One trip per author
=== with books
void demo(Authors authors, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    for (Author a : authors.findAll()) {
      System.out.println(a.getName() + ": " + a.getBooks().size());
    }
  });
}
```

Count the lines with SQL: **1** for the authors, then **one for each** author. With 3 authors that makes 4. With 1,000 authors 1,001. Each one is fast by itself. All together they take seconds. In a test with three rows nobody notices.

@demo nplus

## Four cures

**1. join fetch**: get both in one query.

```run One query
=== with books
interface AuthorsPlus extends JpaRepository<Author, Long> {
  @Query("select a from Author a left join fetch a.books")
  List<Author> findAllWithBooks();
}
void demo(AuthorsPlus authors) {
  for (Author a : authors.findAllWithBooks()) {
    System.out.println(a.getName() + ": " + a.getBooks().size());
  }
}
```

It even works without a transaction, because everything is already there.

**2. `@EntityGraph`**: the same, without writing a query.

```run The same as an annotation
=== with books
interface BooksPlus extends JpaRepository<Book, Long> {
  @EntityGraph(attributePaths = "author")
  List<Book> findByPriceLessThan(int price);
}
void demo(BooksPlus books) {
  for (Book b : books.findByPriceLessThan(16)) {
    System.out.println(b.title + " by " + b.getAuthor().getName());
  }
}
```

**3. A DTO query**: get only the columns that you show. Mostly the best for lists. See [asking questions](queries.html).

**4. Batches**: with `hibernate.default_batch_fetch_size: 50` Hibernate gets the books of up to 50 authors at once (`where author_id in (?, ?, …)`). 1,001 queries become 21. One line of settings, and a good safety net for the whole app.

! `join fetch` with **two** lists multiplies: 10 books times 20 prizes makes 200 rows per author. Fetch one list with a join, the other one with a second query or in batches.

## Eager doesn't help

```run Eager is N+1 without asking you
@Entity class City { @Id Long id; String name; }
@Entity class Shop {
  @Id Long id; String name;
  @ManyToOne City city;                          // eager, because nobody said lazy
}
interface Shops extends JpaRepository<Shop, Long> {}

void demo(Shops shops) {
  System.out.println(shops.findAll().size());
}
=== import.sql
insert into city (id, name) values (1, 'Pune'), (2, 'Delhi'), (3, 'Surat');
insert into shop (id, name, city_id) values (1, 'A', 1), (2, 'B', 2), (3, 'C', 3), (4, 'D', 1);
```

We never touched the city. Still there are three more queries, one per city. `EAGER` says **that** it is loaded, not **how**.

## Open session in view

In web apps Boot by default keeps the persistence context open for the **whole request**. So lazy loading also works in the controller, even while JSON is written.

```run It works, but at what price?
=== with books
@RestController class C {
  private final Authors authors;
  C(Authors authors) { this.authors = authors; }
  @GetMapping("/authors") List<String> list() {
    return authors.findAll().stream().map(a -> a.getName() + " " + a.getBooks().size()).toList();
  }
}
=== application.yaml
spring:
  jpa:
    open-in-view: true
=== run
GET /authors
```

Comfortable, but it hides N+1, and the database connection can stay busy until the answer is sent. Boot prints a warning about it at the start. Many teams switch it off (`false`) and load in the service what they need. Change it above and look what happens.

```quiz A page shows 50 orders with the name of the customer. The log shows 51 selects. What is the best repair?
* A query with `join fetch o.customer`, or a DTO query | Right. One trip, exactly the data for this page.
- Make `customer` eager | Then it happens on every page, and with findAll it is still N+1.
- A bigger connection pool | More trips at the same time are still too many trips.
```

```task g1 | `titles()` makes one query per book. Repair it with one query, using `join fetch`. The method `findAll` isn't needed any more.
hint: @Query("select b from Book b join fetch b.author") List<Book> allWithAuthor();
start:
=== with books
interface Shelf extends JpaRepository<Book, Long> {

}
@Service class Report {
  private final Shelf shelf;
  Report(Shelf shelf) { this.shelf = shelf; }

  @Transactional(readOnly = true)
  void titles() {
    for (Book b : shelf.findAll()) System.out.println(b.title + ", " + b.getAuthor().getName());
  }
}
sol:
=== with books
interface Shelf extends JpaRepository<Book, Long> {
  @Query("select b from Book b join fetch b.author") List<Book> allWithAuthor();
}
@Service class Report {
  private final Shelf shelf;
  Report(Shelf shelf) { this.shelf = shelf; }

  @Transactional(readOnly = true)
  void titles() {
    for (Book b : shelf.allWithAuthor()) System.out.println(b.title + ", " + b.getAuthor().getName());
  }
}
check:
void check(Report r) { r.titles(); }
```

```task g2 | `AuthorService.view` breaks with a LazyInitializationException. Repair it so that it returns the record, without `EAGER` and without a new query.
hint: The whole method must run in one transaction.
test: not EAGER | Not with EAGER.
start:
=== with books
record AuthorView(String name, List<String> titles) {}

@Service class AuthorService {
  private final Authors authors;
  AuthorService(Authors authors) { this.authors = authors; }

  AuthorView view(Long id) {
    Author a = authors.findById(id).orElseThrow();
    return new AuthorView(a.getName(), a.getBooks().stream().map(b -> b.title).toList());
  }
}
sol:
=== with books
record AuthorView(String name, List<String> titles) {}

@Service class AuthorService {
  private final Authors authors;
  AuthorService(Authors authors) { this.authors = authors; }

  @Transactional(readOnly = true)
  AuthorView view(Long id) {
    Author a = authors.findById(id).orElseThrow();
    return new AuthorView(a.getName(), a.getBooks().stream().map(b -> b.title).toList());
  }
}
check:
void check(AuthorService s) { System.out.println(s.view(1L)); }
```

~ "N+1 means one query for the list, and then one more per row for a lazy relation. I find it by counting the SQL statements, and repair it with join fetch, an entity graph, a DTO query, or batch fetching."

?* What is the N+1 problem, and how do you solve it?
One query loads N parents, and accessing a relation triggers another query for each of them. Cures: `join fetch`, `@EntityGraph`, a projection that gets only the needed columns, or batch fetching. I find it with the SQL log, Hibernate statistics, or a test that counts queries.

?* What is a `LazyInitializationException`?
A lazy relation is touched after the persistence context was closed. The cure is to load the data beforehand, with a fetch join or inside of the transaction, and return a DTO. Not `EAGER`, and not leaving the session open everywhere.

?* What is the difference between lazy and eager loading? What are the defaults?
Lazy loads on first access, eager immediately. `@OneToMany` and `@ManyToMany` are lazy by default, `@ManyToOne` and `@OneToOne` eager. I set all of them to lazy.

? Does `FetchType.EAGER` solve N+1?
No. With `findById` Hibernate makes a join, but with queries it runs the query first and then loads each eager relation by itself. That is N+1 again, and you can't switch it off.

? What is Open Session in View? Good or bad?
The persistence context stays open for the whole request, so that lazy loading works in the controller too. That is convenient, but queries happen in unexpected places, and connections are kept longer. For bigger systems I set `spring.jpa.open-in-view=false`.

? What is a `MultipleBagFetchException`?
Hibernate refuses to fetch two `List`s with joins in one query, because the rows multiply and it can't tell duplicates apart. Two queries, a `Set`, or batch fetching help.

?+ What happens with `join fetch` on a list together with paging?
A limit on joined rows would cut in the middle of an author. Older versions of Hibernate therefore loaded everything and cut in memory, with the warning HHH90003004. Hibernate 7.4 puts the limit into an inner query on the authors. The classic safe way works everywhere: first a page of ids, then fetch these authors with their books.

?+ How do you make sure N+1 doesn't come back?
With a test that counts the statements, for example with Hibernate's statistics or a data source proxy, and fails if there are more than expected. In production, tracing shows many equal short queries within one request.
