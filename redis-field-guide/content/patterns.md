= Two people want into the same changing room. A sign “occupied” on the door helps. But who takes the sign away if the person inside faints? And what if somebody removes the sign of another? Exactly these questions make a good **lock**.
## A lock between servers
Three servers run the same nightly job. Only one should do it. A lock inside one program doesn't help, because the others don't see it. Redis is seen by all.
```redis The simple, right form
A> SET lock:report a7f3 NX PX 5000
B> SET lock:report 9c21 NX PX 5000
sleep 5
B> SET lock:report 9c21 NX PX 5000
```
- `NX`: only the first one gets it.
- `PX 5000`: if A crashes, the lock falls off by itself. Without this, everybody would wait forever.
- `a7f3`: a random text that only A knows. It is needed for giving it back.
## Give it back, but only your own
A is slow. Its lock ends, B gets it. Now A is done and says `DEL lock:report`. It deletes the lock of **B**.
@demo lock
So you check first whether the text is still yours, and do both in one step:
```redis Only delete if it's mine
SET lock:report 9c21 NX PX 5000
EVAL "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0" 1 lock:report a7f3
EVAL "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0" 1 lock:report 9c21
```
Since Redis 8.4 there is a command for this: `DELEX lock:report IFEQ a7f3`.
## Is the lock safe?
Not completely. A can pause (garbage collection), wake up after the lock has ended, and go on writing, together with B.
If this would be really bad, you need a **fencing token**: a number that grows with each lock. The storage refuses a write with a smaller number than the last one it saw.
**Redlock** takes the lock on five independent servers and needs a majority. This helps if one server fails, but not against the pause. That is why experts argue about it.
~ “I use `SET NX PX` with a random value and release it with a compare-and-delete. That is fine for saving double work. If correctness depends on it, I add a fencing token or let the database decide.”
## Rate limit: fixed window
“At most 100 requests per minute.” One counter per user and minute:
```redis Three per minute, for the practice
INCR limit:asha:1015
EXPIRE limit:asha:1015 60 NX
INCR limit:asha:1015
INCR limit:asha:1015
INCR limit:asha:1015     # 4: more than 3, so refuse
```
Simple, small and fast. The weak spot: 100 requests at 10:15:59 and 100 more at 10:16:00 are both allowed.
! `INCR` and `EXPIRE` are two commands. If the app dies between them, the counter never ends. Put both into a script or a `MULTI`.
## Rate limit: sliding window
A sorted set with the time of each request. Throw away what is older than a minute, then count.
```redis Now it is 100 seconds, the window is 60
ZADD win:asha 35 r1 50 r2 90 r3
ZREMRANGEBYSCORE win:asha -inf 40
ZCARD win:asha
ZADD win:asha 100 r4
EXPIRE win:asha 60
```
Exact, but needs one entry per request.
@demo limit
| Way | Memory | Exact? |
|---|---|---|
| Fixed window | one number | double at the border |
| Sliding window with a log | one entry per request | yes |
| Sliding counter (two windows, weighted) | two numbers | nearly |
| Token bucket | two numbers | allows short bursts, on purpose |
A **token bucket** gets new tokens all the time, up to a limit. Each request takes one. So someone who was quiet for a while may send a few at once. You keep the number of tokens and the last time in a hash, and calculate in a script.
## Sessions
```redis Log in, use, log out
HSET session:x81 user asha role cook
EXPIRE session:x81 1800
HGET session:x81 user
DEL session:x81
```
All servers see the same sessions. So it doesn't matter which one answers. And logging out works at once, unlike with a [JWT](/jwt-field-guide/).
## Only once
A payment comes in twice, because the network was slow. The first one sets a mark:
```redis Have I seen this one?
SET seen:pay_812 1 NX EX 86400
SET seen:pay_812 1 NX EX 86400
```
`OK` means do it, `(nil)` means it was done already.
```task p1 | Take the lock `lock:mail` with your text `me-42` for 10 seconds, but only if nobody has it. The reply must show whether you got it.
hint: One single SET with NX and PX or EX.
state: both
given: PING
other: SET lock:mail other PX 3000
sol:
SET lock:mail me-42 NX PX 10000
```
```task p2 | You are done. Give the lock `lock:mail` back, but only if it still holds your text `me-42`. Return 1 if it was yours, else 0.
hint: A script with GET, a comparison and DEL. Or DELEX … IFEQ.
state: both
given: SET lock:mail me-42 PX 9000
other: SET lock:mail someone PX 9000
sol:
EVAL "
  if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('DEL', KEYS[1])
  end
  return 0
" 1 lock:mail me-42
```
```task p3 | Write a rate limit as a script for the key `limit:asha`: count up, set 60 seconds at the first request, and return 1 (allowed, up to 3) or 0 (refused).
hint: local n = redis.call('INCR', KEYS[1]); if n == 1 then EXPIRE; then compare n with ARGV[1].
state: both
given: PING
other: SET limit:asha 3 EX 20
sol:
EVAL "
  local n = redis.call('INCR', KEYS[1])
  if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
  if n > tonumber(ARGV[1]) then return 0 end
  return 1
" 1 limit:asha 3
```
```quiz A lock is taken with SETNX, then EXPIRE is sent. What can go wrong?
* The app dies in between, and the lock never ends | SET with NX and PX does both in one step.
- Two clients can get it | SETNX is atomic, only one gets it.
- EXPIRE also shortens other locks | It only touches its own key.
```
?* How do you build a distributed lock with Redis?
`SET key random NX PX time`. To release: compare the random text and delete, in one step with Lua or `DELEX IFEQ`. The time must be longer than the work, or be extended.
?* Why does the lock need a random value?
So that nobody deletes the lock of another. If mine has ended and B has a new one, my text doesn't match any more.
?* How do you build a rate limiter?
Simple: `INCR` per user and minute with an expiry. More exact: a sorted set with times. With bursts: a token bucket in a Lua script.
?* What is Redlock?
A lock on several independent Redis servers. You have it if a majority said yes, within a short time. It protects against the failure of one server, not against long pauses of the client.
? What is a fencing token?
A growing number for each lock. The storage only accepts writes with the newest number. So a client that wakes up late can do no harm.
? What if the work takes longer than the lock?
A second thread extends it regularly (a “watchdog”), and only if the text still matches. Redisson does it this way.
? Why keep sessions in Redis?
All servers see them, reading is quick, they end by themselves, and logging out works at once.
? What is wrong with the fixed window?
At the border between two windows, twice the limit can get through in a short time.
?+ Should your API stay open if Redis is down?
For a rate limit usually yes (“fail open”), with a warning. For a login limit rather no. Say that you would decide it on purpose.
