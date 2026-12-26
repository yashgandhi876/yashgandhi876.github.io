= A good doctor sees many healthy people and still notices the one sick spot. Checking designs is a skill of its own. In an interview you do it with your own drawing, and at work with those of others. Here each drawing has one real fault. Look first, then decide.

## The check in seven questions

Go over each drawing with these. They find most faults.

```flow
Gone: what if this box is gone?
Slow: what if it is slow?
Twice: what if this message comes twice?
Between: what if it crashes between two steps?
Together: what if two do it at the same moment?
Ten times: what if ten times as much comes in?
Strangers: may this person see this?
```

## Case 1: the online shop

```sys An online shop with three app servers. | A load balancer sends to three app servers. Each keeps the shopping baskets in its own memory. All use a database with one follower.
lb 0,1 edge Load balancer / round robin
a 1,0 app App 1 / baskets in memory
b 1,1 app App 2 / baskets in memory
c 1,2 app App 3 / baskets in memory
d 2,1 store Database / with a follower
lb > a
lb > b
lb > c
a > d
b > d
c > d
```

```quiz Customers complain: “My basket is empty, and a moment later it is full again.” What is the fault?
- The database is too slow | The baskets never get there.
* The basket is in the memory of one server, but the next request goes to another one | The servers aren't stateless. Put the baskets into a shared store.
- Three servers are too few | With more servers it gets even worse.
```

## Case 2: the confirmation

```seq The customer orders, and the shop sends an email. | The order service saves the order, then calls the email service directly and waits. The email service is slow. Only then the customer gets the answer.
who: Customer | Orders | Database | Email
Customer > Orders : buy
Orders > Database : save
Database ~> Orders : ok
Orders > Email : send, and wait
note: The email service needs 25 seconds today
Email ~> Orders : done
Orders ~> Customer : thank you
```

```quiz Customers see an error after 20 seconds and order again. Now there are two orders. What is the best repair?
- Raise the time limit to 60 seconds | Then customers wait for a minute and still click twice.
- Two email services | Better, but the order would still depend on the email.
* Send the email through a queue, and give each order an id from the browser so that a repeat is recognised | Two faults, two repairs: nobody waits for the email, and a second click does no harm.
```

## Case 3: the counter

```java Two servers count the visitors
class Store { int visitors = 10; }

void main() {
  Store store = new Store();
  int seenByA = store.visitors;        // server A reads
  int seenByB = store.visitors;        // server B reads
  store.visitors = seenByA + 1;        // A writes
  store.visitors = seenByB + 1;        // B writes
  System.out.println("12 expected, got " + store.visitors);
}
===
12 expected, got 11
```

```quiz What is the general name of this fault, and what helps?
* Look first, then act, with a gap in between. One atomic step helps, such as `SET n = n + 1` | The same fault sells the last seat twice.
- The clocks of the servers differ | Time plays no part here.
- An overflow | The numbers are tiny.
```

## Case 4: the quick profile

```sys Profiles are read from a cache. | The app writes the profile to the database and reads it from the cache. Nothing connects the two. The cache keeps values for 24 hours.
u 0,0 client User
a 1,0 app Profile service
d 2,0 store Database
c 2,1 store Cache / keeps 24 hours
u > a
a > d : write
a > c : read
```

```quiz A user changes their name, and sees the old one until the next day. What is missing?
- A faster cache | It is quick. Only it has the wrong value.
- A second database | The database has the right name all the time.
* After writing, the key in the cache has to be deleted | Then the next reader fetches the new value. A shorter time limit is the safety net.
```

## Case 5: the services

```sys Services in a row. | A request goes from the gateway to orders, to prices, to discounts, to customers, each waiting for the next.
g 0,0 edge Gateway
o 1,0 app Orders
p 2,0 app Prices
r 3,0 app Discounts
k 4,0 app Customers
g > o
o > p
p > r
r > k
```

```quiz Each service is available 99.9% of the time and answers in 150 ms. What is true for the whole?
- Still 99.9%, and 150 ms | Only if they were independent of each other.
* About 99.6%, and about 600 ms, before anything special has even happened | In a row, times add up and failures too. Ask in parallel, keep copies, or join services that always need each other.
- 99.9999%, because there are four of them | That would be true side by side, if one were enough.
```

## Case 6: the invoice

```sys Invoices can be opened by their number. | The browser asks the app for /invoices/5012.pdf. The app checks the login and loads the file from object storage.
b 0,0 client Browser / invoices/5012.pdf
a 1,0 app App / checks the login
s 2,0 store Files
b > a
a > s
```

```quiz Login is checked, the line is encrypted. Still, there is a serious hole. Which one?
* The app doesn't check whose invoice it is. With 5013 you see that of a stranger | Known is not the same as allowed. Check the owner on the server at each request.
- PDF files are dangerous | Not here.
- The files should be in the database | That would change nothing.
```

## Case 7: at night at two

```sys A job runs on each server. | Three equal app servers each start the same job at 2 o'clock, which charges the subscriptions through the payment provider.
a 0,0 app App 1 / job at 2:00
b 0,1 app App 2 / job at 2:00
c 0,2 app App 3 / job at 2:00
p 1,1 out Payment provider
a > p : charge all
b > p
c > p
```

```quiz Since the shop has three servers instead of one, customers pay three times. How do you repair it safely?
- Start the job at different times | Then they pay three times, one after the other.
* Only one may run the job, **and** each charge has a key such as `sub-812-2026-03` | The lock prevents it normally. The key prevents it even if the lock fails.
- Go back to one server | Then the shop is down when this one is down.
```

## Put it in order

```order rescue | Friday evening, the shop is slow, and the database is at 100%. What do you do, in which order?
Look when it began, and what has changed since then | Most failures come from a release or a changed setting.
If there was a release: take it back | First help the users, then look for the reason.
Look which query costs the most time | Now you know where to look.
Relieve the database: cache this one answer or switch off the part of the page | A bandage that holds until Monday.
Repair the reason, such as a missing index, and test it | The real healing.
Write down what happened, without blaming anybody, and what will prevent it | Otherwise it comes again.
```

?* How do you review a system design?
I first check if it fulfils the needs and numbers. Then I go from box to box: what if it is gone, slow, gets the message twice, or crashes in between? What if two do the same thing at once? What at ten times the load? And who may see what?

?* The system got slow. How do you proceed?
When did it begin, and what changed? Take the change back if possible. Then look at the signals from the outside to the inside: which request, which service, which query. I change one thing at a time and measure.

? What is a race condition in a distributed system?
The result depends on who is quicker. Typical: two read the same value, and both write. Atomic operations, conditions when writing, or a lock help.

? How do you find out what your system can bear?
With a load test that is like real use, in an environment like the real one. Slowly more, until something gets full. This gives the limit and shows the first bottleneck.

? What belongs in a good post-mortem?
What happened when, what users felt, the causes (usually several), what helped, and concrete tasks with a name and a date. No blame, otherwise next time nobody tells the truth.

?+ Your interviewer says: “I don't like your queue here.” What do you do?
I ask what worries them, and say why I took it and what it costs. If their reason is better, I change it. Holding on at any price is a worse sign than a change of mind.
