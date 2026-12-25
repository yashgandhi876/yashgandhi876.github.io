= You are asked something huge, such as “design a food delivery app”. Nobody expects you to build it in 45 minutes. They want to see how you make a big, unclear thing small and clear.
Details such as caches, queues and databases are in their own guides. Here you learn how to **run the conversation**. Freshers often skip this round or get a light version of it.
## The shape of the talk
@fig designtime
## Ask first, draw later
The question is unclear on purpose. Three kinds of questions make it clear.
- **What must it do?** “Should I cover ordering only, or also live tracking of the rider?”
- **How big is it?** “Are we talking about a thousand orders a day or a million?”
- **What matters most?** “If something breaks, is it worse to show an old menu or to lose an order?”
The third is the one people forget, and it guides every later choice. An old menu is annoying. A lost order is money and trust.
## How the first minutes sound
```talk
They: Design a food delivery app.
You: That is a big one, so let me make it smaller. Shall I cover ordering food, and leave out live tracking and reviews?
Why: Nobody can design everything. You choose the heart of it and say what you leave out.
They: Yes, ordering only.
You: How many orders a day should I think of?
They: About ten thousand.
You: Most of them will come at lunch and dinner, so a busy minute may have fifty or more. That is not huge. I will start simple.
Why: You turn a big number into one that you can picture, and use it to decide.
You: What is worse, showing an old menu or losing an order?
They: Losing an order.
You: Then I will save each order before I do anything else with it. Let me draw that part first.
Why: Their answer has just made your first design choice for you.
```
## Every choice has a price
A design round is a chain of choices. For each one, say three things: what you pick, why, and what it costs you.

```compare
I will use a cache because it improves performance.
Menus are read all day and change rarely, so I will keep a copy in a cache, a place for quick reading. The cost is that a price change may show up a minute late, so I check the price again when the order is placed.
```
> The words “it depends” are only half an answer. Finish the sentence: “It depends on how often the menu changes. If that is rare, I would...”
## Follow one request
When you have boxes on the board, take one order and walk it through. “The customer taps Order. This service saves it. Then the restaurant is told.” You will find missing pieces on your own, and the interviewer can follow you.
@fig food
## Let them steer
If the interviewer asks about one box, go there. They often have a part that they want to hear about. When you finish a piece, offer two directions: “I can go deeper into payments, or talk about what happens when a service is down. Which is more useful?”

## What is your next move?

```quiz “Design a URL shortener.” You know this one well. How do you begin?
* Ask how many links, how long they must live, and whether clicks are counted | Even for a known problem, the answers change the design.
- Draw the full design that you studied | It may answer a different question from the one they have in mind.
- Start with the database tables | Too early. You do not know yet what you must store.
```

```quiz They ask, “What if this database goes down?”
- “It will not go down, it is in the cloud.” | Everything goes down sometimes.
- “I will add more servers.” | More copies of the app do not help if they all need the same database.
* “Orders would stop. I would keep a second copy ready to take over. A few seconds of orders could be at risk, so let me look at that.” | What happens, the fix, and what the fix does not cover.
```

?* How do you start when the requirement is not clear?
**What they want to know:** Will you build the wrong thing?
**How to answer:** Who uses it, the two or three things it must do, how big it is, and what must never go wrong. Then repeat it back in one sentence.
**Avoid:** Assuming, without saying that you assumed.
?* Why did you choose this over the other option?
**What they want to know:** Is it a decision or a habit?
**How to answer:** Name both options, the need that decides between them, and what you give up.
**Avoid:** “It is the industry standard.”
?+ What is the weakest part of your design?
**What they want to know:** Can you judge your own work?
**How to answer:** Point to it before they do. “Every order goes through this one service. If it is slow, everything is slow. I would fix that next.”
**Avoid:** “I think it is fine.”
? How would you build a first version in two weeks?
**What they want to know:** Can you make it small?
**How to answer:** Keep the one path that gives value, drop the rest, and say what you would watch to decide what comes next.
**Avoid:** The same design with more people.
?+ How would you know it is healthy after release?
**What they want to know:** Have you looked after a live system?
**How to answer:** A few signs that a user would feel: how long an order takes, how many fail, and how many wait. Then who gets told.
**Avoid:** Naming a monitoring tool and stopping there.

## You are ready when you can
```can
Ask about features, size and what matters most before I draw
Say the reason and the cost for each choice
Walk one request through my drawing
```
