= **Pub/Sub** is a loudspeaker: who is in the hall hears it, who just went out doesn't. A **stream** is a notice board with numbered notes: who comes later can read everything from where they stopped.
## Pub/Sub: say it now
```redis Two listeners and a loudspeaker
A> SUBSCRIBE news
B> PSUBSCRIBE n*
C> PUBLISH news "tea is ready"
C> PUBLISH sport "nobody hears this"
```
`PUBLISH` tells how many heard it. Nothing is stored. If a listener is away for one second, this second is lost for it.
Good for “the cache key changed” or “someone is typing”. Not for orders.
## Stream: a list that remembers
Each entry gets a number, made of the time in milliseconds and a counter, and has fields like a small hash. With `*` Redis makes the number. In these examples we give simple numbers ourselves.
```redis Write and read
XADD orders 1-0 tea masala cups 2
XADD orders 2-0 tea green cups 1
XLEN orders
XRANGE orders - +
XREAD COUNT 10 STREAMS orders 1-0
```
`XREAD … 1-0` means: everything **after** 1-0. So each reader remembers how far it has come. Reading doesn't remove anything.
## Consumer groups: share the work
Several workers form a **group**. Each entry goes to only one of them. Redis remembers who has which, until the worker says `XACK`: done.
```redis Two workers, one group
XADD orders 1-0 tea masala
XADD orders 2-0 tea green
XGROUP CREATE orders kitchen 0
XREADGROUP GROUP kitchen asha COUNT 1 STREAMS orders >
XREADGROUP GROUP kitchen ben COUNT 1 STREAMS orders >
XACK orders kitchen 1-0
XPENDING orders kitchen
```
`>` means “only what nobody has got yet”. `XPENDING` shows what was handed out, but is not done.
@demo group
## If a worker dies
Its entries stay in the list of open work (**PEL**, pending entries list). Another worker takes them over when they have been lying there too long.
```redis Ben is gone, Asha takes over
XADD orders 1-0 tea masala
XGROUP CREATE orders kitchen 0
XREADGROUP GROUP kitchen ben STREAMS orders >
sleep 60
XAUTOCLAIM orders kitchen asha 30000 0
XPENDING orders kitchen
```
So each entry is worked on **at least once**. It can happen twice: Ben had finished, but died just before `XACK`. That is why the work must be safe to repeat (**idempotent**).
## Which one for what?
| | List | Pub/Sub | Stream |
|---|---|---|---|
| Stored? | until it is taken | no | until you cut it |
| Several readers get the same | no | yes | yes, one group each |
| Share the work | yes | no | yes, within a group |
| Confirm | build it yourself | no | `XACK` |
| Read again from the start | no | no | yes |
A stream grows forever. Cut it when you write: `XADD orders MAXLEN ~ 100000 * …`. The `~` means “about”, and is much cheaper.
## And Kafka?
A stream has the same ideas as Kafka: a log, groups, a position. But it lies in memory and on **one** server. For millions of events per second, for weeks of history or for many partitions, take [Kafka](/kafka-field-guide/). If you already have Redis and the amounts are moderate, a stream saves you a whole system.
```task q1 | Make the group `mail` for the stream `signups`. It should get **all** entries, also the old ones. Then let the worker `w1` fetch up to 10 new ones.
hint: 0 is the beginning. > means: not handed out yet.
given: XADD signups 1-0 user asha ; XADD signups 2-0 user ben
other: XADD signups 5-0 user dev
state: both
then: XPENDING signups mail
sol:
XGROUP CREATE signups mail 0
XREADGROUP GROUP mail w1 COUNT 10 STREAMS signups >
```
```task q2 | The worker has finished the entries `1-0` and `2-0` of the stream `signups`. Tell the group `mail`.
hint: ACK stands for acknowledge.
given: XADD signups 1-0 user a ; XADD signups 2-0 user b ; XADD signups 3-0 user c ; XGROUP CREATE signups mail 0 ; XREADGROUP GROUP mail w1 STREAMS signups >
then: XPENDING signups mail
sol:
XACK signups mail 1-0 2-0
```
```quiz An order service sends “order made” with PUBLISH. The mail service is just being restarted. What happens to the message?
* It is lost for the mail service | Pub/Sub stores nothing. Use a stream with a group.
- It waits until the service is back | That is what a stream does.
- PUBLISH gives an error | It says 0: nobody was listening. That is not an error.
```
?* What is the difference between Pub/Sub and Streams?
Pub/Sub sends to those who listen right now, and stores nothing. A stream keeps the entries, has groups that share the work, and confirms.
?* What is a consumer group?
Some workers that share a stream. Each entry goes to one of them, stays open until `XACK`, and can be taken over if a worker dies.
?* Does a stream deliver exactly once?
No, at least once. The receiver must be able to bear a repeat, for example with a set of numbers it has already done.
? What is the PEL?
The list of entries that were handed out but not confirmed. `XPENDING` shows it, `XAUTOCLAIM` takes old ones over.
? How do you stop a stream from growing forever?
`MAXLEN` or `MINID` when adding, or `XTRIM`. The `~` allows a little more and is faster.
? When do you take Kafka instead?
With very high amounts, long storage, many partitions, or many teams that read the same events.
? What does `$` mean when you make a group?
Only entries that come from now on. `0` means from the beginning.
?+ What is sharded Pub/Sub?
In a cluster, a normal `PUBLISH` goes to all servers. `SPUBLISH` (since Redis 7) stays in the part of the cluster that owns the channel. That saves traffic.
