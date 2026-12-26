= At the theatre you give your coat to the cloakroom and get a small number. With the number you get your coat back. A URL shortener is a cloakroom for long addresses. Because the idea is so small, it is perfect for practising **all** steps of a design once.

@demo shorten

## 1. Needs

- Turn a long address into a short one, such as `sho.rt/aZ3k9Q`.
- Open the short one and get to the long one.
- See how often it was clicked.
- We leave out: accounts, own domains, a preview.

**What matters most?** Opening must be quick and nearly always work. If creating is down for five minutes, that is annoying. If opening is down, millions of links on posters and in emails are dead. And a link must never lead to a wrong place.

## 2. Numbers

Assume 100 million new links a month, and each is opened 100 times.

```guess wr | 100 million new links a month. How many is that per second, on average?
answer: 39
unit: links per second
within: 1.5
hint: A month has about 2.6 million seconds.
after: About 40 per second. Openings are 100 times as many: about 4,000 per second, perhaps 20,000 at busy times.
```

```guess size | One link needs about 500 bytes in the database. How many TB is that after five years, with 100 million a month and one copy?
answer: 3
unit: TB
within: 1.4
hint: 5 years are 60 months, so 6 billion links.
after: 6 billion × 500 bytes = 3 TB. That fits on one good machine, but it is a lot. Three copies: 9 TB.
```

What do the numbers say? Few writes, many reads (1:100), small data, always asked by **one key**. So: a key-value store or a simple table, and a lot of cache.

## 3. API

```show Two calls are enough
POST /links        { "url": "https://…", "ends": "2027-01-01" }
  201              { "short": "https://sho.rt/aZ3k9Q" }

GET /aZ3k9Q
  302              Location: https://…
  404              no such link
  410              there was one, but it is over
```

**301 or 302?** 301 says “moved for ever”: the browser remembers it and never asks again. This saves you work, but you don't see the clicks any more and can't change the link. 302 says “for now over there”: each click comes to you. As we want to count, we take **302**.

## 4. Data and the short code

One table: `code` (key), `url`, `created`, `ends`, `owner`. The real question is: **where does the code come from?**

With letters and digits there are 62 characters (`0-9 A-Z a-z`). Six places give 62⁶, about 57 billion codes. Seven give 3.5 trillion.

| Way | How | Good | Bad |
|---|---|---|---|
| Hash and cut | hash of the address, first 7 characters | the same address gives the same code | two addresses may get the same code: check and try again |
| Counter | 1, 2, 3 … written with 62 characters | never a collision, short | one can guess the neighbours, and who counts? |
| Random | 7 random characters, look if it is free | can't be guessed | one more look at the database |

A good choice: the **counter**. Each server fetches a block of 1,000 numbers at once, so nobody has to wait for a central counter. If neighbours mustn't be guessed, mix up the number with a secret key first, or take random codes.

```problem b62 | A number as a short code | medium
Write a number with the characters `0-9`, then `A-Z`, then `a-z`. 0 is `0`, 10 is `A`, 36 is `a`, 61 is `z`, 62 is `10`.
fn: String code(long id)
test: 0 => "0"
test: 61 => "z"
test: 62 => "10"
test: 125 => "21"
test: 2147483647 => "2LKcb1"
hint: As with writing a number in binary, but with 62: take id % 62, then id / 62, until nothing is left.
hint: The last digit comes first. Use StringBuilder and reverse().
after: Six characters are enough for 57 billion links.
java:
String code(long id) {
  String all = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  if (id == 0) return "0";
  StringBuilder out = new StringBuilder();
  while (id > 0) {
    out.append(all.charAt((int) (id % 62)));
    id /= 62;
  }
  return out.reverse().toString();
}
```

## 5. The drawing

```sys Opening goes through the upper part and is very short. Clicks are counted later, beside the path. | Browser, load balancer, link service, cache, and link store. The service also sends clicks into a queue, from which a counter fills the statistics.
u 0,1 client Browser
lb 1,1 edge Load balancer
s 2,1 app Link service / stateless
c 2,0 store Cache / the hot links
db 3,1 store Links / key: code
q 2,2 queue Clicks
n 3,2 app Counter
st 4,2 store Statistics
u > lb
lb > s
s > c : 1st look
s > db : if missing
s ~> q
q ~> n
n > st : sums
```

**Opening:** look in the cache. If it isn't there, look in the database and put it into the cache. Answer 302. Then throw a click into the queue. The user doesn't wait for the counting.

**Creating:** check the address, take the next number, write it as a code, store it, answer.

A few links get most of the clicks. 20% of a day's links in the cache often answer far more than 80% of the clicks.

## 6. Trouble spots

- **The cache dies.** 20,000 reads per second go to the database. It has read copies, and since links hardly change, copies are always good enough.
- **One link goes viral.** One key gets everything. Each server keeps the hottest links in its own memory for some seconds. Or the CDN answers.
- **Unknown codes.** Somebody tries out millions of codes. Remember “there is none” for a moment too, and limit requests per address.
- **Bad links.** Shorteners hide where you go. Check new addresses against lists of dangerous sites, and be able to switch off a link at once.
- **Two people want the same own name** (`sho.rt/sale`): the unique key in the database decides.
- **Old links.** Check `ends` when opening. A job deletes them later. Never give out a code again: somebody may still have it on a poster.

## 7. Wrap up

~ “Opening is quick and survives the loss of the cache and one database copy. Clicks may be a minute late, and in a crash a few may be missing. I accepted that. If links are used worldwide, I would put copies in several regions next, and let only one region create.”

```quiz Marketing wants to know exactly how often a link was clicked. Which choice from above makes this possible?
- The 7 characters | They only decide how many links there can be.
- The cache | It makes opening quicker, but doesn't count.
* 302 instead of 301 | With 301 the browser remembers the way and goes there directly. You would never hear of the second click.
```

?* How do you design a URL shortener?
Many reads, few writes, always by one key. A counter in blocks gives numbers, base 62 makes them short. A key-value table stores code and address, in front of it a cache. Opening answers 302, clicks go through a queue into the statistics.

?* How do you create the short code?
With a counter written in base 62: no collisions, and 7 characters are enough for trillions. Each server fetches blocks, so there is no bottleneck. If the codes mustn't be guessed, I take random ones and check if they are free, or I scramble the number.

?* 301 or 302?
301 is remembered by the browser: less work for me, but no counting and no change later. 302 brings each click to me. If I want statistics, 302.

? Why not simply a hash of the address?
Cut to 7 characters, two addresses can get the same code. I must then check and try again. And if two users shorten the same address, they may want separate statistics.

? How do you count clicks without slowing down the opening?
The service puts an event into a queue and answers at once. A consumer adds up per link and minute and writes sums. Approximately live, and the database gets far fewer writes.

? Which database do you take?
Always one key, no joins: a key-value store such as DynamoDB fits, but a relational table with the code as its key is enough for a long time. 3 TB in five years is no reason for something special.

?+ One server fetched 1,000 numbers and crashes after 10. Is that bad?
No. 990 numbers are lost, out of trillions. Gaps don't matter, only doubles would.

?+ How do you run it in several parts of the world?
Opening everywhere, from local copies and caches, because links hardly change. Creating in one region, or each region gets its own range of numbers. A new link may be missing far away for a second: then I ask the main region before I say 404.
