= On a ship there are walls between the rooms, so one hole doesn't sink it. There are lifeboats, and everybody has practised. Nobody hopes that there will never be a hole. Good systems are built with the same calm: something **will** break, so what then?

## How much is 99.9%?

@demo nines

| Available | Down per year | Down per month |
|---|---|---|
| 99% | 3.7 days | 7 hours |
| 99.9% | 8.8 hours | 44 minutes |
| 99.99% | 53 minutes | 4.4 minutes |
| 99.999% | 5 minutes | 26 seconds |

Every nine more costs a lot more. With 99.99% nobody has time to wake up and look: the system must repair itself.

**One after the other makes it worse, side by side makes it better.** Two parts that are both needed, each 99%: 0.99 × 0.99 = 98%. Two equal parts of which one is enough: 1 − 0.01 × 0.01 = 99.99%. But only if they don't fail for the same reason, such as the same power line or the same bad release.

```problem avail | In a row or side by side | easy
Return the availability in percent. `row` means that all parts are needed. `side` means that one of them is enough. All parts have the same availability in percent.
fn: double available(String kind, int parts, double percent)
test: "row", 1, 99.0 => 99.0
test: "row", 2, 90.0 => 81.0
test: "side", 2, 90.0 => 99.0
test: "side", 3, 50.0 => 87.5
hint: Work with p = percent / 100. In a row: multiply p by itself.
hint: Side by side: 1 minus the chance that all are down.
hint: Round away tiny errors: Math.round(x * 10000) / 10000.0
after: This is why important boxes are drawn twice, and why long chains of services are fragile.
java:
double available(String kind, int parts, double percent) {
  double p = percent / 100, all = 1, none = 1;
  for (int i = 0; i < parts; i++) { all *= p; none *= 1 - p; }
  double result = kind.equals("row") ? all : 1 - none;
  return Math.round(result * 100 * 10000) / 10000.0;
}
```

## Slow is worse than dead

If a service is dead, you know it at once. If it is **slow**, all callers wait, their threads fill up, and then they are down too. The failure climbs from one service to the next. This is a **cascading failure**. Five tools stop it.

**1. Time limit.** Never wait for ever. Each call to another machine has a timeout, a bit longer than it normally takes in bad cases.

**2. Try again, but politely.** Many errors are gone a moment later. Wait 1 second, then 2, then 4 (**exponential backoff**), and add some chance to it (**jitter**), so that a thousand clients don't come back at the same moment. Give up after a few times. And only repeat what is safe to do twice.

```problem retry | How long do we wait? | medium
Return the waiting times in milliseconds before each new try. The first is `base`, then each is twice as long, but never more than `max`. Stop as soon as the **sum** of the waiting times would be more than `budget`.
fn: List<Integer> waits(int base, int max, int budget)
test: 100, 1000, 2000 => [100, 200, 400, 800]
test: 100, 300, 1000 => [100, 200, 300, 300]
test: 500, 1000, 400 => []
test: 50, 50, 150 => [50, 50, 50]
hint: Keep the sum and the current time. Check the sum before you add.
after: In real code you then take a random time between 0 and this value. That is the jitter.
java:
List<Integer> waits(int base, int max, int budget) {
  List<Integer> out = new ArrayList<>();
  int wait = Math.min(base, max), sum = 0;
  while (sum + wait <= budget) {
    out.add(wait);
    sum += wait;
    wait = Math.min(wait * 2, max);
  }
  return out;
}
```

! Retries multiply. If each of four services in a row tries three times, one click can become 3 × 3 × 3 = 27 calls at the last one, just when it is ill. Retry in **one** place only.

**3. Circuit breaker.** Like the fuse in your house. After several failures it opens, and calls fail at once instead of waiting. After a pause it lets one through to test.

@demo breaker

