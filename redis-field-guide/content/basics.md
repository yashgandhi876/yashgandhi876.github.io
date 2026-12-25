= Your database is the storeroom in the cellar. It has room for everything, but the way is long. **Redis** is the small shelf beside the till. There is less space, but you reach everything without taking a step.
## What Redis is
Redis is a server that keeps its data **in memory**. You give each value a name, the **key**, and get it back with this name. That alone would be a simple cache. What makes Redis special: the values can be lists, sets, rankings and more, and the server can work on them itself.
| | Database on disk | Redis |
|---|---|---|
| Where is the data? | on disk, a part in memory | all of it in memory |
| One read | about 1 to 10 ms | far below 1 ms, plus the way through the network |
| How do you ask? | with a query, by any column | with the key |
| How much fits? | terabytes | as much as the memory holds |
@demo ladder
## Your first commands
Press **Run**. The box holds a small Redis inside this page. Its replies were compared with a real Redis 8 server.
```redis Write, read, delete
SET greeting "hello Asha"
GET greeting
EXISTS greeting
DEL greeting
GET greeting
```
`OK` and `(nil)` are the two replies you will see most. `(nil)` means: there is no such key.
Commands may be written in small letters. **Keys may not**: `User:1` and `user:1` are two different keys.
## Names for keys
Redis has no tables. Order comes from good names. The custom is words with colons, from big to small:
```redis Keys that explain themselves
SET user:7:name Asha
SET user:7:city Pune
SET user:8:name Ben
KEYS user:7:*
TYPE user:7:name
```
! `KEYS` looks at **every** key, and nobody else gets an answer meanwhile. It is fine for practice. On a live server use `SCAN`. Chapter 13 shows why.
## Why is Redis so fast?
1. **Memory.** No disk has to turn or answer.
2. **Simple structures.** A key is found with a hash table, in the same time whether there are ten keys or ten million.
3. **One thread for commands.** No waiting for locks, no switching between threads.
4. **One loop for all connections.** It only looks at those where something has arrived.
~ “Redis is an in-memory data structure server. It's fast because the data is in memory, the structures are simple, and commands run one after the other on one thread, so there are no locks.”
## What people use it for
- **Cache** in front of a database: the most common job by far
- **Sessions** of users who are logged in
- **Counters** and **rate limits**
- **Leaderboards**
- **Queues** and events
- **Locks** between several servers
## What it is not for
Redis is seldom the only home of important data. Memory is expensive, and without the right settings the last seconds are lost in a crash (chapter 11). You also can't ask “all users from Pune over 30” just like that. For this there are databases, or the search part of Redis 8.
## Redis, Valkey, Memcached
**Memcached** is older and only knows simple values. In 2024 Redis changed its licence, and the community made **Valkey**, a free copy that goes its own way since then. AWS and Google offer it. Since version 8, Redis itself can be had under the free licence AGPL again. The commands in this guide work in both, with a few exceptions that are named.
```task b1 | Store the text `Masala Tea` under the key `product:7:name` and the number 120 under `product:7:price`.
hint: Texts with a space need quotes. One SET per key, or MSET for both.
sol:
SET product:7:name "Masala Tea"
SET product:7:price 120
```
```task b2 | A new user moves in: rename the key `guest:3` to `user:3`. Its value must stay the same.
hint: There is a command with this name.
given: SET guest:3 Chitra
other: SET guest:3 Dev ; SET user:9 x
sol:
RENAME guest:3 user:3
```
```quiz Why does Redis need no locks when 100 clients count the same key up?
* Commands run one after the other on one thread | INCR reads, adds and writes in one go. Nobody can come in between.
- Every client has its own copy | They all work on the same key.
- It does use locks, very fast ones | Exactly this is what one thread saves.
```
?* What is Redis?
A server that keeps data structures in memory: strings, hashes, lists, sets, sorted sets, streams. It is used as a cache, for sessions, counters, queues and rankings.
?* Why is Redis so fast?
Data in memory, simple structures, one thread for commands, so no locks, and one loop that handles many connections.
?* Is Redis single-threaded?
Commands run on one thread. Around it there are more: for deleting big things in the background, for writing files, and, if you switch it on, for reading and writing the network.
?* What is the difference between Redis and Memcached?
Memcached stores simple values and uses many threads. Redis has data structures, persistence, replication, scripts and streams.
? When would you not use Redis?
When the data is bigger than the memory, when nothing may be lost, or when you need free queries over many fields.
? What is a good key name?
Speaking and in steps: `order:812:items`. Not too long, because each key costs memory. The same scheme in the whole team.
? What is Valkey?
A free copy of Redis 7.2, made in 2024 after the change of licence. The basic commands are the same. Both have developed different things since.
?+ Can Redis be the main database?
Yes, if everything fits into memory, persistence is on, and you can live with the small loss that remains. Many use it that way for sessions or game states, few for money.
