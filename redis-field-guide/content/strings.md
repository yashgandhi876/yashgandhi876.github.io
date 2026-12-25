= A row of small boxes with labels. In each box there is one note. You can swap the note, read it, or, if it holds a number, count it up.
## The simplest type
A **string** is any row of bytes: a word, a number, JSON, even a picture, up to 512 MB.
```redis One, or many at once
SET city Pune
MSET a 1 b 2 c 3
MGET a b nothing c
APPEND city ", India"
STRLEN city
```
`MGET` is quicker than three times `GET`, because the way through the network is needed only once. The way costs more than the work.
## Counting
```redis A counter
INCR visits
INCR visits
INCRBY visits 10
DECR visits
SET name Asha
INCR name
```
`INCR` is **atomic**: nobody can come in between reading and writing. Compare with the version where the app calculates:
@demo race
```redis Two apps count “by hand”, and one visit gets lost
SET n 10
A> GET n
B> GET n
A> SET n 11     # A calculated 10 + 1
B> SET n 11     # so did B
GET n
```
A letter in front (`A>`) says which client sends the line. Two visits, but only one more. With `INCR` it would be 12.
> Don't fetch, calculate and write back. Look for the command that does it in one step.
## SET with conditions
| Word | Means |
|---|---|
| `NX` | only if the key does **not** exist |
| `XX` | only if it **does** exist |
| `EX 60` | delete it after 60 seconds |
| `PX 500` | the same in milliseconds |
| `GET` | give me the old value too |
| `KEEPTTL` | keep the expiry that was there |
```redis Who comes first?
SET winner Asha NX
SET winner Ben NX
GET winner
SET winner Chitra GET
```
`(nil)` for Ben means: not written. `SET … NX` is the beginning of every lock (chapter 9).
## An object as JSON, or as a hash?
A common way is to store a whole object as JSON text. It is simple, and good if you always need all of it. To change one field you have to fetch everything, change it, and send all of it back. If you often change single fields, a **hash** is better. That is the next chapter.
## Bits: very small notes
Each byte has eight bits, and you can switch each one on its own. “Was user 5 here today?” needs one bit. For ten million users that is 1.2 MB per day.
```redis Who was here on both days?
SETBIT here:mon 1 1
SETBIT here:mon 5 1
SETBIT here:tue 5 1
SETBIT here:tue 9 1
BITCOUNT here:mon
BITOP AND here:both here:mon here:tue
BITCOUNT here:both
GETBIT here:both 5
```
```task s1 | Somebody buys 3 cups. Lower `stock:tea` by 3 and raise `sold:tea` by 3. The numbers at the beginning can be different.
hint: DECRBY and INCRBY.
given: SET stock:tea 20 ; SET sold:tea 5
other: SET stock:tea 7
sol:
DECRBY stock:tea 3
INCRBY sold:tea 3
```
```task s2 | Fetch the names of the users 1, 2 and 3 in **one** command. The keys are `user:1:name` and so on.
hint: M stands for many.
given: MSET user:1:name Asha user:2:name Ben user:3:name Chitra
other: MSET user:1:name Dev user:3:name Esha
sol:
MGET user:1:name user:2:name user:3:name
```
```task s3 | Store `v2` under `config:version`, but only if the key exists already. If not, nothing must be made.
hint: The opposite of NX.
given: SET config:version v1
other: SET other 1
sol:
SET config:version v2 XX
```
```quiz GET likes gives "41". The app sends SET likes 42. What is wrong?
* Another client could have counted in between | Its like would be overwritten. INCR likes does it in one step.
- Numbers can't be stored with SET | They can. INCR also works on them afterwards.
- Nothing | It works only as long as you are alone.
```
?* What is the most basic type in Redis?
The string: any bytes up to 512 MB. Numbers are strings too, but `INCR` can calculate with them.
?* What does atomic mean?
The command is done completely, or not at all, and nobody sees something in between. Each single Redis command is atomic.
?* What is the difference between `SET key value NX` and `SETNX`?
`SET … NX` can set an expiry in the same step, with `EX`. `SETNX` can't, and between the two commands your app could crash. So use the first.
? Why is `MGET` faster than many `GET`s?
One trip through the network instead of many. The same goal as pipelining.
? How big can a value be?
512 MB. But big values hold up everybody, because sending and deleting take time. Stay below about 100 KB if you can.
? What is a bitmap?
Not a type of its own, but a string used bit by bit. Good for yes and no per user and day, if the user numbers are dense.
? What happens to the expiry if you `SET` a key again?
It is gone, unless you give a new one or write `KEEPTTL`. `INCR` and `APPEND` keep it.
?+ How precise is `INCRBYFLOAT`?
It calculates with decimals and has the usual small errors. For money, store whole paise or cents and use `INCRBY`.
