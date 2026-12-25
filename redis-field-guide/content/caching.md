= A cook has prepared sauce in a bowl. Quick, but: how old may it get? Who makes new sauce when the bowl is empty? And if thirty guests order at that moment, should thirty cooks make sauce?
## Cache-aside: the usual way
1. Look into the cache. There? (**hit**) Done.
2. Not there? (**miss**) Ask the database.
3. Put the answer into the cache, with an expiry.
```redis Miss, fill, hit
GET product:7
SET product:7 "{\"name\":\"Masala Tea\",\"price\":120}" EX 300
GET product:7
```
The database stays the truth. The cache may be emptied at any time, and everything goes on, only slower.
@demo aside
## The price changes
Update the database first, then **delete** the key. The next reader fetches the new value.
Why delete and not write? If two people change something at the same time, their two cache writes may arrive in the wrong order, and the older value stays. After a delete, there is nothing wrong that could stay.
A tiny gap remains: a reader has fetched the old value just before the change, and puts it into the cache just after your delete. So **always** set an expiry too. It is your safety net.
## Other ways
| Name | How | Good | Bad |
|---|---|---|---|
| Cache-aside | the app looks after both | simple, robust | first read is slow |
| Read-through | the cache fetches by itself | app stays small | needs a library or service |
| Write-through | write to cache and database together | cache is always fresh | writing is slower |
| Write-behind | write to the cache, the database gets it later | writing is very fast | a crash loses data |
| Refresh-ahead | renew before it ends | no slow reader | works also for things nobody wants |
## Four accidents
@demo storm
**Stampede.** A popular key ends. A thousand requests miss at the same moment and all ask the database.
Cures: only one may load (with a lock), the others wait shortly or get the old value. Or somebody renews it a little before it ends.
**Avalanche.** Very many keys end at the same time, or Redis itself is gone. Cures: jitter on the expiry, a small cache inside the app as well, a limit on the way to the database.
**Penetration.** Requests for something that doesn't exist. It is never in the cache, so each one goes to the database. Attackers like this. Cures: cache “not there” as well, for a short time. Or a Bloom filter in front.
```redis Remember “not there” too
GET product:999999
SET product:999999 "none" EX 30
GET product:999999
```
**Hot key.** One key gets so many requests that a single server can't keep up. Cures: a small cache in the app for a second, or several copies (`star:1`, `star:2`, …) of which each reader takes a random one.
## What belongs in the cache?
What is read often, changes seldom, and is expensive to calculate. Not: everything. Look at the **hit rate**: hits divided by all requests. `INFO stats` shows `keyspace_hits` and `keyspace_misses`. Below about 80% ask yourself whether the cache is worth it.
~ “Cache-aside with an expiry and some jitter. On a write: first the database, then delete the key. Against a stampede only one request may load. And if Redis is down, the app must still work.”
## How stale may it be?
Ask this first. A blog post: five minutes. A price: a few seconds, and check again at the till. An account balance: don't cache it. This sentence shows an interviewer that you think about people, not only about technology.
```task c1 | A stampede guard: only one request may load `menu`. Take the lock `load:menu` with the text `r1` for 5 seconds. Then store the menu `tea,cake` under `menu` for 60 seconds, and remove the lock.
hint: SET … NX EX 5, SET … EX 60, DEL.
then: GET menu ; EXISTS load:menu ; sleep 61 ; GET menu
given: PING
sol:
SET load:menu r1 NX EX 5
SET menu tea,cake EX 60
DEL load:menu
```
```task c2 | The price of product 7 was changed in the database. Three cached keys show it: `product:7`, `list:tea` and `home`. Make sure that all of them are fetched anew.
hint: DEL takes several keys.
given: MSET product:7 a list:tea b home c product:8 d
other: MSET product:7 a product:8 d
sol:
DEL product:7 list:tea home
```
```quiz Product 7 is changed. The app first deletes the cache key and then updates the database. What can happen?
* A reader in between puts the old value back | It misses, reads the old value from the database, and stores it. Until the expiry everybody sees it.
- Nothing, the order doesn't matter | It does. First the database, then delete.
- The database refuses the update | It knows nothing about the cache.
```
?* What is cache-aside?
The app asks the cache first, on a miss the database, and then fills the cache. On a change it updates the database and deletes the key.
?* How do you keep cache and database consistent?
Never perfectly. Database first, then delete the key, always with an expiry. If more is needed: events from the database log (change data capture) that delete keys.
?* What is a cache stampede, and what do you do about it?
A popular key ends and many requests load it at the same time. Let only one load, give the others the old value, renew early.
?* What is cache penetration?
Requests for things that don't exist always reach the database. Cache the “no” for a short time, or ask a Bloom filter first.
?* What is the difference between write-through and write-behind?
Write-through writes to both at once: safe, but slower. Write-behind writes to the database later: fast, but a crash can lose data.
? What is a hot key, and how do you find it?
A key with far more requests than others. `redis-cli --hotkeys` (with an LFU policy) shows them. Cure: a local cache or several copies.
? What happens to your app when Redis is down?
It should go to the database, with a short time limit for Redis and a limit on the requests, so that the database survives. Test this.
? What is jitter?
A random addition to the expiry, so that keys filled together don't end together.
? What is a good hit rate?
It depends. For product pages often above 90%. If it falls suddenly, something is wrong: too little memory, new keys, or an expiry that is too short.
?+ Where else can you cache?
In the browser, in a CDN, in the app, in Redis, in the database. The nearer to the person, the quicker, and the harder to delete. Client-side caching (`CLIENT TRACKING`) lets Redis tell the app when a key has changed.
