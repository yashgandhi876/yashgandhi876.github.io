= Your phone has a charging port with a standard shape. Any charger fits. The phone doesn't know who made it. A good service is built like this: the important part is in the middle, and the outside world is plugged in through sockets.

## Layers: the classic

Most programs have three layers: **entrance** (HTTP, messages), **rules** (what the business wants) and **storage** (database). Each layer only calls the one below. How this looks in code is shown in the [Node.js](../node-field-guide/api.html) and [Spring Boot](../spring-boot-field-guide/layers.html) guides.

It is simple and enough for many programs. But look at the arrows: the rules depend on the storage. If you change the database, you touch the rules. If you want to test the rules, you need a database.

## Turn one arrow around: ports and adapters

```sys Hexagonal architecture. The two ports belong to the rules, so nothing in the middle depends on anything outside. | Web and queue adapters call the rules. The rules use two ports, a store and a messenger. A Postgres adapter and an email adapter implement them.
web 0,0 edge Web / adapter
job 0,1 edge Queue / adapter
core 1,0 app The rules / know nobody
p1 2,0 iface Orders | | save(order), find(id)
p2 2,1 iface Messenger | | tell(who, text)
pg 3,0 store Postgres / adapter
em 3,1 out Email / adapter
web > core
job > core
core uses p1
core uses p2
pg implements p1
em implements p2
```

The rules say **what they need**: “somebody who can store orders”. That is a **port**, an interface that belongs to the rules. Outside, an **adapter** fulfils it: with PostgreSQL, with a file, or in a test with a simple map.

This is called **hexagonal architecture** or ports and adapters. **Clean architecture** and **onion architecture** say the same with rings instead of a hexagon. One sentence covers all three:

> **Dependencies point inwards.** The rules don't know the web, the database or the framework. These know the rules.

```java The rules in the middle, plugged together at the edge
interface Orders { void save(String id, int total); int total(String id); }      // port
interface Messenger { void tell(String who, String text); }                      // port

class Checkout {                                                                 // the rules
  private final Orders orders;
  private final Messenger messenger;
  Checkout(Orders orders, Messenger messenger) { this.orders = orders; this.messenger = messenger; }
  void buy(String id, String who, int price) {
    int total = price >= 500 ? price : price + 40;     // free delivery from 500 on
    orders.save(id, total);
    messenger.tell(who, "Order " + id + ": " + total);
  }
}

class InMemory implements Orders {                                               // adapter
  private final Map<String, Integer> map = new HashMap<>();
  public void save(String id, int total) { map.put(id, total); }
  public int total(String id) { return map.get(id); }
}

void main() {
  Orders orders = new InMemory();
  Checkout checkout = new Checkout(orders, (who, text) -> System.out.println("to " + who + ": " + text));
  checkout.buy("A1", "Rhea", 300);
  checkout.buy("A2", "Amit", 500);
  System.out.println(orders.total("A1") + orders.total("A2"));
}
===
to Rhea: Order A1: 340
to Amit: Order A2: 500
840
```

No web server, no database, no mail server. The rule “free delivery from 500 on” is tested in a millisecond.

! For a small program that only stores and shows data, this is too much. If there are hardly any rules, there is nothing to protect. Take plain layers.

```sort ring | Where does it belong?
“A student pays 10% less.” => The rules | It would be true even without computers.
Turn the JSON of a request into an `Order` => An adapter | It knows the web.
The SQL to store an order => An adapter | It knows the database.
The interface `Orders` with `save` and `find` => A port | It says what the rules need, without saying how.
“An order can't be cancelled after it was sent.” => The rules | A rule of the business.
The class that calls the payment provider => An adapter | It knows a certain provider. Tomorrow it may be another one.
```

## Cut by layer or by feature?

Many projects have folders such as `controllers`, `services`, `repositories`. For one change you then open all three. Cutting by **feature** is often nicer: `orders/`, `payments/`, `menu/`, each with everything it needs. You can see from the folders what the program **does**, and a feature can later move out as a service.

## Write down why: ADR

In a year somebody asks: “Why on earth did they take MongoDB?” An **architecture decision record** answers it on one page.

```show docs/adr/0007-orders-in-postgres.md
# 7. Orders are stored in PostgreSQL
Status: accepted, 3 March 2026

Context: Orders, lines and payments must change together.
         About 50 writes per second, 200 in five years.
Options: PostgreSQL, MongoDB, DynamoDB.
Decision: PostgreSQL.
Why:     Transactions over several tables, and the team knows it.
Price:   We have to run the failover ourselves.
         Over about 5,000 writes per second we must think again.
```

The most important parts are the **context** and the **price**. If the context changes, everybody can see that the decision may be opened again. Old records are never rewritten. A new one replaces them.

## Drawings that people understand

The **C4 model** gives you four zoom levels: context (the system and its neighbours), containers (programs and databases), components (the parts in one program) and code. Hardly anybody needs the last one. For each drawing: a title, one zoom level only, a word on every arrow, and a legend.

```quiz The business rules call `new PostgresOrders()` directly. What is the real trouble?
* The rules now depend on a tool. They can't be tested or moved without a database | Let them ask for an `Orders` interface and give them the real thing from outside.
- `new` is slow | It takes nanoseconds.
- Postgres is the wrong database | It may be perfect. The point is who knows whom.
```

?* What is hexagonal architecture?
The business rules are in the middle and define interfaces for what they need: ports. Web, database and other systems are adapters outside that fulfil or use these ports. So dependencies point inwards, and the rules can be tested without anything else.

?* What is clean architecture?
Rings, with the business rules in the centre and frameworks and databases outside. Code may only depend on things further inside. It is the same idea as ports and adapters.

? What is wrong with classic layers?
Nothing, for many programs. But the rules depend on the storage, so tests need a database and a change below is felt above. Turning this dependency around with an interface fixes it.

? What is an ADR?
A short text about one decision: the situation, the options, what we chose, why, and what it costs. It lies next to the code. Later everybody can see why, and if the reasons still hold.

? Folders by layer or by feature?
By feature, when the program grows: what changes together lies together, and the borders are visible. Inside a feature there can still be layers.

?+ Isn't this too many interfaces?
It can be. I put an interface where something from outside is plugged in, or where there are really two implementations. An interface with one implementation inside the rules is usually noise.

?+ How do you make sure that nobody breaks the borders?
With a test that checks who imports whom, for example ArchUnit in Java, or with separate build modules. A rule that nobody checks lasts for about three months.
