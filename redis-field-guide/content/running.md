= A shop with everything open: no lock, no till, everybody may take what they like. That is how a freshly installed Redis is if you put it on the internet. In a closed back room it's fine. At the street it isn't.
## Lock the door
Redis was made for a safe inner network. Again and again open servers are found and misused, often within minutes.
- Never reachable from the internet. Only the app servers may connect.
- A password at least, better **ACL**: each app gets its own user with only the commands and keys it needs.
- **TLS** if the way isn't safe.
- Forbid `FLUSHALL`, `KEYS` and `CONFIG` for normal users.
```show A user that may only read and write its own keys
ACL SETUSER shop on >a-long-password ~shop:* +@read +@write -@dangerous
```
Read: user `shop`, switched on, with a password, only keys that begin with `shop:`, only reading and writing commands, nothing dangerous.
## Memory: the first thing to plan
1. Set `maxmemory`. Otherwise Redis grows until the operating system ends it.
2. Choose the policy on purpose (chapter 3).
3. Leave space: for the fork, for the connections. A rule of thumb: use at most about 60 to 70% of the machine.
4. Look at the ratio `mem_fragmentation_ratio`. Near 1 is good. Above 1.5 there are many holes. Below 1 the system is swapping to disk, and everything gets slow.
**An estimate, aloud:** one million sessions with 500 bytes each are 500 MB. With names and administration calculate rather 700 MB. So a machine with 2 GB is enough.
## What to watch
| Number | Worry if |
|---|---|
| `used_memory` against `maxmemory` | above 80% |
| `evicted_keys` | it grows, and this isn't a cache |
| hit rate | it falls suddenly |
| `connected_clients` | it grows without end: a leak in the app |
| `master_link_status` and the delay of replicas | down, or far behind |
| `rdb_last_bgsave_status` | not `ok` |
## In the app
- **One client** for the whole app, not one per request. Most libraries send everything over one connection, with automatic pipelining.
- An own connection for `BLPOP` and `SUBSCRIBE`.
- **Short time limits.** A cache that needs 5 seconds is worse than none.
- The app must live without the cache. Test it: stop Redis once and look.
@fig parts
## One Redis for everything?
A cache may throw things away. A queue may not. If both are on one server, `allkeys-lru` deletes your jobs. So: two servers. The 16 “databases” (`SELECT 3`) don't help. They share memory, thread and policy, and don't exist in a cluster.
## Update without a break
Bring in a new replica with the new version, wait until it has caught up, make it the primary, then do the old one. The apps notice only a short reconnect.
~ “For production I check: is it closed to the outside, is `maxmemory` set with a fitting policy, is there persistence if needed, who takes over at a failure, and what does the app do without Redis?”
```task m1 | This server is a pure cache with 100 MB. Set the limit to `104857600` bytes, and let the least recently used keys go, whether they have an expiry or not.
hint: CONFIG SET maxmemory … and CONFIG SET maxmemory-policy …
given: PING
state: then
then: CONFIG GET maxmemory ; CONFIG GET maxmemory-policy
sol:
CONFIG SET maxmemory 104857600
CONFIG SET maxmemory-policy allkeys-lru
```
```quiz Sessions and job queue share one Redis with allkeys-lru. The memory gets full. What is the danger?
* Jobs that wait for a long time disappear | They weren't used for the longest time, so they go first.
- New sessions are refused | With this policy space is always made.
- Nothing, queues are protected | Redis doesn't know which keys are important to you.
```
?* How do you secure Redis?
Not reachable from outside, users with ACL and few rights, TLS, dangerous commands forbidden, updates.
?* What happens if `maxmemory` isn't set?
Redis grows until the machine has no memory left. Then it swaps and gets slow, or the operating system ends it.
? What do you monitor?
Memory, evictions, hit rate, connections, replication delay, slow log, and the time for an answer as seen by the app.
? How do you estimate the memory?
Number of keys × (key + value + about 50 to 100 bytes of administration), plus room for the fork. Better: store 10,000 typical ones and look at `INFO memory`.
? Why not open a connection per request?
Building it takes longer than the command, and thousands of connections cost memory. Keep one, or a small pool.
? What are the databases 0 to 15 good for?
For small separations in tests. In production take your own server or prefixes in the names.
?+ Redis yourself, or as a service?
A service (ElastiCache, MemoryDB, Redis Cloud, Memorystore) takes over updates, failover and backups. It costs more, and forbids some commands. With a small team it's nearly always worth it.
