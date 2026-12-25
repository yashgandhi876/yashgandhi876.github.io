= A label “use by Friday” on the milk. You don't have to think of it any more: what is too old gets thrown away. And if the fridge is full, somebody must decide what goes first.
## A key with an end
```redis Sixty seconds
SET code:asha 4711 EX 60
TTL code:asha
sleep 20
TTL code:asha
sleep 41
GET code:asha
TTL code:asha
```
`sleep` is not a Redis command. It turns the clock of the practice box forward, so you don't have to wait.
| `TTL` says | Means |
|---|---|
| a number | so many seconds are left |
| `-1` | the key exists and lives forever |
| `-2` | there is no such key |
```redis Set it later, take it away
SET cart:7 "2 teas"
TTL cart:7
EXPIRE cart:7 1800
TTL cart:7
PERSIST cart:7
TTL cart:7
```
! A new `SET` removes the expiry without a word. This is a popular bug: after a change the key lives forever.
```redis The lost expiry
SET price 120 EX 60
SET price 130
TTL price
SET price 140 EX 60
SET price 150 KEEPTTL
TTL price
```
## How does Redis delete them?
There are too many keys to look at them all the time. So Redis does two things:
1. **When you ask** (lazy): on every access it looks at the expiry. If the time is over, it deletes the key and says `(nil)`.
2. **In the background** (active): ten times a second it takes a sample of keys that have an expiry, and deletes the ones that are over. If many of them were, it goes on at once.
So nobody ever sees an old value, but the memory may be freed a little later.
## When the memory is full
`maxmemory` says how much Redis may use. When it is reached, `maxmemory-policy` decides what goes. This is called **eviction**.
| Policy | Throws away |
|---|---|
| `noeviction` | nothing; writing gives an error. **This is the default** |
| `allkeys-lru` | what was not used for the longest time |
| `allkeys-lfu` | what is used least often |
| `volatile-lru`, `volatile-lfu` | the same, but only among keys with an expiry |
| `volatile-ttl` | what would end soonest |
| `allkeys-random`, `volatile-random` | anything |
@demo evict
**LRU** means “least recently used”, **LFU** “least frequently used”. LFU is better if a few keys are always popular, and now and then a job reads everything once. With LRU that job would push out the popular ones.
Redis doesn't keep an exact order. It takes five random keys and throws away the worst of them. This is nearly as good, and costs hardly any memory.
~ “Expiry is about time, eviction is about space. For a pure cache I set `maxmemory` and `allkeys-lru` or `allkeys-lfu`. If important data lives beside the cache, I use two instances.”
## Not all at the same time
If you fill 10,000 keys at midnight with one hour each, all end at one o'clock. Add some chance: 3600 plus 0 to 300 seconds. This is called **jitter**.
```task x1 | Store the session `session:a9` with the value `asha`. It should end after 30 minutes.
hint: Calculate the seconds. EX.
then: sleep 1700 ; EXISTS session:a9 ; sleep 200 ; EXISTS session:a9
sol:
SET session:a9 asha EX 1800
```
```task x2 | The user did something. The session `session:a9` exists. Let it live 30 minutes again **from now on**, without touching its value.
hint: There is a command only for the time.
given: SET session:a9 asha EX 1800 ; sleep 600
other: SET session:a9 ben EX 1800 ; sleep 1700
sol:
EXPIRE session:a9 1800
```
```task x3 | Change the price in `price:tea` to 130. The remaining time must stay as it is.
hint: One word after the value.
given: SET price:tea 120 EX 300 ; sleep 100
other: SET price:tea 110 EX 50 ; sleep 10
sol:
SET price:tea 130 KEEPTTL
```
```quiz A cache server has no maxmemory-policy set. The memory is full. What happens?
* New writes get an error | The default is noeviction. Reading still works.
- The oldest keys are thrown away | Only if you choose such a policy.
- Redis writes the rest to disk | It doesn't do this.
```
?* How does Redis delete keys that are over?
Lazily, when somebody asks for the key, and actively, with samples in the background several times a second.
?* What are the eviction policies?
`noeviction`, and for `allkeys` or `volatile` each: LRU, LFU and random, plus `volatile-ttl`. `volatile` only looks at keys with an expiry.
?* What is the difference between expiry and eviction?
Expiry: the time of a key is over. Eviction: the memory is full, and something must go, whether its time is over or not.
?* LRU or LFU?
LRU looks at the last use, LFU at how often. LFU keeps constantly popular keys better. LRU adapts quicker when the interest changes.
? What do the replies -1 and -2 of `TTL` mean?
-1: the key has no expiry. -2: it doesn't exist.
? What happens with `volatile-lru` if no key has an expiry?
Nothing can be thrown away. It behaves like `noeviction`, and writes fail.
? Can a single field of a hash expire?
Yes, since Redis 7.4 with `HEXPIRE`. Before that only the whole key could.
? How exact is the LRU of Redis?
It is an estimate. It compares a few random keys, five by default (`maxmemory-samples`), and takes the one that was unused longest.
?+ What happens to expired keys on a replica?
The replica doesn't delete them itself. It waits for the command from the main server. But it doesn't show them to readers any more.
