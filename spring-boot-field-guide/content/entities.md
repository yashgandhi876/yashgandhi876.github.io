= Java thinks in objects. A database thinks in tables. Somebody has to translate. You could do that by hand, line by line. Or you hire a translator: Hibernate. You tell it once which class belongs to which table, and it writes the SQL.

## Three names that get mixed up

| Name | What it is | Compare |
|---|---|---|
| **JPA** (Jakarta Persistence) | a standard: which annotations and methods exist | the rules of the road |
| **Hibernate** | a program that does what the standard says | the car |
| **Spring Data JPA** | a layer on top, writes repositories for you | the chauffeur |

You write JPA annotations. Hibernate does the work. Spring Data saves you typing. All three are in `spring-boot-starter-data-jpa`.

The whole idea is called **ORM**, object-relational mapping.

## A class becomes a table

```run Your first entity
@Entity
class Book {
  @Id @GeneratedValue
  Long id;
  String title;
  int price;

  Book() {}                                      // Hibernate needs this one
  Book(String title, int price) { this.title = title; this.price = price; }
}

interface Books extends JpaRepository<Book, Long> {}

void save(Books books) {
  Book tea = books.save(new Book("Tea", 12));
  System.out.println("id is " + tea.id);
}
void read(Books books) {
  Book tea = books.findById(1L).orElseThrow();
  System.out.println(tea.title + " costs " + tea.price);
}
```

The green lines are the SQL that Hibernate sent. The boxes always show it, and you should also look at it in your own project (`spring.jpa.show-sql=true` while learning).

What is needed for an entity:

- `@Entity` on the class, and `@Id` on one field.
- A **constructor without parameters**. Hibernate first creates an empty object and then fills it. It may be `protected`.
- The class must not be `final`. Hibernate makes subclasses for [lazy loading](loading.html). That is also why a `record` can't be an entity.

`Book` becomes the table `book`, and `fullName` the column `full_name`. With `@Table(name = …)` and `@Column(name = …)` you can say it differently.

```run More about columns
enum Status { DRAFT, SOLD }

@Entity
@Table(name = "articles")
class Article {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) Long id;
  @Column(name = "headline", nullable = false, length = 100) String title;
  @Enumerated(EnumType.STRING) Status status = Status.DRAFT;
  @Embedded Size size;
  @Transient int notSaved;
}
@Embeddable
class Size {                               // two columns, no table of its own
  int width; int height;
  Size() {}
  Size(int width, int height) { this.width = width; this.height = height; }
}
interface Articles extends JpaRepository<Article, Long> {}

void demo(Articles articles) {
  Article a = new Article();
  a.title = "Hello";
  a.size = new Size(20, 30);
  articles.save(a);
}
```

! Always write `@Enumerated(EnumType.STRING)`. Without it Hibernate saves the **position**: 0, 1, 2. If somebody later adds a new value in the middle of the enum, all old rows suddenly mean something else.

## Where do ids come from?

@demo ids

| Strategy | How | Good to know |
|---|---|---|
| `SEQUENCE` | the database has a counter. Hibernate takes 50 numbers at once | can send many inserts together |
| `IDENTITY` | the database gives the number while inserting | each insert must go out immediately |
| `UUID` | Java makes a random long id | no counter needed, but bigger |

Look at the first example: "`select next value`" comes first, then the insert. Hibernate knows the id before the row exists. With `IDENTITY` (the article) there is only the insert.

> With PostgreSQL or Oracle take `SEQUENCE`. MySQL has no sequences, there you use `IDENTITY`.

## Repositories: an interface is enough

`JpaRepository<Book, Long>` means: a store for `Book`, whose id is a `Long`. You write no class. When the app starts, Spring Data makes an object for it, a [proxy](aop.html).

```run What you get for free
=== with books
void demo(Books books) {
  System.out.println(books.count());
  System.out.println(books.existsById(3L));
  books.deleteById(4L);
  System.out.println(books.findAll(Sort.by("title")).stream().map(b -> b.title).toList());
}
```

`=== with books` means: the classes `Author` and `Book` and a few rows are also there. The button "See the shared classes" at the top shows them.

Did you see that `deleteById` first reads the row? Hibernate wants to know the object, so that it can also handle what belongs to it.

```quiz Why does an entity need a constructor without parameters?
* Hibernate creates the object first, and fills the fields afterwards | Right. It can't guess what the parameters of another constructor mean.
- So that the id gets a value | The id comes from the database or a sequence.
- It is only an old habit | Without it you get an error as soon as a row is read.
```

## Who makes the tables?

`spring.jpa.hibernate.ddl-auto` decides what Hibernate does with the tables:

