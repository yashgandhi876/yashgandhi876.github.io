= A **hash** is a form with fields: name, city, points. A **list** is a queue of people: you can join at either end, and leave at either end.
## Hash: one object, many fields
```redis A product
HSET product:7 name "Masala Tea" price 120 cups 40
HGET product:7 price
HINCRBY product:7 cups -1
HGETALL product:7
HMGET product:7 name colour
HEXISTS product:7 colour
```
Compare this with JSON in a string: here you change one field without fetching the others, and counting is atomic. But a hash is flat. A field can't hold another hash.
| | JSON as a string | Hash |
|---|---|---|
| Read everything | `GET` | `HGETALL` |
| Change one field | fetch, change, send all | `HSET` |
| Count a field | not atomic | `HINCRBY` |
| Nested data | yes | no |
Redis 8 also has a real JSON type: `JSON.SET product:7 $.price 130`.
Small hashes are stored very tightly, as one block in a row. So a thousand hashes with ten fields need less memory than ten thousand single keys.
```redis Fields that end on their own
HSET session:a9 user asha code 4711
HEXPIRE session:a9 60 FIELDS 1 code
sleep 61
HGETALL session:a9
```
## List: a queue
`L` is the left end, `R` the right end.
```redis First come, first served
RPUSH orders tea coffee
RPUSH orders cake
LRANGE orders 0 -1
LPOP orders
LLEN orders
```
Join on the right, leave on the left: a **queue** (FIFO). Join and leave on the same side: a **stack** (LIFO).
`-1` means “the last one”, `-2` the one before it. `LRANGE key 0 -1` is “all”.
@demo list
## The last ten
```redis A list that never gets longer than 3
RPUSH seen:asha tea cup pot
LPUSH seen:asha milk
LTRIM seen:asha 0 2
LRANGE seen:asha 0 -1
```
Push and trim: this gives “recently viewed” and “last messages” in two cheap commands.
! Both ends are fast, whatever the length. The middle isn't: `LINDEX` and `LINSERT` walk along the list. For a list with a million items this holds up everybody.
## Waiting for work
A worker could ask every second whether there is something new. Better: it waits at the queue. `BLPOP` (B for “blocking”) sleeps until something comes, or until the time is over. `0` means: wait forever.
```redis The worker sleeps until there is work
worker> BLPOP jobs 0
shop> RPUSH jobs "mail to Asha"
other> BLPOP jobs 2
sleep 2
```
Only the worker's connection waits. Redis itself goes on working for all the others.
## A queue that loses nothing
If the worker takes a job and then crashes, the job is gone. So let it move the job to a second list, in one step, and delete it there when it's done.
```redis A job in safe hands
RPUSH jobs job1 job2
LMOVE jobs working LEFT RIGHT
LRANGE working 0 -1
LREM working 1 job1      # done
LRANGE jobs 0 -1
```
If the worker crashes, the job still lies in `working`. Another program can put it back. **Streams** (chapter 6) have all of this built in.
```task h1 | Raise the `points` of `user:7` by 50 and set the field `level` to `gold`. The other fields stay.
hint: HINCRBY and HSET.
given: HSET user:7 name Asha points 200
other: HSET user:7 name Ben points 10 level silver city Pune
sol:
HINCRBY user:7 points 50
HSET user:7 level gold
```
```task h2 | `log` should get the new line `login` in front, and then hold at most 5 lines.
hint: LPUSH, then LTRIM from 0 to 4.
given: RPUSH log a b c d e
other: RPUSH log a
sol:
LPUSH log login
LTRIM log 0 4
```
```task h3 | Take the **oldest** job from `jobs` and put it at the end of `working`, in one single command. New jobs are added on the right.
hint: LMOVE from where to where, from which side to which side.
given: RPUSH jobs j1 j2 j3
other: RPUSH jobs a b ; RPUSH working z
sol:
LMOVE jobs working LEFT RIGHT
```
```quiz You need user:7 only ever as a whole, and it has nested addresses. What fits?
* JSON as a string, or the JSON type | A hash is flat, and its strength, single fields, isn't needed here.
- A hash with one field per address line | Possible, but you would have to take the tree apart and build it again.
- A list | The meaning of the places would be lost.
```
?* When do you use a hash, and when JSON in a string?
A hash if you change or count single fields. JSON if the object is always read as a whole or is nested.
?* How do you build a queue with Redis?
`RPUSH` and `BLPOP`. So that nothing gets lost: `LMOVE` into a second list, and `LREM` when done. Or a stream with a consumer group.
?* What is the difference between `LPOP` and `BLPOP`?
`LPOP` answers at once, even with nothing. `BLPOP` waits until an element comes or the time is over.
? How fast are the list commands?
At both ends O(1). In the middle O(n), because Redis has to walk there.
? What happens when a list or hash becomes empty?
The key disappears by itself. `EXISTS` then says 0.
? How do you keep only the last 100 entries?
`LPUSH`, then `LTRIM key 0 99`.
? Does `BLPOP` block the server?
No, only the one connection. So a client needs an own connection for it, not one that is shared.
?+ What is a listpack?
The tight form for small hashes, lists, sets and sorted sets: everything in one block of memory. When it gets too big (for example more than 512 fields), Redis changes to a normal structure. `OBJECT ENCODING` shows it.