```problem breaker | Build a circuit breaker | hard
`allow(now)` says if a call may go out at this time (in seconds). `result(now, ok)` reports how it went. After `limit` failures **in a row** the breaker opens for `pause` seconds. When the pause is over, exactly **one** test call is allowed. If it goes well, the breaker is closed again. If not, a new pause begins.
cls: Breaker
op: Breaker(int limit, int pause)
op: boolean allow(int now)
op: void result(int now, boolean ok)
test: Breaker(2, 10); allow(0); result(0, false); allow(1); result(1, false); allow(2) => [true, true, false]
test: Breaker(1, 10); allow(0); result(0, false); allow(9); allow(10); allow(10); result(11, true); allow(11) => [true, false, true, false, true]
test: Breaker(1, 5); result(0, false); allow(5); result(5, false); allow(9); allow(10) => [true, false, true]
test: Breaker(2, 10); result(0, false); result(1, true); result(2, false); allow(3) => [true]
hint: Three states: CLOSED, OPEN, TESTING. An enum fits well.
hint: In allow: when OPEN and now >= openedAt + pause, go to TESTING and return true. In TESTING return false.
hint: A success always closes and sets the count to 0. A failure while TESTING opens at once.
after: The caller gets a quick “no” and can show something else, and the ill service gets some rest.
java:
class Breaker {
  enum State { CLOSED, OPEN, TESTING }
  private final int limit, pause;
  private State state = State.CLOSED;
  private int failures = 0, openedAt = 0;
  Breaker(int limit, int pause) { this.limit = limit; this.pause = pause; }
  boolean allow(int now) {
    if (state == State.CLOSED) return true;
    if (state == State.OPEN && now >= openedAt + pause) { state = State.TESTING; return true; }
    return false;
  }
  void result(int now, boolean ok) {
    if (ok) { state = State.CLOSED; failures = 0; return; }
    failures++;
    if (state == State.TESTING || failures >= limit) { state = State.OPEN; openedAt = now; }
  }
}
```

**4. Bulkhead.** Separate rooms, as in the ship. The slow recommendations get only 10 threads of their own. When those are used up, only the recommendations are missing, and buying goes on.

**5. Do less, but go on (graceful degradation).** No recommendations? Show the bestsellers. Search is down? Show the categories. And when far too much comes in, refuse some of it early (**load shedding**): it is better to serve 80% well than all of them badly.

## Look for the single point

A **single point of failure** is a box that exists only once and that everything needs. Go over your drawing and hold a finger on each box in turn: “What if this one is gone?”

```sys Hold your finger on each box. Which one takes everything down? | One load balancer sends to two app servers. Both use one database and one cache.
u 0,1 client Users
lb 1,1 edge Load balancer / only one
a 2,0 app App 1
b 2,2 app App 2
db 3,1 store Database / only one
u > lb
lb > a
lb > b
a > db
b > db
```

Here there are two: the load balancer and the database. The app servers are fine, because there are two.

## When a whole data centre is gone

| Plan | Back after | May lose | Cost |
|---|---|---|---|
| Backup only | hours to days | everything since the last backup | small |
| Warm standby: a small copy runs | minutes | seconds | medium |
| Active-active: both work all the time | about nothing | about nothing, but conflicts are possible | large |

Two words you should know: **RTO** (how long until it works again) and **RPO** (how much data may be lost, in time). Ask for both numbers before you choose.

! A backup that nobody has ever restored is only a hope. Practise it.

```quiz The payment provider needs 30 seconds instead of 1 for each answer. After two minutes your whole shop is down, even the pages without payment. Why?
- The database is overloaded | It has hardly anything to do, because everybody is waiting.
* All threads wait for the payment provider, and none is left for other pages | A time limit, a breaker and a separate small pool for payments would have saved the rest.
- The provider sends too much data | It sends hardly anything. That is the trouble.
```

?* What is a circuit breaker?
It counts failures of calls to another service. After too many it opens and refuses at once, so my threads don't wait and the other side can recover. After a pause it lets one call through to test, and closes if that works. The states are closed, open and half-open.

?* How do you retry correctly?
Only errors that may pass, and only actions that are safe to repeat. With growing pauses and some randomness, few attempts, and in one place only. Otherwise the retries themselves finish off the ill service.

?* What does 99.9% availability mean?
Down for at most 8.8 hours per year, or about 44 minutes a month. Parts in a row multiply and get worse, equal parts side by side get better.

?* What is a single point of failure?
A part that exists only once and that everything needs. I find it by asking “what if this is gone?” for each box, and fix it with a second one that takes over automatically.

? What is a cascading failure?
One slow or dead part makes its callers wait until they are full, then their callers, and so on. Time limits, breakers, separate pools and refusing early stop it.

? What are RTO and RPO?
RTO: how long may it take until we are back? RPO: how much data, measured in time, may we lose? They decide between a backup, a standby and two active places.

? What is graceful degradation?
When a part fails, the system goes on with less: bestsellers instead of personal tips, an old copy instead of the live value. The most important path stays alive.

? What is jitter good for?
Without it all clients that failed together try again together, in waves. A random addition spreads them out.

?+ How do you test that all this works?
Break it on purpose, first in a test system, then carefully in the real one: stop a server, make a service slow. This is called chaos engineering. And practise restoring a backup.

?+ What timeout do you choose?
I look at how long the call really takes, for example 99.9% are under 200 ms, and go a little above, say 300 ms. It must also fit into the time that my own caller gives me.
