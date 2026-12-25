= Here you put the pieces together. First ask: what is read, how often, what may be lost, what must be in order? Then the structure mostly names itself.
## The quick table
| “We need …” | Say |
|---|---|
| a leaderboard | sorted set |
| who is online | sorted set with the time, or keys with an expiry |
| a job queue | stream with a group, or `BLMOVE` |
| delayed jobs | sorted set with the due time |
| only once | `SET NX EX` |
| a limit per user | counter with expiry, or token bucket in Lua |
| different visitors | HyperLogLog, or a set |
| the last 20 | list with `LTRIM`, or sorted set |
| suggestions while typing | sorted set with `BYLEX` |
## Tasks
```task y1 | **Who is online?** Each user sends a sign of life. The sorted set `online` holds the time of the last one. It is 1000 now. Enter `asha`, remove everybody whose last sign is older than 60 seconds (before 940), and then show who is left.
hint: ZADD, ZREMRANGEBYSCORE with (940, ZRANGE.
state: both
given: ZADD online 900 ben 940 chitra 990 dev
other: ZADD online 100 asha 939 x
sol:
ZADD online 1000 asha
ZREMRANGEBYSCORE online -inf (940
ZRANGE online 0 -1
```
```task y2 | **Shopping cart.** User 7 puts 2 of product 12 into the cart `cart:7` (it may already be in there). The cart should end after 7 days without a change.
hint: HINCRBY, then EXPIRE with 604800.
given: HSET cart:7 12 1 40 3
other: HSET cart:7 40 1
sol:
HINCRBY cart:7 12 2
EXPIRE cart:7 604800
```
```task y3 | **Friends of friends.** Suggest friends to `asha`: friends of `ben` who aren't yet friends of `asha`. Asha is not in the answer herself, because she is in the set `self:asha`.
hint: SDIFF with three keys.
given: SADD friends:asha ben chitra ; SADD friends:ben asha chitra dev esha ; SADD self:asha asha
other: SADD friends:asha ben ; SADD friends:ben asha ; SADD self:asha asha
sol:
SDIFF friends:ben friends:asha self:asha
```
```task y4 | **Ranking of the week.** Add the points of `day:mon` and `day:tue` together into `week`, and show the winner with points.
hint: ZUNIONSTORE, then ZRANGE … REV WITHSCORES.
state: both
given: ZADD day:mon 10 asha 30 ben ; ZADD day:tue 25 asha 1 chitra
other: ZADD day:mon 5 x
sol:
ZUNIONSTORE week 2 day:mon day:tue
ZRANGE week 0 0 REV WITHSCORES
```
```task y5 | **Buy the last ticket.** Write a script with `KEYS` `tickets` and `buyers`, and the buyer `asha`. If there is a ticket left **and** asha has none yet: one ticket fewer, asha into the set, return 1. Otherwise change nothing and return 0.
hint: SISMEMBER gives 1 or 0. tonumber(redis.call('GET', KEYS[1]) or '0').
state: both
given: SET tickets 1 ; SADD buyers ben
other: SET tickets 5 ; SADD buyers asha
then: GET tickets ; SCARD buyers
sol:
EVAL "
  if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then return 0 end
  if tonumber(redis.call('GET', KEYS[1]) or '0') < 1 then return 0 end
  redis.call('DECR', KEYS[1])
  redis.call('SADD', KEYS[2], ARGV[1])
  return 1
" 2 tickets buyers asha
```
```task y6 | **Take a due job.** The sorted set `later` holds jobs with their due time. It is 1000. Write a script that takes out the job that is due first and returns it, or returns nil if none is due. Two workers must never get the same.
hint: ZRANGE … BYSCORE LIMIT 0 1 gives a table. Take job[1], then ZREM.
state: both
given: ZADD later 900 mail 950 bill 2000 water
other: ZADD later 1500 x
sol:
EVAL "
  local job = redis.call('ZRANGE', KEYS[1], '-inf', ARGV[1], 'BYSCORE', 'LIMIT', 0, 1)
  if #job == 0 then return nil end
  redis.call('ZREM', KEYS[1], job[1])
  return job[1]
" 1 later 1000
```
## Questions without commands
?* Design a leaderboard for 50 million players.
One sorted set is enough for one board: about 5 GB, reads in microseconds. An own key per week with an expiry. If it gets too big: split by league or by points, and count the bigger parts for the rank. The database keeps the points for good.
?* Design a rate limiter for an API with many servers.
Counters in Redis, because all servers must see them. A Lua script with a token bucket per user. Answer 429 with Retry-After. Decide what happens when Redis is down: let requests through and warn. Against too many trips: each server fetches tokens in small packs.
?* A flash sale: 1000 items, a million people. How do you prevent selling too many?
The stock lies in Redis. A script checks and lowers it in one step, and remembers the buyer. Only the winners go on to a queue, and the orders get written to the database from there. In front of it a rate limit and a waiting room.
?* How do you cache the feed of a social network?
For each user a list or sorted set with the numbers of the newest 500 posts. When someone posts, add it to all followers (**fan-out**). For stars with millions of followers don't do this. Fetch their posts when reading, and mix them in.
? Users see old prices after a change. How do you look for the reason?
Is the key deleted after the database was changed? All keys that show the price? Does the app read from a replica that is behind? Is there another cache in front, such as a CDN or one inside the app?
? Redis was restarted, and the database broke down. Why, and what do you change?
The cache was cold, and all requests went to the database. Fill the most important keys first, let only one request load each key, limit the requests, and keep an RDB file so that the start isn't empty.
? Your memory is at 95%. What are your first steps?
See what is in there: big keys, keys without an expiry (`TTL` is -1). Then set expiries, shorten names and values, compress, and only then buy more memory.
?+ How do you move from one Redis to another without a break?
Make the new one a replica of the old one, wait until it has caught up, switch the apps, then cut the link. If this isn't possible: write to both for a while, and switch the reading later.
