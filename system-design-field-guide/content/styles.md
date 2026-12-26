= One big shop has everything under one roof: one door, one till, one boss. A market hall has one roof too, but each stall has its own owner and its own counter. A street of small shops: each has its own door, its own till and its own opening hours. You can sell the same things in all three. The difference shows when you want to rebuild one of them.

## Five styles

@demo styles

| Style | In one sentence | You win | You pay |
|---|---|---|---|
| **Monolith** | One program, one database, one release | Simple to write, test and run | With many teams everybody stands in each other's way |
| **Modular monolith** | One program, but with strict inner walls | Simple to run, and clean borders | Discipline: nothing but your tools keeps the walls up |
| **Microservices** | Many small programs, each with its own data | Teams release alone, parts grow alone | Network, failures, data spread out, much more to run |
| **Event-driven** | Parts tell what has happened, others react | Loose coupling, easy to add one more listener | Harder to see what happens, and when |
| **Serverless** | You write functions, the cloud runs them when needed | No servers to look after, no cost when idle | Slow first call, time limits, tied to one provider |

These can be mixed. Many good systems are a modular monolith with three or four services beside it for special jobs.

## Why does everybody talk about microservices?

They solve a problem of **people**, more than a problem of computers. If 200 developers work on one program, each release needs an agreement of many teams. With services, each team decides alone.

The price is real. A call inside one program takes nanoseconds and never gets lost. Over the network it takes a million times longer and can fail halfway. A transaction over two tables was one line, now it is a [chapter of its own](steps.html).

```sys A shop as services, each with its own data. A monolith would be a single green box with a single blue one. | A gateway calls the order service, the stock service and the payment service. Each has its own database. Order and payment also exchange events.
g 0,1 edge Gateway
o 1,0 app Orders
s 1,1 app Stock
p 1,2 app Payments
od 2,0 store Orders data
sd 2,1 store Stock data
pd 2,2 store Payments data
g > o
g > s
g > p
o > od
s > sd
p > pd
```

! The worst of both worlds is the **distributed monolith**: many services that can only be released together, or that all read the same database. You pay for the network and win nothing.

## How do you choose?

Ask these questions, in this order:

1. **How many people** work on it? Up to about ten: one program.
2. Do you know **where the borders are**? In a new product they still move. Moving a border inside one program is an afternoon. Between services it is a month.
3. Does one part need something **completely different**: a hundred times more load, another language, special safety? Take out this one part.
4. Can your team **run** many services: automatic releases, logs, traces, somebody on duty? If not, learn this first.

> “Start with a monolith with clean modules, and take out a service when you have a reason you can name.” With this sentence you are nearly always right.

```sort style | What would you begin with?
Three friends build a first version for a booking app => Modular monolith | Few people, moving borders. Keep it in one piece.
200 developers in 20 teams wait for each other at each release => Microservices | This is the problem that they solve.
A small picture has to be made whenever somebody uploads a photo, a few times a day => Serverless | A short job, rarely needed. You pay only when it runs.
An online shop with eight developers => Modular monolith | One roof, clear stalls.
15 teams, and the video part needs 50 times more machines than the rest => Microservices | Different load and many teams: two good reasons.
```

## Where is the state?

Another way to see architecture: who remembers things? The best trick of the last twenty years is to keep the state in **few** places (databases, queues, object storage) and make everything else stateless. Then nearly every box can be stopped, copied and replaced at any time.

```quiz Your shop is a monolith with six developers. The search needs much more memory than the rest. What do you do?
- Split everything into 12 services | You solve one problem and get ten new ones.
* Take out only the search, and leave the rest as it is | One clear reason, one service. That is how good splits begin.
- Nothing, a monolith can't be scaled | It can: run several copies. But then each of them needs the memory for the search.
```

?* Monolith or microservices?
For a small team or a new product a monolith with clean modules: simple, quick, and borders can still move. Microservices when many teams block each other or parts need very different scaling, and when the team can run them. I'd take out one service at a time, each with a reason.

?* What are the disadvantages of microservices?
Network calls are slow and fail, data is spread out so there are no simple transactions and joins, testing and finding errors is harder, and there is much more to run and watch.

?* What is a modular monolith?
One program, released as one piece, but divided into modules with clear borders. A module may use another only through its public interface, never its tables. If needed, a module can later become a service.

? What is a distributed monolith?
Services that depend on each other so much that they must be released together, often because they share a database. All the costs of services, and none of the benefits.

? When is serverless a good idea?
For short jobs that come rarely or in waves: files to convert, webhooks, nightly tasks. Not for long jobs, for constant high load, or when the slow first call (cold start) hurts.

? Can a monolith be scaled?
Yes. If it is stateless you run many copies behind a load balancer. The limit is that every copy carries everything, and that all share one database.

?+ How small should a microservice be?
One team can own it, and it can be released alone. If two services always change together, they belong together. The number of lines doesn't matter.

?+ What is Conway's law?
Systems come to look like the organisation that builds them. Three teams build three parts. So cut the teams and the services along the same lines.
