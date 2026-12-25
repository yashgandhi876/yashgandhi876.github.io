= In a library you can say to the librarian: "Everything by Chen under 20 rupees, sorted by title, only the first page." You don't say on which shelf it stands. In this chapter you learn four ways to ask such a question, from very short to very exact.

## 1. The name of the method is the question

```run Spring Data reads the name
=== with books
interface Shop extends JpaRepository<Book, Long> {
  List<Book> findByTitle(String title);
  List<Book> findByPriceLessThanOrderByPrice(int price);
  List<Book> findByAuthorNameAndSoldFalse(String name);
  boolean existsByTitle(String title);
  long countBySoldTrue();
}
void demo(Shop shop) {
  for (Book b : shop.findByPriceLessThanOrderByPrice(16)) System.out.println(b.title + " " + b.price);
  System.out.println(shop.findByAuthorNameAndSoldFalse("Ben").size());
  System.out.println(shop.existsByTitle("Tea") + " " + shop.countBySoldTrue());
}
```

At the start Spring takes the name apart: `find` … `By` … `Price` `LessThan` … `OrderBy` `Price`. `AuthorName` goes over the relation: from the book to the author to the name. That becomes a join.

@demo names

If you mistype a field, the app doesn't even start. That is good: better now than at night.

```run A typo is found at the start
=== with books
interface Shop extends JpaRepository<Book, Long> {
  List<Book> findByTitel(String title);
}
```

More than two conditions make a name like `findByAuthorNameAndSoldFalseAndPriceLessThanOrderByTitle`. Nobody wants to read that. Then comes way 2.

## 2. JPQL: SQL for objects

JPQL looks like SQL. But it speaks of **classes and fields**, not of tables and columns.

```run A query of your own
=== with books
interface Shop extends JpaRepository<Book, Long> {
  @Query("select b from Book b where b.price between :low and :high and b.sold = false order by b.title")
  List<Book> onSale(int low, int high);

  @Query("select a.name, count(b) from Author a left join a.books b group by a.name order by a.name")
  List<Object[]> perAuthor();
}
void demo(Shop shop) {
  shop.onSale(10, 20).forEach(b -> System.out.println(b.title));
  shop.perAuthor().forEach(row -> System.out.println(row[0] + ": " + row[1]));
}
```

! Never glue a query together with `+`: `"… where title = '" + input + "'"`. With a tricky input somebody can then read your whole database. That is **SQL injection**. With parameters such as `:low` it can't happen, because the value travels separately.

## 3. Only what you need: projections

A list shows title and author. Why load everything? A **projection** gets only these columns.

```run A record as the result
=== with books
record BookRow(String title, String author) {}

interface Shop extends JpaRepository<Book, Long> {
  @Query("select new app.BookRow(b.title, a.name) from Book b join b.author a where b.sold = false")
  List<BookRow> rows();
}
void demo(Shop shop) { shop.rows().forEach(System.out::println); }
```

Compare the `select` with the ones before: only two columns. Nothing lands on the [desk](context.html), no snapshots, no N+1. For lists and reports that is the best way.

> Entities are for changing. Projections are for showing.

## 4. Real SQL

`@Query(value = "…", nativeQuery = true)` sends your SQL as it is. You need it for things that only your database can do: window functions, JSON columns, full-text search. Next to JPA you can also use `JdbcClient`, if you want nothing but SQL.

## Pages

Never return "all". Today there are 50 rows, in a year 5 million.

```run One page and the total
=== with books
void demo(Books books) {
  Page<Book> page = books.findAll(PageRequest.of(0, 2, Sort.by("price")));
  page.forEach(b -> System.out.println(b.title + " " + b.price));
  System.out.println(page.getTotalElements() + " books, " + page.getTotalPages() + " pages");
}
```

| Type | Extra query | For |
|---|---|---|
| `Page` | a `count` for the total | "page 3 of 12" |
| `Slice` | none, it reads one row more | a "load more" button |
| `List` | none | you know that it is small |

Counting can be slower than the page itself. If nobody needs the total, take `Slice`.

And page 10,000 is slow with `offset`: the database must read and throw away everything before. For endless lists remember the last value: "the next 20 after id 5120". That is **keyset paging**.

## Many rows with one command

