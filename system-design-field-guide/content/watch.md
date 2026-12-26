= In a car you don't look at the engine all the time. You have a speedometer, a fuel gauge and a red lamp. If the lamp lights up, a garage reads the details from the memory of the car. And of course you lock the doors. A system needs the same: a few gauges, a lamp, a memory and a lock.

## Three kinds of signals

| | Answers | Example |
|---|---|---|
| **Metrics** | Is something wrong? | 3% of the payments fail since 14:05 |
| **Traces** | Where is it wrong? | 2.8 of 3 seconds are lost in the stock service |
| **Logs** | What exactly happened? | `order=812 stock timeout after 3000ms` |

A **trace** follows one request through all services. The first one gives it an id, and everybody passes it on. Without that, you search in ten logs for one unlucky customer.

For each service, look at four things (the **golden signals**): how much comes in, how many errors, how long it takes, and how full it is.

## The average lies

@demo tail

Nine answers take 100 ms and one takes 5 seconds. The average is 590 ms, and nobody has ever seen that number. So we use **percentiles**. **p50** is the middle. **p99** means: 99 of 100 are faster than this. The slow 1% are often your best customers, because they have the most data.

```problem pct | Find the percentile | medium
Return the smallest value in the list for which at least `p` percent of all values are less than or equal to it.
fn: int percentile(int[] millis, int p)
test: [100, 100, 100, 100, 100, 100, 100, 100, 100, 5000], 50 => 100
test: [100, 100, 100, 100, 100, 100, 100, 100, 100, 5000], 99 => 5000
test: [30, 10, 20, 40], 50 => 20
test: [7], 1 => 7
hint: Sort first.
hint: You need the k-th value with k = p * n / 100, rounded up. In the array it is at place k - 1.
after: This is the “nearest rank” way. Real tools estimate it from buckets, because they can't sort a billion numbers.
java:
int percentile(int[] millis, int p) {
  int[] a = millis.clone();
  Arrays.sort(a);
  int k = (p * a.length + 99) / 100;
  return a[k - 1];
}
```

> With many calls the slow ones hit nearly everybody. If one page asks 100 servers and each is slow only once in 100 times, then 63 of 100 pages meet at least one slow answer.

## Promise, goal, measurement

| Word | Means | Example |
|---|---|---|
| **SLI** | what you measure | share of requests answered well within 300 ms |
| **SLO** | your goal | 99.9% in 30 days |
| **SLA** | a contract with a penalty | below 99.5% the customer gets money back |

The **error budget** is what the goal leaves over. With 99.9% and 10 million requests a month, 10,000 may fail. While there is budget left, release new things boldly. When it is used up, work on stability. This ends the old fight between “new features” and “don't touch it”.

```guess budget | The goal is 99.95% per month. There are 40 million requests a month. How many may fail?
answer: 20000
unit: requests
within: 1.05
hint: 0.05% of 40 million.
after: 40 million × 0.0005 = 20,000. A bad release that breaks 5% of all requests for an hour (about 55,000 requests an hour, so 2,800) eats up a seventh of it.
```

**Wake somebody only if users feel it.** “99% of the orders fail” is a reason to ring at night. “One processor is at 90%” is not.

## Getting a new version out

New versions are the most frequent reason for failures. So let them out in small steps: first for 1% of the users (a **canary**), watch the signals, then more, and go back at once if a number gets worse. A **feature flag** separates “the code is there” from “the user sees it”. The ways to do it are shown in the [Docker and Kubernetes guide](../docker-field-guide/deployments.html).

## Keep strangers out

You don't need to be an expert, but each design needs these sentences.

| Question | The usual answer |
|---|---|
| Who are you? (**authentication**) | Login, then a session or a signed token |
| What may you do? (**authorization**) | Check it at **every** request on the server, also “is this *your* order?” |
| Can somebody listen in? | TLS on every connection, also inside |
| What if the disk is stolen? | Encrypt what is stored |
| Where are the passwords? | Only as a slow hash, such as Argon2 or bcrypt. Secrets in a vault, never in the code |
| Can somebody flood us? | Limits per user and address, a CDN or firewall in front |
| Who did what? | An audit log that nobody can change |

Three ideas behind all of them: give everyone only the rights they need (**least privilege**), have more than one wall (**defence in depth**), and trust nobody only because they are inside the network (**zero trust**).

```sort sec | Which signal or tool helps first?
Is there a problem at all? => Metrics | They are small, quick, and can ring an alarm.
In which of eight services is the time lost? => Traces | They show one request with all its stations.
Why did order 812 fail? => Logs | The details of a single case.
How many orders per minute do we have? => Metrics | A number over time.
Which value did the program receive just before the error? => Logs | Only they hold such details.
```

```quiz A user opens `/orders/812` and changes the address to `/orders/813`. They see somebody else's order. What was forgotten?
- Authentication | The user is logged in correctly.
- Encryption | The connection may be perfectly safe. The server gives the data away by itself.
* Authorization: the server never asked whose order it is | It knew who is asking, but not if they may. This is one of the most frequent holes there is.
```

?* What is the difference between logs, metrics and traces?
Metrics are numbers over time and tell me that something is wrong. Traces follow one request through all services and tell me where. Logs are the details of single events and tell me what.

?* What are SLI, SLO and SLA?
SLI is the measured value, for example the share of good answers. SLO is our own goal for it. SLA is a contract with the customer, with a penalty. The SLA should be weaker than the SLO, so that we notice before it hurts.

?* Why p99 and not the average?
The average hides the slow ones. p99 shows what the unlucky 1% feel, and with many calls per page nearly everybody belongs to them sometimes.

?* What is the difference between authentication and authorization?
Authentication: who are you? Authorization: what may you do? The second must be checked on the server at every request, also for the single object.

? What is an error budget?
The failures that the goal allows. As long as some is left, the team may take risks. When it is used up, stability comes first.

? How do you store passwords?
Never as text and never only encrypted. As a hash with a salt and a slow function such as Argon2 or bcrypt, so that trying out many passwords is expensive.

? What is a canary release?
The new version first gets a small share of the traffic. If errors and times stay good, it gets more. If not, only a few users had trouble, and we go back quickly.

? What makes a good alarm?
Users feel it, somebody can do something about it now, and it says where to begin. Everything else goes into a report. Too many alarms teach people to ignore them.

?+ How do you follow a request over a queue?
The trace id travels in the header of the message. The worker reads it and goes on with the same trace.
