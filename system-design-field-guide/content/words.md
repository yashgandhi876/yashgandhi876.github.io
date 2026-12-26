= In a play each actor has a role, knows certain things and does certain things. The director doesn't ask one actor to play everybody. Low-level design is casting: who is on the stage, what does each one know, and who does what?

## Nouns and verbs

Read the task and mark two things. **Nouns** may become classes or fields. **Verbs** may become methods.

@demo story

Then clean up. Not each noun is a class:

- Does it have a life of its own, with rules? → a **class**: `Loan`, `Member`.
- Is it only a value of something? → a **field**: the title of a book.
- Is it one of a fixed list? → an **enum**: `FREE`, `LENT`, `LOST`.
- Is it outside of the program? → leave it out: the librarian, the building.

## Who does it?

The most important question for each verb: **who knows what is needed for it?** That one should do it. “Is this loan overdue?” The loan knows its due date. So `loan.isOverdue(today)`, and not a `LibraryManager` that takes the date out of the loan and compares it.

> Give the work to the one who has the knowledge. If you follow only one rule in this part, take this one.

## How objects know each other

| Relation | Means | Drawn as | Example |
|---|---|---|---|
| **is a** (inheritance) | a kind of | line with an open triangle | `Car` is a `Vehicle` |
| **owns** (composition) | part of it, ends with it | filled diamond | An `Order` owns its `Line`s |
| **has** (aggregation) | belongs to it, but can live without it | open diamond | A `Team` has `Player`s |
| **knows** (association) | keeps a link to it | plain arrow | A `Loan` knows its `Member` |
| **uses** (dependency) | needs it for a moment | dashed arrow | `Checkout` uses a `Clock` |

```sys A small library as a class diagram. | A Library has Books. A Book owns Copies. A Loan knows a Copy and a Member. The Copy has a status.
lib 0,0 class Library | books, members | lend(copy, member), giveBack(copy)
book 1,0 class Book | isbn, title | freeCopy()
copy 2,0 class Copy | number, status
mem 0,1 class Member | name, loans | mayBorrow()
loan 1,1 class Loan | copy, member, due | isOverdue(today)
lib has book
book owns copy
lib has mem
loan knows mem
loan knows copy
```

Notice `Book` and `Copy`. The library has one **book** “Emma”, but five **copies** of it on the shelf. You lend a copy, not a book. Interviewers love this trap. It also exists elsewhere: a **film** and a **show** at 8 pm, a **flight number** and the flight **on Tuesday**, a **product** and one **piece** with a serial number.

```sort rel | Which relation is it?
An `Invoice` and its `InvoiceLine`s => owns | Without the invoice the lines make no sense.
A `Playlist` and its `Song`s => has | The songs are still there if you delete the list.
`Truck` and `Vehicle` => is a | A truck can stand wherever a vehicle is expected.
`Ticket` and the `Spot` on which the car stands => knows | The ticket remembers the spot. Neither is part of the other.
A `Report` gets a `Printer` only while printing => uses | It doesn't keep the printer.
```

## Draw the difficult flow

Class diagrams show who is there. A **sequence diagram** shows what happens, in which order. Draw one for the most important action, and you find missing methods at once.

```seq Lending a book. Two checks, then one change. | The desk asks the library to lend. The library asks the member if they may borrow, asks the book for a free copy, creates a loan, and returns it.
who: Desk | Library | Member | Book
Desk > Library : lend("Emma", Rhea)
Library > Member : mayBorrow()?
Member ~> Library : yes, 2 of 5
Library > Book : freeCopy()
Book ~> Library : copy 3
Library > Library : new Loan, copy is LENT
Library ~> Desk : loan, due in 14 days
```

## A plan for the LLD round

```order lldplan | You have 60 minutes for “design a library”. What comes first, what comes later?
Ask which functions are wanted, and say what you leave out | Lending and giving back yes, buying books no.
List the classes with their most important fields | Nouns first. Two minutes, no code.
Decide who does what, and draw the relations | Here the design is made.
Write the interfaces and methods without a body | The interviewer can still correct you cheaply.
Write the most important flow so that it runs | Rather one thing complete than five half done.
Show it with a small `main`, also a case that fails | Now you have proof.
Say what you would add next, and where it fits in | Fines, reservations, several branches: this shows that it can grow.
```

