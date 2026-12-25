= You send a shop a list: “do all of this for me, and let nobody in between”. A **pipeline** is only one envelope with many notes. A **transaction** is a closed door. A **script** is an assistant who can also decide something behind the closed door.
## Pipelining: save trips
Each command needs one trip through the network and back, perhaps 0.5 ms. A hundred commands one by one: 50 ms, nearly all of it waiting. A **pipeline** sends all hundred at once and then collects the answers.
@demo trips
A pipeline isn't atomic: other clients can come in between. It only saves time.
## MULTI and EXEC
```redis All together, nobody in between
MSET money:asha 500 money:ben 100
MULTI
DECRBY money:asha 200
INCRBY money:ben 200
EXEC
MGET money:asha money:ben
```
From `MULTI` on, the commands are only collected (`QUEUED`). `EXEC` runs them in one go.
**There is no rollback.** This surprises people who come from SQL. If one command fails, the others still count:
```redis One fails, the rest goes on
SET word tea
MULTI
INCR hits
INCR word
SET done yes
EXEC
MGET hits done
```
Only if a command is already wrong when it is collected, such as an unknown name, does `EXEC` refuse everything.
Another catch: within `MULTI` you can't see results. You can't say “if there is enough money, then …”.
## WATCH: only if nobody touched it
`WATCH` looks at keys. If somebody changes one of them before your `EXEC`, nothing happens, and you get `(nil)`. Then you read again and try again. This is **optimistic locking**.
```redis Ben is quicker
SET cups 1
asha> WATCH cups
asha> GET cups
ben> DECR cups
asha> MULTI
asha> DECR cups
asha> EXEC
GET cups
```
Without `WATCH`, `cups` would now be -1.
## Lua: decide on the server
A **script** runs completely inside Redis. It can read, decide and write, and nobody comes in between.
```redis Only sell if there is something left
SET cups 1
EVAL "
  local left = tonumber(redis.call('GET', KEYS[1]) or '0')
  if left < tonumber(ARGV[1]) then return 'sold out' end
  redis.call('DECRBY', KEYS[1], ARGV[1])
  return 'sold'
" 1 cups 1
EVAL "if tonumber(redis.call('GET', KEYS[1])) < 1 then return 'sold out' end" 1 cups
GET cups
```
After the script comes the **number of keys**, then the keys (`KEYS`), then other values (`ARGV`). Name all keys there. A cluster needs this to find the right server.
! While a script runs, everybody else waits. Keep it short. No loops over a million keys.
`SCRIPT LOAD` stores a script, and `EVALSHA` calls it by its fingerprint, so you don't have to send the text each time. Since Redis 7 there are also **functions**, which are stored with a name (`FUNCTION LOAD`, `FCALL`).
## Which one?
| You want | Take |
|---|---|
| Many commands, fast | Pipeline |
| Some commands without anybody in between | `MULTI` |
| Read, decide in the app, write | `WATCH` and `MULTI` |
| Read, decide, write, with many competitors | Lua script |
~ “A Redis transaction is isolated, but has no rollback. If the decision depends on a value, I use `WATCH`, and with much competition a Lua script, because it needs no second try.”
```task a1 | In one transaction: remove 1 from `stock`, and add the order `asha` on the right of the list `orders`.
hint: MULTI, two commands, EXEC.
state: both
given: SET stock 5
other: SET stock 2 ; RPUSH orders ben
sol:
MULTI
DECR stock
RPUSH orders asha
EXEC
```
```task a2 | Write a script for the key `n`: count up by 1, but never above 3. It returns the new number, or 0 if the end was reached.
hint: GET with “or '0'”, tonumber, if … then return 0 end, then return redis.call('INCR', KEYS[1]).
state: both
given: SET n 2
other: SET n 3
sol:
EVAL "
  if tonumber(redis.call('GET', KEYS[1]) or '0') >= 3 then return 0 end
  return redis.call('INCR', KEYS[1])
" 1 n
```
```quiz In a MULTI, the second of three commands fails with WRONGTYPE. What about the first and third?
* Both were done | Redis has no rollback. The reply shows which one failed.
- Nothing was done | That's how SQL works. Here only errors while collecting stop everything.
- Only the first was done | The third one runs too.
```
?* Does Redis have transactions?
Yes: `MULTI` collects, `EXEC` runs everything without interruption. But there is no rollback if one command fails.
?* What does `WATCH` do?
It watches keys. If one changes before `EXEC`, the transaction isn't done and gives `nil`. Then the app tries again: optimistic locking.
?* What is pipelining?
Send many commands without waiting for each answer. It saves trips through the network. It is not atomic.
?* Why use Lua scripts?
To read, decide and write in one step on the server, without a race and with only one trip.
? What is the difference between a pipeline and a transaction?
The pipeline is about the network, the transaction about order and isolation. Both can be combined, and most clients do so.
? What is the danger of scripts?
They block everybody else while they run. After 5 seconds Redis answers others with BUSY.
? Why must keys be handed over with `KEYS`?
In a cluster Redis looks at them to know which server is right. All keys must be in the same slot.
?+ Why has Redis no rollback?
The mistakes that show up only at `EXEC` are bugs in the program, such as a wrong type. The makers decided to stay simple and fast instead.
