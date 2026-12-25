= Imagine a clerk with a desk. You ask for a file, the clerk gets it from the archive and puts it on the desk. If you ask again, it is still lying there. When you write something into it, the clerk sees it. In the evening all changed files go back to the archive. You never said "save". This desk is the **persistence context**.

Whoever understands this chapter understands Hibernate. Most strange effects have their cause here.

## The desk

Normally the desk exists as long as a transaction. In the boxes we use a `TransactionTemplate`: everything in its curly braces is one transaction.

```run Asked twice, read once
=== with books
void demo(Books books, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    Book a = books.findById(1L).get();
    Book b = books.findById(1L).get();
    System.out.println("same object: " + (a == b));
  });
}
```

One `select`, although we asked twice. And both variables point to the **same** object. For each row there is at most one object on the desk. People also call it the **first-level cache**.

## Changes save themselves

```run No save, and still an update
=== with books
@Service class PriceService {
  private final Books books;
  PriceService(Books books) { this.books = books; }

  @Transactional
  void raise(Long id, int by) {
    Book book = books.findById(id).orElseThrow();
    book.price = book.price + by;
    System.out.println("method ends");
  }                                            // no books.save(book)!
}
void demo(PriceService prices) { prices.raise(1L, 5); }
```

The `update` comes after "method ends". When Hibernate reads a row, it keeps a copy of the values, a **snapshot**. At the end it compares. What is different is written. That is called **dirty checking**.

> `save()` on an object that lies on the desk does nothing. You need it only for new objects.

@demo desk

## Four states

@demo states

| State | Meaning | How it gets there |
|---|---|---|
| **transient** (new) | a normal object, Hibernate doesn't know it | `new Book()` |
| **managed** | lies on the desk, changes are seen | `persist`, `find`, a query |
| **detached** | was on the desk, but the desk is gone | end of the transaction, `detach`, `clear` |
| **removed** | will be deleted at the end | `remove` |

The one that causes trouble is **detached**:

```run Outside of the transaction nobody watches
=== with books
void demo(Books books) {
  Book book = books.findById(1L).get();         // the desk exists only inside of findById
  book.price = 99;
  System.out.println("in the database: " + books.findById(1L).get().price);
}
```

The object looks the same. But there is no clerk any more who sees the change.

## persist and merge

- `persist(x)`: puts a **new** object on the desk. `x` itself is managed from now on.
- `merge(x)`: for a **detached** object. Hibernate loads the row, copies the values of `x` over, and returns **another** object. `x` itself stays detached.

```run merge gives back another object
=== with books
void demo(Books books, EntityManager em, TransactionTemplate tx) {
  Book old = books.findById(1L).get();          // detached
  old.price = 50;
  tx.executeWithoutResult(s -> {
    Book managed = em.merge(old);
    System.out.println("same object: " + (managed == old));
    old.price = 1;                              // nobody sees this
  });
  System.out.println(books.findById(1L).get().price);
}
```

`books.save(x)` decides by itself: no id yet means `persist`, otherwise `merge`. So always go on with what `save` **returns**.

! A `merge` copies **everything**. If a client sent only the title and the rest is `null`, you overwrite the rest with `null`. Better load the entity and change only what is meant.

## When does SQL go out?

Hibernate collects and sends as late as possible. This sending is called **flush**. It happens:

1. before the commit,
2. before a query, so that it sees your changes,
3. when you call `flush()`.

```run A query forces the changes out
=== with books
void demo(EntityManager em, TransactionTemplate tx) {
  tx.executeWithoutResult(s -> {
    em.persist(new Book("Fire", 9, null));
    System.out.println("persisted, but no insert yet");
    Long n = em.createQuery("select count(b) from Book b", Long.class).getSingleResult();
    System.out.println("books: " + n);
  });
}
```

Flush isn't commit. After a flush the rows are in the database, but only your transaction sees them. A rollback takes them back.

## A full desk is slow

If you load 100,000 rows in one transaction, all of them lie on the desk, each with its snapshot. Memory gets tight, and each flush compares all of them. For big jobs work in pieces: every 1,000 rows `flush()` and `clear()`.

For pure reading take `@Transactional(readOnly = true)`. Then Hibernate skips the comparison at the end.