! In a **machine coding** round (often 90 minutes) running code counts. Keep everything in memory, no web and no database, unless they ask for it. In an LLD talk the structure counts, and code only for the interesting parts.

## Try it: the smallest library

```problem library | Lend and give back | medium
Finish `Library`. `add(title)` adds one copy. `lend(title, who)` returns `ok`, or `none left`, or `limit` if this person already has 2 books. Check the limit first. `giveBack(title, who)` returns `ok`, or `unknown` if this person doesn't have the book.
cls: Library
op: Library()
op: void add(String title)
op: String lend(String title, String who)
op: String giveBack(String title, String who)
test: Library(); add("Emma"); lend("Emma", "rhea"); lend("Emma", "amit"); giveBack("Emma", "rhea"); lend("Emma", "amit") => ["ok", "none left", "ok", "ok"]
test: Library(); add("A"); add("B"); add("C"); lend("A", "rhea"); lend("B", "rhea"); lend("C", "rhea") => ["ok", "ok", "limit"]
test: Library(); giveBack("Emma", "rhea"); add("Emma"); lend("Emma", "amit"); giveBack("Emma", "rhea") => ["unknown", "ok", "unknown"]
test: Library(); add("A"); add("A"); lend("A", "x"); lend("A", "y"); lend("A", "z") => ["ok", "ok", "none left"]
hint: Two maps: free copies per title, and the list of titles per person.
hint: getOrDefault(title, 0) saves you from null.
hint: List.remove(Object) returns false if it wasn't in there.
after: Two maps are enough here. With due dates and copy numbers, a class Loan would take over from the second map.
java:
class Library {
  private static final int LIMIT = 2;
  private final Map<String, Integer> free = new HashMap<>();
  private final Map<String, List<String>> lent = new HashMap<>();
  Library() {}
  void add(String title) { free.merge(title, 1, Integer::sum); }
  String lend(String title, String who) {
    List<String> mine = lent.computeIfAbsent(who, k -> new ArrayList<>());
    if (mine.size() >= LIMIT) return "limit";
    if (free.getOrDefault(title, 0) == 0) return "none left";
    free.merge(title, -1, Integer::sum);
    mine.add(title);
    return "ok";
  }
  String giveBack(String title, String who) {
    List<String> mine = lent.getOrDefault(who, new ArrayList<>());
    if (!mine.remove(title)) return "unknown";
    free.merge(title, 1, Integer::sum);
    return "ok";
  }
}
```

?* How do you go from requirements to classes?
I mark nouns and verbs. Nouns with their own life become classes, simple values become fields, fixed lists become enums. For each verb I ask who has the knowledge for it, and put the method there. Then I draw the relations and play through the main flow.

?* What is the difference between association, aggregation and composition?
Association: one knows the other. Aggregation: a whole with parts that can live alone, such as a team and players. Composition: the parts belong only to the whole and end with it, such as an order and its lines.

?* How do you use your time in a low-level design round?
About ten minutes for questions and scope, ten for classes and relations, most of the time for the main flow as running code, and the last minutes for a demo and for what I would add next.

? Class diagram or sequence diagram?
The class diagram shows who exists and who knows whom. The sequence diagram shows one flow over time. I draw the classes first and then one sequence for the most difficult action, to test the classes.

? What is the difference between a class and an object in a design such as a cinema?
`Movie` is the film. `Show` is the film on Friday at 8 in hall 2. Seats are sold for a show and not for a movie. If I mix up the two, the same seat can be sold only once for ever.

? When is something an enum and not a class?
If the values are a fixed list that is known when I write the code, such as a status. If each value has a lot of behaviour of its own, or new ones often come, I take an interface with classes.

?+ Your design has a class called `Manager`. Good or bad?
A warning sign. Such a class often knows everything, and the others are only data. I ask for each method if one of the other classes knows enough to do it itself.

?+ Do you need setters for all fields?
No. A setter lets everybody change the object in any way. Methods with a meaning, such as `cancel()` or `giveBack()`, keep the rules in one place.
