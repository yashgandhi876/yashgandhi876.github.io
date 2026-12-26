= You look up a phone number once and write it on a note at your desk. Next time you don't get up. If the number changes, your note is wrong. That is the whole story of caching: quicker, and sometimes old.

## Copies at every station

A copy can lie at many places. The closer to the user, the quicker, and the harder to take it back.

```sys A page is looked for from left to right. The first station that has it answers. | Browser cache, then CDN, then a cache inside the app server, then the shared cache, then the database.
b 0,0 client Browser / 0 ms
c 1,0 edge CDN / about 20 ms
a 2,0 app Inside the app / about 0 ms
r 3,0 store Shared cache / about 1 ms
d 4,0 store Database / 5 to 50 ms
b > c
c > a
a > r
r > d
```

| Place | Good for | Take it back? |
|---|---|---|
| Browser | logos, scripts, fonts | Nearly impossible. Give a changed file a new name |
| CDN | pages and pictures that are the same for all | With a command, in seconds or minutes |
| Inside the app | small lists that hardly change, such as countries | Each server has its own copy |
| Shared cache (Redis) | user profiles, prices, finished results | Delete one key, and it is gone for all |

How to read, write and delete in the shared cache, and the famous accidents such as the stampede, are in the [Redis guide](../redis-field-guide/caching.html). Here we look at the question for the design: **is it worth it, and where?**

## What the hit rate really buys

The **hit rate** says how many questions the cache can answer. 90% sounds nearly as good as 99%. It isn't.

@demo hits

With 90%, one question in ten reaches the database. With 99% it is one in a hundred. For the database that is **ten times less** work. So look at what gets through, and not at what is caught.

```guess miss | 20,000 reads per second. The cache catches 95%. How many reads per second reach the database?
answer: 1000
unit: reads per second
within: 1.05
hint: 5% get through.
after: 5% of 20,000 is 1,000. If the cache is empty after a restart, all 20,000 arrive at once. Could your database survive that?
```

```problem avg | The average time with a cache | easy
A cache answers `hitPercent` of all requests in `cacheMs`. The others first ask the cache in vain, and then need `dbMs` more. Return the average time in milliseconds.
fn: double average(int hitPercent, double cacheMs, double dbMs)
test: 100, 1, 50 => 1.0
test: 0, 1, 50 => 51.0
test: 90, 1, 50 => 6.0
test: 50, 2, 20 => 12.0
hint: Everybody pays cacheMs. Only the misses pay dbMs too.
after: average = cache + misses × database. At a hit rate of 0 the cache only makes things slower.
java:
double average(int hitPercent, double cacheMs, double dbMs) {
  return cacheMs + (100 - hitPercent) * dbMs / 100;
}
```

## What is worth a copy?

A copy pays off if a thing is **read often**, **changes rarely** and is **expensive to get**. If one of the three is missing, think again.

```sort worth | Would you cache it?
The menu of a restaurant => Yes | Read thousands of times, changed once a day.
The balance at the moment of paying => No | An old value here costs real money. Ask the source.
The start page for visitors who aren't logged in => Yes | The same for all. A CDN can even answer it alone.
A search with twenty filters that nobody repeats => No | It would never be asked for again, and only push out useful things.
The list of all countries => Yes | It may even lie inside the app.
```

! Never put a **private** page into a **shared** cache. If the CDN keeps “My account” of Rhea, the next visitor sees Rhea's address. Mark such answers with `Cache-Control: private, no-store`.

## How old may it be?

Everything about caching comes down to this question. Ask it for each thing, and write down the answer:

- **A day**: logos, old blog posts. Long TTL.
- **A minute**: number of likes, list of offers. Short TTL. Nobody has to delete anything by hand.
- **Not at all**: stock while paying, permissions after a block. Don't cache, or check again at the last step.

A very common trick: show the cached price in the list, and check the real price when the order is placed.

```quiz After a release, some users still see the old design and get errors. Why, and what helps for good?
* The browser kept the old `app.js`. Put a version into the file name, such as `app.8f3c.js` | A new name is a new file, so nobody can have an old copy of it. The HTML that names it gets a short TTL.
- Tell users to empty their cache | They won't, and next week it happens again.
- Switch off all caching | Then every visit loads everything again, and pages get slow.
```

?* Where can you cache?
In the browser, in the CDN, inside the app server, in a shared cache such as Redis, and the database has its own cache in memory too. The closer to the user, the quicker, and the harder to take back.

?* What is a hit rate, and what is a good one?
The share of requests that the cache answers. More useful is the miss rate, because that is the load on the database: 99% instead of 90% means ten times less. What is good depends on the data. If it is low, the cache may not be worth it.

?* What should you not cache?
Things that must be exact right now, such as a balance during payment, private data in shared caches, and things that are rarely asked for again.

? How do you get a new version of a script to all users?
Put a hash of the content into the file name and cache it for a year. The HTML page that names the file is hardly cached. A new version has a new name.

? What do `max-age`, `no-cache` and `no-store` mean?
`max-age`: use it for that many seconds without asking. `no-cache`: you may keep it, but ask every time if it is still good. `no-store`: don't keep it at all.

? What is an ETag?
A label for the version of an answer. The browser sends it back, and if nothing has changed the server says 304 without the content. That saves traffic, but not the trip.

?+ Your cache is down. What happens to the system?
All requests reach the database. If it can't bear that, the cache has become a part that everything depends on. So I run copies of the cache, limit how many requests go to the database at once, and show something simpler until it is warm again.
