= Think of a map app. Zoomed out, you see the city: districts and the roads between them. Zoom in, and you see one building with its floors. Zoom in once more, and you see one room with its doors and tables. Design works the same way. **Architecture** is the city plan, **high-level design** is the building, **low-level design** is the room.

## One example, three levels

Your college canteen wants an app to order lunch. Three people could each “design” it, and all three would be right.

@demo zoom

| | Architecture | High-level design (HLD) | Low-level design (LLD) |
|---|---|---|---|
| Asks | Which big rules do we follow everywhere? | Which parts are there, and how do they talk? | How is one part built inside? |
| Shows | Styles, borders, standards | Boxes and arrows: services, databases, queues | Classes, methods, tables, states |
| Typical sentence | “One program, split into clean modules. Each module owns its data.” | “Orders go into a queue, so the kitchen screen may be slow.” | “An `Order` has a list of `Line`s and knows its own total.” |
| Hard to change later? | Very | Quite | Not so much |

People don't agree on where one level ends and the next begins. Some call the first two together “architecture”. That is fine. What matters is that you know which question you are answering.

> A useful definition of architecture: the decisions that are expensive to change later. The colour of a button is not one. The choice to have twenty separate services is.

## What the canteen looks like as a high-level design

```sys The canteen app, high level. Boxes are parts, arrows are who asks whom. | A phone asks the order app over HTTPS. The order app writes to a database and puts a message in a queue. The kitchen screen reads from the queue.
phone 0,0 client Phone / the student
app 1,0 app Order app / takes orders
db 2,0 store Database / menu and orders
q 1,1 queue Queue / new orders
kitchen 2,1 app Kitchen screen / what to cook
phone > app : HTTPS
app > db : save
app ~> q : new order
q ~> kitchen
```

You can read the most important ideas from this one drawing. The student gets an answer as soon as the order is saved. The kitchen screen gets it a moment later. If the kitchen screen is broken, students can still order.

In this guide the colours always mean the same: orange stands at the entrance, green does the work, blue keeps data, pink holds messages that wait. A dashed arrow means: “sent, and nobody waits for the answer”.

## The same app as a low-level design

```sys The inside of the order app. The filled diamond means “is made of”, the open triangle means “is a kind of”. | An Order is made of Lines. A Line knows a Dish. Order uses the interface Discount, which StudentDiscount implements.
order 0,0 class Order | lines, status | total(), cancel()
line 1,0 class Line | dish, count | price()
dish 2,0 class Dish | name, price
disc 0,1 iface Discount | | apply(total)
stud 1,1 class StudentDiscount | percent | apply(total)
order owns line
line knows dish
order uses disc
stud implements disc
```

Here you see who is responsible for what. The order adds up its own total. A new discount is a new class, and nothing else has to change.

## Which one comes first?

Usually you go from the outside to the inside: needs, then parts, then classes. But it is no one-way street. If you find out in the details that two parts have to talk to each other a hundred times per order, go back up and make them one part.

```sort level | Which level does each sentence belong to?
We use one database for each service. => Architecture | It is a rule for the whole system, and expensive to change.
Photos go to object storage, and a CDN stands in front of it. => High-level design | Parts and the way between them.
`Ticket` has the states free, held and sold. => Low-level design | The inside of one part.
Payments are sent through a queue to the invoice service. => High-level design | Two parts and how they talk.
The method `park()` throws an error if no spot fits. => Low-level design | One method of one class.
Teams may only use each other's data through an API. => Architecture | A rule that everybody follows.
```

## What an interviewer wants to see

- In a **high-level round** you get a wish, such as “design a chat app”. They want to see how you make it smaller, which parts you choose, and what you give up for it.
- In a **low-level round** you get something like “design a parking lot”. They want clean classes, clear responsibilities, and often running code in 60 to 90 minutes.
- Architecture questions come up in talks about your own project: “Why did you split it into services?”

How to run the conversation itself is in the [Interview Tips guide](../interview-tips/design.html). This guide gives you the things to say.

```quiz An interviewer says: “Design the classes for a chess game.” What is asked for?
- High-level design | That would be “design a site where a million people play chess”.
- Architecture | One small program needs no big rules for many teams.
* Low-level design | They want pieces, a board, moves and rules as classes. Servers and databases are not the point.
```

?* What is the difference between HLD and LLD?
HLD shows the parts of a system and how they talk: services, databases, queues. LLD shows the inside of one part: classes, methods, tables and states. HLD answers “what are the pieces”, LLD answers “how is this piece built”.

?* What is software architecture?
The big decisions that everybody has to follow and that are expensive to change: how the system is cut, who owns which data, how the parts may talk to each other. A good architecture makes the next change easy.

? Who writes the HLD and who the LLD?
Often a senior engineer or architect makes the HLD together with the team, and the developers of a part make its LLD. In small teams the same people do both. It should be written before the expensive part of the work begins.

? What belongs into an HLD document?
The goal and what is left out, the needs with numbers, a drawing of the parts, the main flows, the data and where it lives, the choices with their reasons, what can go wrong, and the open questions.

? What belongs into an LLD document?
Class and sequence diagrams for the difficult parts, tables with their keys, the exact API with its errors, the states of important objects, and special cases such as two people at the same time.

?+ Do we still need this if we work in an agile way?
Yes, but smaller and more often. Decide early what is expensive to change, and leave the rest open until you know more. One page and a drawing are often enough.
