Read this the evening before.
## The plan for a high-level round
```flow
Needs: 2 or 3 functions, what is left out, what matters most
Numbers: requests per second, storage, traffic
API: 2 to 4 calls
Data: which questions, which key, which store
Drawing: the simplest thing that works, one request walked through
Trouble spots: gone, slow, twice, ten times
Wrap up: what I gave up, what comes next
```
## The plan for a low-level round
```flow
Scope: which functions, which not
Nouns: classes, fields, enums
Verbs: who has the knowledge, does the work
Relations: is, owns, has, knows, uses
Interfaces: what will change?
Code: the main flow, running
Edges: full, empty, twice, at the same time
```
## Numbers
| | |
|---|---|
| A day | about 100,000 seconds |
| 1 million a day | about 12 per second |
| Busy time | 2 to 10 times the average |
| Memory, SSD, same building, other continent | 100 ns, 0.1 ms, 0.5 ms, 150 ms |
| 99.9% | 8.8 hours a year, 44 minutes a month |
| 62⁷ codes | 3.5 trillion |
| Working at the same time | requests per second × seconds each |
## If you hear this, think of that
| You hear | You think of |
|---|---|
| Read often, changes rarely | Cache, CDN, read copies |
| The user needn't wait | Queue and workers |
| Very many writes, one key | Sharding, wide-column store |
| Large files | Object storage, only the address in the database |
| Money, seats, stock | Transaction, condition when writing, unique key |
| May come twice | Idempotency key |
| Live, both directions | WebSocket |
| Live, only from the server | Server-sent events |
| Words with typing mistakes | Search engine |
| Near me | Map cells |
| “Surely not there” with little memory | Bloom filter |
| Stars with millions of followers | Work when reading, not when writing |
| One action over several services | Saga with compensations |
| A slow neighbour | Time limit, circuit breaker, separate pools |
## Choices and their price
| Choice | You win | You pay |
|---|---|---|
| Cache | Speed, less load | Old values |
| Read copies | More reading, a spare | Lag |
| Sharding | Size, more writing | No simple joins and transactions |
| Queue | Quick answer, smooth load | Later, perhaps twice |
| Microservices | Teams work alone | Network, more to run |
| Strong consistency | Always the newest value | Waiting, sometimes an error |
## Words in one line
- **Stateless**: any server can answer any request.
- **CAP**: when the network is cut, choose between consistent and available.
- **Quorum**: R + W > N means a read meets the newest write.
- **Consistent hashing**: a new machine moves only a small part of the keys.
- **Circuit breaker**: closed, open, half-open.
- **Backoff with jitter**: wait longer each time, plus a bit of chance.
- **p99**: 99 of 100 are faster.
- **SLI, SLO, SLA**: measured, goal, contract.
- **CQRS**: one model for writing, one for reading.
- **Event sourcing**: store what happened, calculate the state.
- **Hexagonal**: rules in the middle, tools outside, arrows point inwards.
- **Bounded context**: an area in which each word has one meaning.
- **Cohesion high, coupling low**: one wish, one class to change.
## Patterns by problem
| Problem | Pattern |
|---|---|
| The rule can be exchanged | Strategy |
| Allowed things depend on the state | State |
| Undo, store, repeat a wish | Command |
| Tell all who signed up | Observer |
| Pass on until somebody is responsible | Chain of responsibility |
| Which class to create? | Factory |
| Many optional values | Builder |
| A foreign shape | Adapter |
| Extras in any mix | Decorator |
| Control the access | Proxy |
| One door for many parts | Facade |
| Part and group look the same | Composite |
| Kinds × channels | Bridge |
## Sentences that help
~ “Before I draw: what matters more here, that it is always there or that it is always exact?”
~ “I'll start simple. At ten times the load this box would be full first, and then I would do this.”
~ “I choose A, because of this need. The price is B, and I can live with that here.”
