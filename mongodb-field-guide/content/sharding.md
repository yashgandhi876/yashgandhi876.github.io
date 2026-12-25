= The phone book got too thick for one shelf. You split it over several shelves. Now one question decides whether that was a good idea: by **what** do you split?
## Different data on each server
A **shard** holds a part of a collection. Each shard is a replica set of its own, so each part also has its copies. Applications talk to **mongos**, a router. It asks the **config servers** which shard has what.
@fig cluster
The **shard key** is the field, or fields, by which the documents are split. MongoDB cuts the values into ranges, called **chunks**, and the **balancer** moves data in the background until every shard has a similar amount.
## The key decides everything
Send 60 orders to three shards, with three different keys. Then ask for the orders of one customer.
@demo shard
| A good shard key | Why |
|---|---|
| has many different values | few values can't be split further. `status` has three values, so at most three pieces |
| spreads the documents evenly | if one value covers half of the data, it stays on one shard |
| doesn't only grow | new dates and new `ObjectId`s are always the largest, so all inserts go to one shard |
| is in your most important queries | then the router asks one shard instead of all |
## Ranged or hashed
| | Ranged | Hashed |
|---|---|---|
| Neighbours, such as two days in a row | stay together | are spread |
| Range queries | ask few shards | ask all shards |
| A key that only grows | hot spot at the end | spread evenly |
Both can be combined: `{ customerId: 1, placed: 1 }`. A customer's orders stay together, and a very big customer can still be split by date.
## Targeted, or ask everybody
If the filter contains the shard key, or its first fields, the router goes straight to the right shard. This is a **targeted** query. Without it, the router asks all shards and waits for the slowest one. This is **scatter-gather**. It works, but it doesn't get faster with more servers.
## Can I change my mind?
Changing the key used to be impossible. Since version 5.0 you can **reshard** a collection: MongoDB copies it with the new key in the background. With a lot of data this is heavy work, so choose well at the start.
! A unique index on a sharded collection must start with the shard key. Without it, no shard could know whether another one already has the value.
## Do you need it at all?
Usually not at the beginning. A single replica set handles more than most applications ever need. First look at indexes, the design of the documents, and a bigger machine. Shard when the data or the writes really no longer fit on one server. It adds servers, work and new ways to fail.
~ “I would delay sharding until one replica set can't hold the data or the writes. Then I choose a key with many values that appears in our main query. For orders that could be customer id plus date.”
```quiz A collection of events is sharded by its creation date. What goes wrong with many inserts?
* All new events go to one shard | “Now” is always the largest value, so one shard does all the work.
- Old events are lost | Nothing is lost. The balancer only moves them.
- Queries for one day become impossible | They are even good: few shards have to answer.
```
?* What is sharding, and when do you need it?
Splitting a collection over several servers by a shard key. You need it when the data, the memory for indexes or the writes no longer fit on one replica set.
?* How do you choose a shard key?
Many different values, evenly used, not only growing, and part of the most frequent queries. Often a combination of two fields fits best.
?* What are the parts of a sharded cluster?
The shards, which are replica sets with the data; `mongos`, the router that applications talk to; and the config servers, which store where each range lives.
?* What is the difference between ranged and hashed sharding?
Ranged keeps neighbouring values together, which is good for range queries, but a growing key makes a hot spot. Hashed spreads values evenly, but range queries go to all shards.
? What is a hot shard?
A shard that gets most of the traffic, usually because of a key that only grows or because one value is much more frequent.
? What is a scatter-gather query?
A query without the shard key. The router has to ask every shard and put the answers together.
? What are chunks and the balancer?
A chunk is a range of shard key values. The balancer moves ranges between shards until the amounts of data are similar.
? Can you change the shard key?
Yes. Since version 5.0 you can reshard the collection. Since 4.4 you can also add fields to the end of the existing key.
?+ What is a jumbo chunk?
A chunk that is too big but can't be split, because all its documents have the same key value. Adding a second field to the key helps.
?+ Is a transaction possible across shards?
Yes, since version 4.2. It needs more messages between the shards, so it is slower. A key that keeps related documents on one shard avoids it.
