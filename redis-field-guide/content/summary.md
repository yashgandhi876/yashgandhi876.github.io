Read this the evening before.
## The big picture
- Redis keeps **data structures in memory**. Commands run one after the other on **one thread**.
- So each command is **atomic**, and one slow command stops everybody.
- Choose the structure by the question you ask, not by the data.
- Expiry is about time, eviction about space.
- It can lose the last moments. The truth usually lies in a database.
## Which structure?
| Structure | For | Commands |
|---|---|---|
| String | cache, counter, lock | `SET NX EX`, `INCR`, `MGET` |
| Hash | an object with fields | `HSET`, `HINCRBY`, `HGETALL` |
| List | queue, last ten | `RPUSH`, `BLPOP`, `LTRIM` |
| Set | only once, in common | `SADD`, `SINTER` |
| Sorted set | ranking, by time | `ZADD`, `ZRANGE`, `ZRANK` |
| Stream | events with groups | `XADD`, `XREADGROUP`, `XACK` |
| HyperLogLog | how many different, about | `PFADD`, `PFCOUNT` |
| Bitmap | yes or no per number | `SETBIT`, `BITCOUNT` |
| Geo | what is near | `GEOADD`, `GEOSEARCH` |
## Words you must be able to explain
| Word | In one line |
|---|---|
| cache-aside | look, miss, load, store with an expiry |
| stampede | a popular key ends, all load at once |
| penetration | requests for things that don't exist |
| avalanche | many keys end together, or the cache is gone |
| eviction | memory full: something must go |
| pipelining | many commands, one trip |
| optimistic lock | `WATCH`: only if nobody touched it |
| copy-on-write | how a snapshot works while others write |
| hash slot | one of 16,384 compartments in a cluster |
| hash tag | `{user:7}`: keys that stay together |
| fencing token | a growing number that stops late writers |
## One-line answers
- **Why fast?** Memory, simple structures, one thread without locks.
- **Default eviction?** `noeviction`: writes fail.
- **LRU or LFU?** Last used, or how often used.
- **RDB or AOF?** Photo or diary. Lose minutes, or about a second.
- **Rollback in `MULTI`?** No.
- **`KEYS` or `SCAN`?** `SCAN`, always, on a live server.
- **`DEL` or `UNLINK`?** `UNLINK` for big ones.
- **Pub/Sub or streams?** Gone if nobody listens, or stored and confirmed.
- **Sentinel or cluster?** Takes over at a failure, or also splits the data.
- **Update or delete the cache?** First the database, then delete.
- **Does a lock need a random value?** Yes, so that you only remove your own.
- **Is a replica a backup?** No.
## To know by heart
```show A lock
SET lock:report <random> NX PX 5000
# release, in one step:
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
```
```show A rate limit
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return n <= tonumber(ARGV[1]) and 1 or 0
```
```show Cache-aside
GET product:7                      # hit: done
SET product:7 <from database> EX 330   # miss: 300 plus some chance
DEL product:7                      # after a change in the database
```
