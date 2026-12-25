= One very fast cashier for the whole supermarket. As long as everybody buys two things, there is no queue. One customer with a full truck, and all the others wait.
## One slow command stops everybody
@demo till
Because commands run one after the other, the question is never only “how long does **my** command take?”, but also “who is waiting behind me?”.
| Cost | Commands | With a million elements |
|---|---|---|
| O(1) | `GET`, `SET`, `HGET`, `LPUSH`, `SADD` | a few microseconds |
| O(log n) | `ZADD`, `ZRANK` | about 20 steps |
| O(log n + m) | `ZRANGE` with m results | depends on m |
| O(n) | `KEYS`, `SMEMBERS`, `HGETALL`, `LRANGE 0 -1` | many milliseconds; everybody waits |
The page of each command in the Redis documentation says its cost. Have a look before you use a new one.
## SCAN instead of KEYS
`SCAN` goes in small steps. Each answer has a number (**cursor**) for the next call. `0` means: finished.
```redis In small bites
MSET user:1 a user:2 b user:3 c cart:1 x
SCAN 0 MATCH user:* COUNT 100
```
Between two steps others get their turn. The price: a key can appear twice, and what is added in the meantime may be missed. The same exists for the inside: `HSCAN`, `SSCAN`, `ZSCAN`.
`COUNT` is only a wish. An answer can be empty although the cursor isn't 0. So go on until 0 comes.
## Big keys
A hash with five million fields is dangerous: `HGETALL` blocks, `DEL` blocks, and in a cluster all of it lies on one server.
- Find: `redis-cli --bigkeys` or `MEMORY USAGE key`.
- Delete: `UNLINK` instead of `DEL`. It takes the key away at once and frees the memory in the background.
- Better: split it from the start, such as `cart:7:part:3`.
```redis Delete without holding up anybody
RPUSH big a b c d
UNLINK big
EXISTS big
```
## Small things are stored tightly
```redis How is it stored inside?
SET n 42
OBJECT ENCODING n
SET s "a short text"
OBJECT ENCODING s
HSET h a 1 b 2
OBJECT ENCODING h
SADD ids 1 2 3
OBJECT ENCODING ids
SADD ids tea
OBJECT ENCODING ids
```
| Form | For |
|---|---|
| `int` | whole numbers |
| `embstr`, `raw` | short and long texts |
| `listpack` | small hashes, lists, sets, sorted sets: one tight block |
| `intset` | sets with only whole numbers |
| `hashtable`, `skiplist`, `quicklist` | big ones |
A listpack is searched from the front. With 100 entries this is fast and saves a lot of memory. When it grows, Redis changes the form by itself. It never changes back.
## Threads after all
Since Redis 6, extra **I/O threads** can read requests and write answers. That helps if the network is the bottleneck. The commands themselves still run one after the other. `UNLINK` and closing files also have their own threads.
## Finding the culprit
| Look at | Shows |
|---|---|
| `SLOWLOG GET 10` | the slowest commands of late (without the time in the network) |
| `redis-cli --latency` | how long an answer takes |
| `INFO memory` | memory, and how fragmented it is |
| `INFO commandstats` | how often and how long, for each command |
! `MONITOR` shows each command live, and can halve the speed. On a live server only for seconds.
~ “First I check the slow log and look for O(n) commands and big keys. If the commands are quick, the time is lost on the way: too many round trips. Then I use pipelining or `MGET`.”
```task w1 | Delete `old:report` without blocking the server, even if it is huge. `new:report` stays.
hint: Not DEL.
given: RPUSH old:report 1 2 3 ; SET new:report x
sol:
UNLINK old:report
```
```task w2 | Show the first ten entries of the list `log`, not all of them.
hint: LRANGE counts from 0, and the end is included.
given: RPUSH log 1 2 3 4 5 6 7 8 9 10 11 12
other: RPUSH log a b
sol:
LRANGE log 0 9
```
```quiz Redis answers slowly. The CPU of the server is at 5%, the slow log is empty. Your page sends 300 GETs one after the other. What helps?
* MGET or a pipeline | The time is lost on 300 trips through the network, not in Redis.
- A cluster | The server has nothing to do. More servers don't shorten the way.
- More memory | Nothing points to memory.
```
?* Why should you not use `KEYS` in production?
It looks at every key, O(n), and blocks all others meanwhile. `SCAN` does the same in small steps.
?* What are big keys, and why are they a problem?
Values with millions of elements or many megabytes. Reading and deleting them blocks the server, and in a cluster they load one node. Split them, and delete with `UNLINK`.
?* How do you find out why Redis is slow?
Slow log, big keys, O(n) commands, then the network: many small trips. Also a fork for the snapshot, or swapping to disk.
? What is the difference between `DEL` and `UNLINK`?
`DEL` frees the memory at once and holds everybody up with big values. `UNLINK` only cuts the key off, and a background thread cleans up.
? What does `SCAN` promise?
Everything that was there from beginning to end comes at least once. Things can come twice, and what is new may be missing.
? What is an encoding?
The inner form of a value. Small ones are packed tightly, big ones get fast structures. Redis chooses by itself.
? Is Redis multi-threaded now?
For the network it can be, and for cleaning up. The commands still run on one thread, so they stay atomic.
?+ How many commands can one server do?
Often 100,000 per second and more, with pipelining far more. The network is mostly the first limit. Measure with `redis-benchmark`.
