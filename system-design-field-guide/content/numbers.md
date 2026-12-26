= You plan food for a wedding. You don't count grains of rice. You say: 300 guests, about 150 grams each, so 45 kilos, let's buy 50. Rough numbers for a system work the same way. You only want to know: is it one bag or a lorry?

## Three numbers to know by heart

- A day has 86,400 seconds. Say **100,000**.
- So **1 million a day is about 10 per second**. (Exactly: 11.6.)
- The busiest time is often **2 to 10 times** the average. Ask, or say which one you take.

```guess orders | A shop gets 5 million page views a day. The busiest time is 5 times the average. How many requests per second is that at the busiest time?
answer: 290
unit: requests per second
within: 1.6
hint: 5 million a day is about 50 per second.
after: 5 million ÷ 100,000 is 50 per second, times 5 is 250. (With 86,400 it is 290. Both are good answers.)
```

## Powers of ten, and how much things weigh

| | Bytes | About as much as |
|---|---|---|
| 1 KB | a thousand | a short text, one row with many columns |
| 1 MB | a million | a photo for the web, one minute of music |
| 1 GB | a thousand MB | an hour of video |
| 1 TB | a thousand GB | the disk of a laptop |
| 1 PB | a thousand TB | a room with many disks |

A number takes 8 bytes, an id as text 16 to 36, a name about 20, a tweet-like message with its extras 300 to 1,000.

## The four questions

Whatever the system, you always work out the same four things.

```flow
Requests: how many per second, reads and writes apart?
Storage: how much after one year, or five?
Traffic: how many MB per second go out?
Machines: how many servers, roughly?
```

Take a photo app with 1 million users a day. Each one looks at 50 photos of 200 KB and uploads one photo every second day.

- **Reads:** 50 million a day, so about 500 per second. Busy time times 4: 2,000.
- **Writes:** 500,000 a day, so about 5 per second. Reads are 100 times as many. Copies will help.
- **Storage:** 500,000 × 200 KB = 100 GB a day, so about 36 TB a year. Three copies make 110 TB. That is no job for an ordinary database. Photos go to object storage.
- **Traffic:** 500 photos per second × 200 KB = 100 MB per second on average, 400 at the busy time. A CDN should carry this, and not our servers.

See how each number has made a decision? That is the reason for doing it.

@demo estimate

```guess store | A chat app sends 2 billion messages a day. One message takes 250 bytes with everything. How many TB does it need for one year, with one copy?
answer: 182
unit: TB
within: 1.5
hint: 2 billion × 250 bytes is 500 GB a day.
after: 500 GB a day × 365 is about 180 TB. With three copies, more than half a petabyte. One machine is not enough, so the data must be split.
```

## How much can one machine do?

It depends on what the machine does, so take these only as a first guess. Then measure.

| Machine | A careful first guess |
|---|---|
| App server, simple requests | 500 to 5,000 per second |
| Relational database, small reads with an index | 5,000 to 50,000 per second |
| Relational database, small writes | 1,000 to 10,000 per second |
| Redis on one machine | about 100,000 per second |
| One Kafka partition | about 10 MB per second is a safe start |
| Open but quiet connections per server | 100,000 or more, if you prepare for it |

> For the number of app servers there is a neat rule (**Little's law**): requests that are being worked on = requests per second × seconds for each. 2,000 per second at 0.1 seconds are 200 at the same time. If a server can work on 50 at once, you need 4, and one or two more in case one breaks.

```problem servers | How many servers? | easy
You know the requests per second, the milliseconds each request takes, and how many requests one server can work on at the same time. Return how many servers you need, plus one spare.
fn: int servers(int perSecond, int millis, int perServer)
test: 2000, 100, 50 => 5
test: 100, 50, 10 => 2
test: 1000, 25, 10 => 4
test: 30000, 200, 64 => 95
hint: At the same time: perSecond * millis / 1000. Use long, the product gets large.
hint: Round up: (a + b - 1) / b. Then add one.
after: Little's law. The spare one matters: without it, one broken server overloads all others.
java:
int servers(int perSecond, int millis, int perServer) {
  long busyMillis = (long) perSecond * millis;
  long perServerMillis = perServer * 1000L;
  return (int) ((busyMillis + perServerMillis - 1) / perServerMillis) + 1;
}
```

## Seconds you should have a feeling for

Reading from memory takes about 100 **nano**seconds. A fast disk (SSD) about 0.1 **milli**seconds. A call to a machine in the same building 0.5 milliseconds. Across the ocean and back 150 milliseconds. The Redis guide has [a demo that lets you feel these](../redis-field-guide/basics.html). For a design, two sentences are enough:

- One trip to another continent costs as much as hundreds of trips inside the building.
- The way there and back often takes longer than the work itself. So make fewer trips.

```quiz You worked out 12 writes per second. What does that tell you?
- We need sharding from the first day | That solves a problem you don't have, and brings new ones.
* One ordinary database is plenty | A single database does thousands of small writes per second. Say it, and keep the design simple.
- We need Kafka in front of the database | There may be other reasons for a queue, but 12 per second is not one.
```

~ “Twelve writes per second, so one database is enough. I would add a second copy for safety, not for speed.”

?* How do you estimate requests per second?
Users per day × actions per user ÷ 100,000 seconds gives the average. Times 2 to 10 for the busy time. I do it apart for reads and writes, because they need different solutions.

?* Why do you estimate at all?
To choose between solutions. 10 requests per second and 100,000 need completely different designs. The exact number doesn't matter, the number of zeros does.

? How do you estimate storage?
New things per day × size of one × days to keep × number of copies. Then add some for indexes, often 30% or more. If the result is many terabytes, think about splitting the data or about object storage.

? What is Little's law good for?
Requests in the system = rate × time for each. It tells you how many threads, connections or servers you need, and also why everything fills up as soon as a database gets slow.

? How large is the peak compared to the average?
Often 2 to 5 times for a normal app, 10 times or more for food at lunch or for a ticket sale. If there are such events, I plan for the event and not for the average.

?+ Your estimate was wrong by a factor of ten. What now?
That happens, so I want a design that can grow at the weak point without a rebuild, and I want to see the real numbers early. I measure after the release and plan again.