```run An update without loading
=== with books
interface Shop extends JpaRepository<Book, Long> {
  @Modifying(clearAutomatically = true)
  @Transactional
  @Query("update Book b set b.price = b.price + 1 where b.sold = false")
  int raiseAll();
}
void demo(Shop shop, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    shop.findById(1L);
    System.out.println(shop.raiseAll() + " changed");
    System.out.println(shop.findById(1L).get().price);
  });
}
```

One statement instead of a thousand. But it goes **past** the desk. Objects already loaded know nothing about it. `clearAutomatically` empties the desk, so that you read fresh values. Take the setting out and look at the price.

```quiz What does `findByAuthorName("Asha")` do with a `Book` that has an `author`, which has a `name`?
* It joins author and compares its name | Right. Spring Data follows the fields: author, then name.
- An error, because Book has no authorName | Spring first looks for `authorName`, then tries `author.name`.
- It loads all books and filters in Java | Never. The condition always goes into the SQL.
```

```task qu1 | Write in `Shop` with method names only: all books **not** sold and **more expensive** than a value, the most expensive first. Name of the method: `findBy…OrderByPriceDesc`.
hint: findBySoldFalseAndPriceGreaterThanOrderByPriceDesc(int price)
test: not @Query | Only with the name, without @Query.
start:
=== with books
interface Shop extends JpaRepository<Book, Long> {

}
@Service class Window {
  private final Shop shop;
  Window(Shop shop) { this.shop = shop; }
  List<Book> best(int price) { return List.of(); }
}
sol:
=== with books
interface Shop extends JpaRepository<Book, Long> {
  List<Book> findBySoldFalseAndPriceGreaterThanOrderByPriceDesc(int price);
}
@Service class Window {
  private final Shop shop;
  Window(Shop shop) { this.shop = shop; }
  List<Book> best(int price) { return shop.findBySoldFalseAndPriceGreaterThanOrderByPriceDesc(price); }
}
check:
void check(Window w) { w.best(10).forEach(b -> System.out.println(b.title + " " + b.price)); }
```

```task qu2 | `cheap()` should give a list of `Offer(title, price)` for all books under 16, sorted by price, with **one** query that reads only two columns.
hint: select new app.Offer(b.title, b.price) from Book b where … order by b.price
start:
=== with books
record Offer(String title, int price) {}
interface Shop extends JpaRepository<Book, Long> {
  @Query("select b from Book b")
  List<Book> cheap();
}
sol:
=== with books
record Offer(String title, int price) {}
interface Shop extends JpaRepository<Book, Long> {
  @Query("select new app.Offer(b.title, b.price) from Book b where b.price < 16 order by b.price")
  List<Offer> cheap();
}
check:
void check(Shop s) { System.out.println(s.cheap()); }
```

?* How does Spring Data make a query from a method name?
At the start it takes the name apart into a subject (`find`, `count`, `exists`, `delete`) and conditions after `By`, checks the fields against the entity, and builds the query. A wrong field name stops the start.

?* What is the difference between JPQL, native SQL and the Criteria API?
JPQL is text over entities and fields and independent of the database. Native SQL is sent as it is and can use special features. Criteria builds a query out of Java objects. It is wordy, but good for filters put together dynamically, usually via `Specification`.

?* What is the difference between `Page` and `Slice`?
`Page` knows the total number and needs an additional count query. `Slice` only knows whether there is more, because it asks for one row extra. For "load more" a `Slice` is enough.

? How do you protect against SQL injection?
Always with bound parameters, in JPQL, native queries and JDBC. Names of columns for sorting can't be parameters, so I check them against a fixed list.

? What is a projection?
A result that holds only some fields: an interface with getters, or a record. The query reads fewer columns, nothing gets managed. Good for reading.

? What must you know about `@Modifying` queries?
They go directly to the database and past the persistence context: no dirty checking, no cascade, no version check, no entity callbacks. So clear the context, or use them in a transaction of their own.

? What does `Optional` as a return type do?
It makes clear that there may be no result. If a method returns a single entity, it is `null` when nothing is found. More than one match gives an `IncorrectResultSizeDataAccessException`.

?+ Why is paging with a high page number slow, and what is better?
`offset 200000` makes the database walk through 200,000 rows and throw them away. Keyset paging remembers the last seen value: `where id > :last order by id limit 20`. With an index that is always equally fast. You just can't jump to page 57.

?+ How do you build a search with ten optional filters?
With `Specification`: each filter is a small piece, and only the filled ones are joined with `and`. Or with Querydsl or jOOQ. Not with one query full of `(:x is null or …)`, because then the database often can't choose a good plan.
