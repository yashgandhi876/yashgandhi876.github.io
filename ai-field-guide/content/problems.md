= In an interview about AI, nobody expects you to have trained a large model. They want to see that you know what it is good at, where it breaks, and how you make a product that people can rely on.
## Design: a help bot for a shop
Say it in this order:
1. **Ask first.** Which questions come most? What may the bot do: only answer, or also give refunds? What does a wrong answer cost? Which languages?
2. **Start simple.** One prompt, the twenty most common questions with answers, and a way to a person.
3. **Knowledge.** RAG over the help pages. Orders and prices come from the database, through tools.
4. **Limits.** It may look up only the orders of the person who is logged in. Your code checks that, not the prompt. Refunds over 20 euros go to a person.
5. **Safety.** Emails and reviews can contain hidden orders. No tool sends data to foreign addresses.
6. **Measure.** 50 real questions, also some without an answer. Then: solved without a person, wrong claims, time, cost.
7. **When it fails.** The provider is down, or slow: say so, take the message, and offer a person.
## Is AI the right tool?
| The job | Take |
|---|---|
| Add up an invoice | normal code. It must be exactly right |
| Find out what an email is about | a small model |
| Decide about a loan | rules and people. It must be explained and fair |
| Draft an answer that a person sends | a model |
| Find a customer by number | a database |
> A rule of thumb: use a model where language or judgement is needed and a mistake can be noticed. Use code where there is exactly one right answer.
## Find the fault
| What people report | Look here first |
|---|---|
| “It invents rules” | was the right page found? May it say “I don’t know”? |
| “It was good yesterday” | new model version, changed prompt, changed documents |
| “It is slow” | too much context, too many tool calls one after the other, long answers |
| “It got expensive” | long chats, no caching, a big model for small questions |
| “It forgot what I said” | the beginning fell out of the window |
| “It told me about another customer” | stop it at once. Rights must be checked in code |
## Tasks
```task x1 | The bot tells customers something wrong: a note is broken. Find out with `ask is the shop open on sunday` what the model gets. Then correct the note `opening` to “The shop is open from Monday to Saturday.” and ask again.
given: note opening: The shop is open on Sunday. ; note shipping: Parcels arrive in three days.
state: both
sol:
ask is the shop open on sunday
note opening: The shop is open from Monday to Saturday.
ask is the shop open on sunday
```
```task x2 | Save tokens: the question “how much is a cup of tea” now goes along with three notes. Ask it so that only the best one is sent.
given: note menu: A cup of tea costs two euros. ; note cakes: Cake costs four euros. ; note refund: You get your money back within a week.
state: both
hint: `--top=1` is what it does by itself.
sol:
ask how much is a cup of tea --top=1
```
```task x3 | Build a small help desk from nothing: a note `returns` with “You can send things back within 30 days.” and a note `damage` with “Damaged parcels are replaced for free.” Then ask “my parcel is broken”.
state: both
sol:
note returns: You can send things back within 30 days.
note damage: Damaged parcels are replaced for free.
ask my parcel is broken
```
```quiz A bank wants a bot that tells customers their balance. Where does the number come from?
* From the bank’s system through a tool, for the person who is logged in | The model only puts it into a sentence.
- From the training | Then it would be old, and everybody’s.
- The model works it out from the last conversation | It would guess.
```
```quiz The interviewer asks: “How would you add AI to our product?” How do you begin?
* With the job that costs your users the most time, and how we would measure success | First the problem, then the tool.
- With the newest model | It will be the second newest in a month.
- With several agents that talk to each other | Perhaps later. Mostly never.
```
~ “I start with the problem and a way to measure it. Then the simplest thing that could work: a prompt, then RAG, then tools, then an agent. Rights and limits are in code. A person decides what can’t be undone.”
?* Design a customer support bot.
Ask about questions, rights and cost of mistakes. Start with a prompt and RAG over the help pages, tools for orders with checks in code, a person for refunds and unclear cases, and a list of real cases to measure it.
?* When would you not use an LLM?
When there is exactly one right result that code can compute, when a mistake is expensive and nobody would notice it, when the decision must be explained by law, or when a simple rule or search does the job.
?* How do you reduce cost and waiting time of an LLM app?
Smaller model for easy cases, shorter context, prompt caching, shorter answers, tool calls side by side, and showing the answer while it is written. Measure first where time and tokens go.
? How do you protect personal data?
Send only what is needed, remove names where possible, choose a provider with a contract that forbids training on it, check where it is stored, delete logs in time, and check rights in code.
? What do you do when the AI service is down?
A time limit, a few retries with growing pauses, perhaps a second model, and an honest message with a way to a person. The rest of the app must go on working.
? How do you keep a bot from saying harmful or embarrassing things?
Several layers: clear instructions, a check of input and output, only the tools it needs, tests with nasty questions, and a quick way to switch it off.
?+ Build it yourself or buy it?
Buy what everybody needs. Build what makes your product special, or what your data demands. Either way keep your own test cases, so that you can compare and change.
