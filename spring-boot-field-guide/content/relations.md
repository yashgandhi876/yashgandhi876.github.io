= A child has a balloon on a string. Who is tied to whom? Both belong together, but only one holds the string. With tables it is the same. The book has the column `author_id`. The book holds the string.

## Many books, one author

In the table there is only one fact: `book.author_id`. In Java there can be two ways to look: `book.author` and `author.books`.

```show Both sides
@Entity class Book {
  @ManyToOne(fetch = FetchType.LAZY)
  Author author;                                 // holds the string: column author_id
}
@Entity class Author {
  @OneToMany(mappedBy = "author")
  List<Book> books = new ArrayList<>();          // only looks
}
```

`mappedBy = "author"` means: "I don't have a column. Look at the field `author` in `Book`." The side **without** `mappedBy` is the **owning side**. Only this side is written.

@demo owner

```run Only the owner counts
=== with books
void wrong(Authors authors, Books books, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    Author chen = authors.findById(3L).get();
    Book tea = books.findById(1L).get();
    chen.getBooks().add(tea);                    // the side that only looks
    System.out.println("end of the first try");
  });
}
void right(Authors authors, Books books, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    books.findById(1L).get().author = authors.getReferenceById(3L);
    System.out.println("end of the second try");
  });
}
```

After the first try there is **no** `update`. After the second there is. The list of the author is only a view.

To keep both sides in order, people write a small helper method into the parent:

```show The helper method
void addBook(Book book) {
  books.add(book);            // for Java
  book.author = this;         // for the database
}
```

## Cascade: what goes along

Without cascade each entity must be saved by itself. If you forget one, this happens:

```run An unknown author
=== with books
void demo(Books books) {
  books.save(new Book("Moon", 9, new Author("Dora")));   // Dora was never saved
}
```

With `cascade` you say: what I do with the parent, do it with the children.

```run Parent and children together
@Entity class Invoice {
  @Id @GeneratedValue Long id;
  @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
  List<Line> lines = new ArrayList<>();
  void add(String text) { Line l = new Line(); l.text = text; l.invoice = this; lines.add(l); }
}
@Entity class Line {
  @Id @GeneratedValue Long id;
  String text;
  @ManyToOne(fetch = FetchType.LAZY) Invoice invoice;
}
interface Invoices extends JpaRepository<Invoice, Long> {}

void create(Invoices invoices) {
  Invoice i = new Invoice();
  i.add("tea");
  i.add("milk");
  invoices.save(i);                              // one save, three inserts
}
void takeOneOut(Invoices invoices, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> invoices.findById(1L).get().lines.remove(0));
}
void deleteAll(Invoices invoices) { invoices.deleteById(1L); }
```

- `cascade = ALL`: save, merge and delete go down to the lines.
- `orphanRemoval = true`: a line that is taken out of the list is deleted. It has no parent any more, it is an orphan.

> Use cascade and orphanRemoval only where the child can't live without the parent: invoice and line, order and item. **Not** from book to author. Otherwise deleting one book deletes the author.

## Many to many

A student has many courses, a course many students. A column isn't enough. A third table is needed, the **join table**.

```run A table in between
@Entity class Student {
  @Id @GeneratedValue Long id;
  String name;
  @ManyToMany Set<Course> courses = new HashSet<>();
  Student() {}
  Student(String name) { this.name = name; }
}
@Entity class Course {
  @Id @GeneratedValue Long id;
  String title;
  Course() {}
  Course(String title) { this.title = title; }
}
interface Students extends JpaRepository<Student, Long> {}
interface Courses extends JpaRepository<Course, Long> {}

void join(Students students, Courses courses) {
  Course java = courses.save(new Course("Java"));
  Student asha = new Student("Asha");
  asha.courses.add(java);
  students.save(asha);
}
void leave(Students students, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> students.findById(1L).get().courses.clear());
}
```

Take a `Set` here, not a `List`. With a `List`, Hibernate deletes **all** rows of the join table when you remove one, and writes the rest again.

In real life the relation itself often has data: since when? which grade? Then make the table in between an entity of its own: `Enrollment` with two `@ManyToOne`. Experienced people do that nearly always.

## One to one

A user has one profile. The column stands at one of them. Usual is at the child (`profile.user_id`), often with `@MapsId`, so that both have the same id. Attention: the side **without** the column can't be lazy in a simple way. Hibernate must look into the other table to know if there is one at all.

## A list without `mappedBy`

```run Unidirectional, and more SQL than you think
@Entity class Box {
  @Id @GeneratedValue Long id;
  @OneToMany(cascade = CascadeType.ALL) List<Toy> toys = new ArrayList<>();
}
@Entity class Toy {
  @Id @GeneratedValue Long id;
  String name;
  Toy() {}
  Toy(String name) { this.name = name; }
}
interface Boxes extends JpaRepository<Box, Long> {}

void demo(Boxes boxes) {
  Box b = new Box();
  b.toys.add(new Toy("car"));
  b.toys.add(new Toy("ball"));
  boxes.save(b);
}
```

Hibernate made an additional table `box_toys`, although a column would do. So: let the `@ManyToOne` side hold the relation, and give the list `mappedBy`.

