= You plan a trip: flight, hotel, taxi. Three companies, three phone calls. The flight is booked, the hotel is booked, and then there is no taxi. You can't make the calls not have happened. But you can call the hotel and the airline again and cancel. That is a saga.

## Why a normal transaction doesn't help

Inside one database a transaction says: all or nothing (see the [SQL guide](../sql-field-guide/transactions.html)). But flight, hotel and taxi have three databases. No single one of them can take back what the others did.

## The strict way: two-phase commit

A coordinator first asks everybody: “**Can** you?” Each one prepares, locks what it needs and says yes. Then the coordinator says: “**Do it**.” If only one said no, all take it back.

It is exact, but everybody has to wait with locked data. If the coordinator dies between the two phases, they wait with the locks in their hands. So it is used inside databases and between a few systems in the same building, and rarely between services.

## The usual way: a saga

A saga is a row of small, normal transactions. Each step has a **compensation**, a step that puts it right again. If step 3 fails, you run the compensations of 2 and 1, backwards.

@demo saga

| Step | Compensation |
|---|---|
| Reserve the stock | Release the stock |
| Take the money | Pay it back |
| Book the parcel service | Cancel it |
| Send the email | “Sorry, your order was cancelled.” An email can't be taken back |

Put steps that can't be undone at the **end**. And remember: between the steps others can see a half-finished order. So give it an honest state, such as `PENDING`.

```problem saga | Run it, or roll it back | medium
Run the steps in order. The step called `bad` fails (it may be empty: then nothing fails). Return what happened: `do X` for each step that works, `fail X` for the one that doesn't, and then `undo X` for all finished steps, **the last one first**.
fn: List<String> run(List<String> steps, String bad)
test: ["stock", "pay", "ship"], "" => ["do stock", "do pay", "do ship"]
test: ["stock", "pay", "ship"], "ship" => ["do stock", "do pay", "fail ship", "undo pay", "undo stock"]
test: ["stock", "pay"], "stock" => ["fail stock"]
test: [], "" => []
hint: Push each finished step onto an ArrayDeque.
hint: When a step fails: pop until the stack is empty, then return.
after: The stack gives you the right order for free. In real life an undo can fail too, so it has to be repeated until it works, and twice must be harmless.
java:
List<String> run(List<String> steps, String bad) {
  List<String> log = new ArrayList<>();
  Deque<String> done = new ArrayDeque<>();
  for (String s : steps) {
    if (s.equals(bad)) {
      log.add("fail " + s);
      while (!done.isEmpty()) log.add("undo " + done.pop());
      return log;
    }
    log.add("do " + s);
    done.push(s);
  }
  return log;
}
```

## Conductor or dance?

| | Orchestration: a conductor | Choreography: a dance |
|---|---|---|
| Who decides | One service tells each one what to do | Each reacts to the events of others |
| You see the whole | In one place | Only if you put all services together |
| Coupling | The conductor knows all | Nobody knows all |
| Take it for | Many steps, with branches | Two or three simple steps |

```seq With a conductor: one service knows the plan. | The order service asks stock to reserve, then payment to charge. Payment refuses, so the order service tells stock to release and answers the customer.
who: Customer | Orders | Stock | Payments
Customer > Orders : buy
Orders ~> Customer : PENDING
Orders > Stock : reserve
Stock ~> Orders : ok
Orders > Payments : charge
Payments ~> Orders : card refused
note: Now backwards
Orders > Stock : release
Orders ~> Customer : CANCELLED
```

One trap is hidden in each step: “save in my database **and** send the message”. If the program dies in between, one of the two is missing. The answer is the transactional outbox, explained in the [Kafka guide](../kafka-field-guide/exactly.html).

## CQRS: writing and reading apart

Writing wants strict rules and small, clean tables. Reading wants everything ready on one plate. **CQRS** (command query responsibility segregation) separates them: one model for changes, another one for reading.

```sys Two models. The right side is built from the events of the left side. | Commands go to the write side with its own database. It sends events to a builder, which fills the read store. Queries read from there.
u 0,1 client App
w 1,0 app Write side / checks rules
wd 2,0 store Write store / clean tables
b 2,1 app Builder / listens
r 2,2 store Read store / ready to show
q 1,2 app Read side
u > w : change
u > q : show
w > wd
wd ~> b
b > r
q > r
```

You already know a small form of it: a read copy of the database, or a table with finished numbers for the start page. Go further only if reading and writing are really very different. The price: the read side is a moment behind, and there are two models to look after.

## Event sourcing: keep the story, not the result

A bank doesn't store “balance: 80”. It stores: +100, −50, +30. The balance is the sum. **Event sourcing** does this for everything: you store each thing that happened, for ever, and calculate the state from it.

```java The state is what the events add up to
record Event(String type, int amount) {}

int balance(List<Event> story) {
  int b = 0;
  for (Event e : story)
    b += switch (e.type()) {
      case "paid in" -> e.amount();
      case "taken out" -> -e.amount();
      default -> 0;
    };
  return b;
}

void main() {
  List<Event> story = List.of(new Event("opened", 0), new Event("paid in", 100),
      new Event("taken out", 50), new Event("paid in", 30));
  System.out.println("now: " + balance(story));
  System.out.println("after 3 events: " + balance(story.subList(0, 3)));
}
===
now: 80
after 3 events: 50
```

You win a complete history, and you can look at any moment of the past. You pay with more storage, with old event formats that you have to understand for ever, and with **snapshots**, so that you don't have to add up ten years each time. And if a user wants their data deleted, “for ever” becomes a problem.

! CQRS and event sourcing are often named together, but each works without the other. Most systems need neither. Name the problem first.

```quiz Money was taken, then the parcel service says no. In which order do you put it right?
- Release the stock, then pay back | Often it works too, but the safe rule is the reverse order, because later steps may build on earlier ones.
* Pay back, then release the stock | Backwards: the last finished step first. The failed step itself has nothing to undo.
- Delete the order | Then nobody knows that money is still missing.
```

?* What is the saga pattern?
One business action as a row of local transactions in several services. Each step has a compensation. If one fails, the finished ones are compensated in reverse order. It is not isolated: others can see the steps in between.

?* Saga or two-phase commit?
Two-phase commit is exact, but it locks and waits, and it blocks if the coordinator dies. A saga doesn't lock and survives failures, but has states in between and needs compensations. Between services I take a saga.

?* What is CQRS?
Separate models for writing and reading. The write side checks the rules, the read side holds data ready for the screens and is updated by events. Good when both sides are very different. It costs a second model and a small delay.

?* What is event sourcing?
Storing all events instead of the current state. The state is calculated from them. You get a full history, but old event formats, snapshots and deleting personal data need care.

? What is a compensation? Is it a rollback?
A new action that puts an old one right in the business sense, for example a refund. It isn't a rollback: the first action has happened and stays visible on the account.

? What do you do if a compensation fails?
Repeat it until it works, so it must be harmless to do twice. After many attempts a person has to look at it. The state of the saga is stored, so nothing is forgotten after a restart.

?+ How do you hide the half-finished state?
With honest states such as `PENDING`, and with reservations: stock is held, not sold; money is authorised first and only captured at the end.

?+ Which step do you put last?
The one that can't be undone, such as sending the parcel. Before it come the steps that are likely to fail, so that there is little to compensate.