```run readOnly doesn't write
=== with books
void demo(Books books, TransactionTemplate tx) {
  tx.setReadOnly(true);
  tx.executeWithoutResult(s -> {
    books.findById(1L).get().price = 1000;
  });
  System.out.println(books.findById(1L).get().price);
}
```

```quiz In a `@Transactional` method you load a book, change the title for a preview only, and return the text. What happens?
* The new title lands in the database | Right. The object was managed. Hibernate doesn't know that you only wanted a preview. Work with a copy or a DTO.
- Nothing, because `save` wasn't called | Dirty checking needs no `save`.
- An exception, because `save` is missing | There is no such check.
```

```task k1 | `rename` should work, but the change gets lost. Repair it **without** calling `save`.
hint: The object must be managed when you change it. What keeps the desk open for the whole method?
test: not \.save\( | It works without save.
start:
=== with books
@Service class Library {
  private final Books books;
  Library(Books books) { this.books = books; }

  void rename(Long id, String title) {
    Book book = books.findById(id).orElseThrow();
    book.title = title;
  }
}
sol:
=== with books
@Service class Library {
  private final Books books;
  Library(Books books) { this.books = books; }

  @Transactional
  void rename(Long id, String title) {
    Book book = books.findById(id).orElseThrow();
    book.title = title;
  }
}
check:
void check(Library l, Books b) { l.rename(2L, "Storm"); System.out.println(b.findById(2L).get().title); }
```

```task k2 | A client sends only a new price. This code overwrites title and author with nothing. Repair it: change only the price. Everything in one transaction.
hint: Load the book, set the price. No new Book, no save.
start:
=== with books
record PriceChange(Long id, int price) {}
@Service class Editor {
  private final Books books;
  Editor(Books books) { this.books = books; }

  void change(PriceChange in) {
    Book book = new Book();
    book.id = in.id();
    book.price = in.price();
    books.save(book);
  }
}
sol:
=== with books
record PriceChange(Long id, int price) {}
@Service class Editor {
  private final Books books;
  Editor(Books books) { this.books = books; }

  @Transactional
  void change(PriceChange in) {
    Book book = books.findById(in.id()).orElseThrow();
    book.price = in.price();
  }
}
check:
void check(Editor e, Books b) {
  e.change(new PriceChange(3L, 1));
  Book x = b.findById(3L).get();
  System.out.println(x.title + " " + x.price);
}
```

~ "The persistence context is Hibernate's workspace for one transaction. Each row is there at most once. At flush time Hibernate compares every managed entity with its snapshot and writes the differences. So managed entities need no save."

?* What is the persistence context?
The set of entities that Hibernate manages at the moment, normally for one transaction. It guarantees one object per row, works as first-level cache, and notices changes by dirty checking.

?* Which states can an entity have?
Transient (new, unknown to Hibernate), managed (in the persistence context, changes are tracked), detached (was managed, context is closed), and removed (marked for deletion).

?* What is dirty checking?
At flush Hibernate compares the current values of each managed entity with the snapshot from loading. If something is different, it makes an update. That is why changes are saved without calling `save`.

?* What is the difference between `persist`, `merge` and Spring Data's `save`?
`persist` makes a new object managed. `merge` copies a detached object into a managed one and returns that. `save` calls `persist` if the entity is new, that means without an id, and otherwise `merge`.

? What is the difference between flush and commit?
Flush sends the collected SQL to the database, inside the running transaction. Commit ends the transaction and makes everything final. After a flush a rollback is still possible.

? What does `getReferenceById` do?
It returns a stand-in (proxy) without asking the database. Good if you only need the reference, for example to set `book.author`. The row is only read when you use another field. If it doesn't exist, you get the exception at that moment.

? Why does `update` contain all columns, though only one has changed?
So Hibernate can prepare the statement once and use it again and again. With `@DynamicUpdate` it writes only the changed columns. That can pay off for very wide tables.

?+ What is the difference between first-level and second-level cache?
The first level is the persistence context: per transaction, always on. The second level is shared by the whole app, must be switched on, and needs a cache provider. It fits data that is read often and rarely changed.

?+ How do you import a million rows with JPA?
In pieces: switch on JDBC batches, persist, and every few hundred or thousand rows flush and clear. Ids from a sequence. Often it is wiser to use `JdbcTemplate` in batches or the import command of the database.