```quiz You take a book out of `author.books`. There is `cascade = ALL`, but no `orphanRemoval`. What happens in the database?
* Nothing | Right. The list is only the viewing side. The book still has its `author_id`.
- The book is deleted | That would need `orphanRemoval = true`.
- `author_id` becomes null | Only if you also set `book.author = null`.
```

```task r1 | An `Order1` with its items should be saved with one `save`, and an item that is removed from the list should disappear from the database.
hint: @OneToMany(mappedBy = "order1", cascade = CascadeType.ALL, orphanRemoval = true)
start:
@Entity class Order1 {
  @Id @GeneratedValue Long id;
  @OneToMany(mappedBy = "order1")
  List<Item> items = new ArrayList<>();
  void add(Item i) { items.add(i); i.order1 = this; }
}
@Entity class Item {
  @Id @GeneratedValue Long id;
  String name;
  @ManyToOne(fetch = FetchType.LAZY) Order1 order1;
  Item() {}
  Item(String name) { this.name = name; }
}
interface Orders extends JpaRepository<Order1, Long> {}
interface Items extends JpaRepository<Item, Long> {}
sol:
@Entity class Order1 {
  @Id @GeneratedValue Long id;
  @OneToMany(mappedBy = "order1", cascade = CascadeType.ALL, orphanRemoval = true)
  List<Item> items = new ArrayList<>();
  void add(Item i) { items.add(i); i.order1 = this; }
}
@Entity class Item {
  @Id @GeneratedValue Long id;
  String name;
  @ManyToOne(fetch = FetchType.LAZY) Order1 order1;
  Item() {}
  Item(String name) { this.name = name; }
}
interface Orders extends JpaRepository<Order1, Long> {}
interface Items extends JpaRepository<Item, Long> {}
check:
void check(Orders orders, Items items, TransactionTemplate tx) {
  Order1 o = new Order1(); o.add(new Item("tea")); o.add(new Item("milk")); orders.save(o);
  System.out.println(items.count());
  tx.executeWithoutResult(s -> orders.findById(1L).get().items.remove(0));
  System.out.println(items.count());
}
```

```task r2 | `move` should give a book to another author, but nothing arrives in the database. Repair it. The list of the new author should also be right inside of the transaction.
hint: The book holds the string: book.author = to.
start:
=== with books
@Service class Mover {
  private final Books books;
  private final Authors authors;
  Mover(Books books, Authors authors) { this.books = books; this.authors = authors; }

  @Transactional
  void move(Long bookId, Long authorId) {
    Book book = books.findById(bookId).orElseThrow();
    Author to = authors.findById(authorId).orElseThrow();
    to.getBooks().add(book);
  }
}
sol:
=== with books
@Service class Mover {
  private final Books books;
  private final Authors authors;
  Mover(Books books, Authors authors) { this.books = books; this.authors = authors; }

  @Transactional
  void move(Long bookId, Long authorId) {
    Book book = books.findById(bookId).orElseThrow();
    Author to = authors.findById(authorId).orElseThrow();
    to.getBooks().add(book);
    book.author = to;
  }
}
check:
void check(Mover m, Books b, TransactionTemplate tx) {
  m.move(1L, 2L);
  tx.executeWithoutResult(s -> System.out.println(b.findById(1L).get().getAuthor().getName()));
}
```

?* What does `mappedBy` mean?
This side isn't the owner. The relation is stored by the named field on the other side. Changes on the `mappedBy` side alone are not written to the database.

?* Which side is the owning side?
The one whose table has the foreign key. With `@OneToMany` and `@ManyToOne` it is always the many side. With `@ManyToMany` you choose, and the other one gets `mappedBy`.

?* What is the difference between `CascadeType.REMOVE` and `orphanRemoval`?
`REMOVE` deletes the children when the **parent** is deleted. `orphanRemoval` also deletes a child when it is only taken **out of the list**.

? Which cascade types are there?
PERSIST, MERGE, REMOVE, REFRESH, DETACH, and ALL for all of them. I use ALL for real parent and child, PERSIST and MERGE sometimes, and REMOVE never on `@ManyToMany` or `@ManyToOne`.

? How do you map a many-to-many relation with extra columns?
With an entity of its own for the join table, for example `Enrollment`, with `@ManyToOne` to both sides and the extra fields. The id can be its own number, or made of both keys with `@EmbeddedId` and `@MapsId`.

? `List` or `Set` for collections?
For `@OneToMany` with `mappedBy` a `List` is fine. For `@ManyToMany` a `Set`, because removing from a `List` rewrites the whole join table. And two `List`s can't be fetched with joins in one query (MultipleBagFetchException).

?+ What happens when an entity with relations is turned into JSON?
Author has books, each book has its author, that one has books. It runs in circles until it breaks. `@JsonIgnore` or `@JsonManagedReference` stop it. The better answer is a DTO.

?+ Would you map every relation in both directions?
No. I start with `@ManyToOne` only. The list on the other side I add only if it is really used and stays small. An author with 50,000 books should not have a list, but a query with pages.