- `create-drop`, `update`: fine for trying things out.
- `validate` or `none`: for real systems.

In production, tables are changed by a tool such as **Flyway** or **Liquibase**. Each change is a small file with a number, stands in Git, and runs exactly once on each database. `update` never deletes or renames anything, and nobody can say afterwards what it did.

## equals and hashCode

Two objects for the same row: are they equal? If you put entities into a `Set`, this matters. A solid way: compare by id, and let the hash be constant for the class.

```show A safe way
@Override public boolean equals(Object o) {
  return this == o || (o instanceof Book b && id != null && id.equals(b.getId()));
}
@Override public int hashCode() { return Book.class.hashCode(); }
```

Why a constant? Before saving, the id is `null`, afterwards it is 1. If the hash came from the id, it would change, and the `HashSet` would never find the object again. And don't use Lombok's `@Data` on entities. It takes all fields, also the relations, and that can load everything or run in circles.

```task n1 | Make `Customer` an entity with a generated id, stored in the table `customers`, and the repository `Customers`.
hint: @Entity, @Table(name = "customers"), @Id @GeneratedValue Long id. Don't forget the empty constructor.
start:
class Customer {
  Long id;
  String name;
  Customer(String name) { this.name = name; }
}
sol:
@Entity
@Table(name = "customers")
class Customer {
  @Id @GeneratedValue Long id;
  String name;
  Customer() {}
  Customer(String name) { this.name = name; }
}
interface Customers extends JpaRepository<Customer, Long> {}
check:
void check(Customers c) { c.save(new Customer("Asha")); System.out.println(c.findById(1L).get().name); }
```

```task n2 | `Ticket` stores its priority as a number at the moment. Store it as a text, in the column `prio`.
hint: @Enumerated(EnumType.STRING) and @Column(name = "prio")
test: has EnumType\.STRING | It is still stored as a number.
start:
enum Priority { LOW, HIGH }
@Entity class Ticket {
  @Id @GeneratedValue Long id;
  Priority priority = Priority.HIGH;
}
interface Tickets extends JpaRepository<Ticket, Long> {}
sol:
enum Priority { LOW, HIGH }
@Entity class Ticket {
  @Id @GeneratedValue Long id;
  @Enumerated(EnumType.STRING) @Column(name = "prio") Priority priority = Priority.HIGH;
}
interface Tickets extends JpaRepository<Ticket, Long> {}
check:
void check(Tickets t) { t.save(new Ticket()); System.out.println(t.findById(1L).get().priority); }
```

?* What is the difference between JPA and Hibernate?
JPA is a specification: interfaces, annotations and the query language JPQL. Hibernate is an implementation of it and can do more than the standard asks. Spring Data JPA stands on top of both and creates repositories from interfaces.

?* What must an entity class have?
`@Entity`, an `@Id`, a constructor without parameters that is at least protected, and it must not be final. It is a normal class, not a record.

?* `CrudRepository`, `JpaRepository`: what is the difference?
`CrudRepository` has the basic methods. `ListCrudRepository` returns lists. `PagingAndSortingRepository` adds pages and sorting. `JpaRepository` contains all of this, plus JPA things such as `flush`, `saveAndFlush`, `getReferenceById` and deleting in one batch.

? Which id strategy do you choose, and why?
SEQUENCE where the database can do it, because Hibernate then knows ids beforehand and can send inserts in batches. IDENTITY switches off insert batching. UUIDs if ids are made outside of the database or must not be guessable; then better ones ordered by time.

? Why is `ddl-auto=update` a bad idea in production?
It only adds, it never removes or renames, it can lock big tables, and the change is written down nowhere. With Flyway or Liquibase, changes are reviewed, repeatable and the same everywhere.

? How do you write `equals` and `hashCode` for an entity?
By the business key if there is a real one that never changes, for example an ISBN. Otherwise by id, null-safe, with a constant hash code, so that the hash doesn't change when the entity is saved.

? What is an `@Embeddable`?
A small object without its own identity whose fields become columns in the table of the owner, for example an address or an amount with its currency. Since Hibernate 6 it can also be a record.

?+ How can inheritance be mapped?
Single table: all in one table with a type column, fast, but many empty columns. Joined: one table per class, clean, but joins. Table per class: complete tables, awkward for questions about the parent. `@MappedSuperclass` only shares fields, such as `createdAt`, and isn't an entity itself.

?+ When wouldn't you use Hibernate?
For heavy reports, big bulk jobs, or if you want to control each statement. Then plain SQL with `JdbcClient` or jOOQ is better. Both can live side by side in one app.
