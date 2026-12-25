= A **set** is a guest list: each name stands on it once, in no order. A **sorted set** is the score board in the sports hall: each name once, with points, always in order.
## Set: each one only once
```redis Tags and friends
SADD likes:asha tea music chess
SADD likes:asha tea
SADD likes:ben tea football chess
SISMEMBER likes:asha music
SCARD likes:asha
SINTER likes:asha likes:ben
SDIFF likes:asha likes:ben
SUNION likes:asha likes:ben
```
The second `SADD` says 0: it was there already. So a set is also a simple answer to “have I seen this one before?”.
| Question | Command |
|---|---|
| Is it in there? | `SISMEMBER` |
| What do both have? | `SINTER` |
| What does only the first have? | `SDIFF` |
| All together | `SUNION` |
| Give me a random one | `SRANDMEMBER`, or `SPOP`, which also removes it |
@demo venn
## Sorted set: always in order
Each member has a **score**. Redis keeps them sorted, whatever you change.
```redis A leaderboard
ZADD game 250 asha 90 ben 180 chitra
ZINCRBY game 100 ben
ZRANGE game 0 2 REV WITHSCORES
ZREVRANK game asha
ZSCORE game ben
ZCOUNT game 200 +inf
```
`ZREVRANK` counts from 0: place 0 is the winner.
In SQL, the place of one person means counting all those who are better. In a sorted set it takes only a few steps, even among millions.
> Leaderboard? Say “sorted set” first, then explain why: adding, changing and the rank all take O(log n).
## The score doesn't have to be points
Take the **time** as score, and you get “everything between 10 and 11 o'clock” or “what is due now?”.
```redis Reminders: what is due at 1000?
ZADD due 950 "call Asha" 990 "send bill" 1200 "water plants"
ZRANGE due -inf 1000 BYSCORE
ZREMRANGEBYSCORE due -inf 1000
ZRANGE due 0 -1 WITHSCORES
```
This is how delayed jobs work: a program looks again and again for what is due.
With `(` in front, the border itself doesn't count: `ZRANGE due (950 1000 BYSCORE`.
## If the score is the same
Then the letters decide. If all have the score 0, you get an alphabet, and can look for beginnings:
```redis Suggestions while typing
ZADD words 0 tea 0 teapot 0 team 0 milk 0 tent
ZRANGE words [tea (teb BYLEX
```
## What's inside
A big sorted set has two structures at the same time: a hash table (member → score) and a **skip list**, a sorted list with express lanes.
@demo skip
Why not a tree? A skip list is simpler to build, just as fast on average, and to walk along a range you only follow the bottom lane.
```task z1 | Which users are online **and** premium? The sets are `online` and `premium`.
hint: What do both have?
given: SADD online asha ben chitra ; SADD premium ben dev
other: SADD online x ; SADD premium x
sol:
SINTER online premium
```
```task z2 | Ben gets 30 more points in `game`. Then show the best three with their points, the best one first.
hint: ZINCRBY, then ZRANGE with REV and WITHSCORES.
state: both
given: ZADD game 50 asha 40 ben 70 chitra 10 dev
other: ZADD game 5 asha 1 chitra
sol:
ZINCRBY game 30 ben
ZRANGE game 0 2 REV WITHSCORES
```
```task z3 | A player only gets a new entry in `best` if the new score is higher than the old one. Enter 300 for `asha`.
hint: ZADD has the words GT and LT.
given: ZADD best 250 asha
other: ZADD best 400 asha
sol:
ZADD best GT 300 asha
```
```task z4 | Remove from `seen` all entries with a time before 500 (500 itself stays).
hint: ZREMRANGEBYSCORE. A ( in front of a number means: not including this one.
given: ZADD seen 100 a 499 b 500 c 900 d
other: ZADD seen 500 x
sol:
ZREMRANGEBYSCORE seen -inf (500
```
```quiz A shop wants the rank of a customer among five million. What do you take?
* A sorted set and ZREVRANK | About 23 steps instead of counting millions.
- A list and LPOS | It would walk through the list, and you would have to keep it in order yourself.
- A set and SCARD | A set has no order.
```
?* What is the difference between a set and a sorted set?
Both hold each member only once. A sorted set also has a score for each and is always in order. For this it needs more memory and O(log n) instead of O(1) for adding.
?* How do you build a leaderboard?
A sorted set: `ZINCRBY` for points, `ZRANGE … REV` for the best, `ZREVRANK` for the own place. For each week an own key with an expiry.
?* How is a sorted set built inside?
From a hash table and a skip list. The hash table gives the score at once, the skip list the order. Small ones are stored as a listpack.
? What does `SINTER` cost with big sets?
It walks through the smallest set and looks in all the others: O(n × m). With millions of members it holds up the server. Do it on a replica, or keep the result.
? How do you store “who liked this post”?
A set per post. `SADD` returns 0 if it was a second like, and `SCARD` counts. For a time order take a sorted set with the time as score.
? What decides at equal scores?
The order of the bytes of the member. If the first one to arrive should win, put the time into the score.
? How do you build delayed jobs?
Sorted set with the due time as score. A worker takes what is due with a Lua script, so that no two workers get the same.
?+ How exact are the scores?
They are doubles: whole numbers are exact up to 2⁵³. A time in microseconds still fits, one in nanoseconds doesn't.
?+ How do you page through a leaderboard?
With ranks: `ZRANGE game 20 29 REV`. If the points change while you read, someone can appear twice or not at all.
