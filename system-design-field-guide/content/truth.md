= Two waiters each have a list of free tables. As long as they can call out to each other, the lists agree. Now a door closes between them, and a guest asks for a table. Either the waiter says “Sorry, I can't promise you anything now”, or gives away a table that the other one may have given away too. There is no third way. This is the CAP theorem.

## CAP, without the myths

- **C**, consistency: everybody sees the newest value, as if there were only one copy.
- **A**, availability: every machine that is alive gives an answer that is no error.
- **P**, partition tolerance: it goes on when the network between the machines is cut.

People say “choose two of three”. That is misleading. Networks do get cut, so you can't choose against P. The real sentence is: **when the network is cut, choose between C and A.**

@demo cap

| | CP: rather no answer than a wrong one | AP: rather an old answer than none |
|---|---|---|
| During the cut | the side with fewer machines refuses | both sides go on |
| Afterwards | nothing to repair | the differences have to be merged |
| Take it for | money, stock, seats, who is the leader | likes, baskets, profiles, news |

! A system isn't “CP” or “AP” as a whole. One shop can be strict when paying and relaxed for the number of likes. Decide it for each kind of data.

## And on a normal day? PACELC

Cuts are rare. On all other days you pay another price: if all copies must agree, you have to wait for them. **PACELC** says it in full: if there is a **P**artition, choose **A** or **C**, **e**lse choose **L**atency or **C**onsistency. In plain words: being exact costs time, every day.

## How fresh is it? From strict to relaxed

| Promise | In plain words | Example |
|---|---|---|
| **Strong** (linearizable) | after “saved”, everybody sees it | the last seat |
| **Causal** | nobody sees an answer before the question | comments below a post |
| **Read your own writes** | at least I see my own change | my profile |
| **Monotonic reads** | time doesn't run backwards for me | a scoreboard: 3:1, then never again 2:1 |
| **Eventual** | sooner or later all are the same | number of likes |

“Eventual” usually means less than a second. The word doesn't promise how long, only that it happens if nobody writes any more.

```sort fresh | How strict does it have to be?
Taking the last ticket for a concert => Strong | Two people must not both get it.
The number of views of a video => Eventual | 10,231 or 10,240, who cares?
You change your own profile picture and go back to your page => Read your own writes | Others may see it later, but you mustn't think it failed.
Money moves from one account to the other => Strong | Money must not double or vanish.
“Seen by 14 people” under a photo => Eventual | A moment late does no harm.
```

## Voting: quorums

Without a leader you can vote. There are **N** copies. A write must reach **W** of them, and a read asks **R** of them. If **R + W > N**, the two groups overlap, so at least one machine in each reading has the newest value.

@demo quorum

The classic choice is N = 3, W = 2, R = 2. One machine may fail, and both reading and writing go on.

```problem quorum | What does this setting promise? | medium
You get N, W and R. Return three things in one text: `fresh` if each read is sure to meet the newest write, otherwise `stale`. Then how many machines may be down so that writes still work, and how many so that reads still work. For example `fresh 1 1`.
fn: String promise(int n, int w, int r)
test: 3, 2, 2 => "fresh 1 1"
test: 3, 1, 1 => "stale 2 2"
test: 3, 3, 1 => "fresh 0 2"
test: 5, 3, 3 => "fresh 2 2"
test: 5, 2, 3 => "stale 3 2"
hint: They overlap if r + w > n.
hint: Writes need w machines, so n - w may be missing.
after: W = N makes reading cheap and writing fragile. The middle way is a majority for both.
java:
String promise(int n, int w, int r) {
  return (r + w > n ? "fresh" : "stale") + " " + (n - w) + " " + (n - r);
}
```

## Who is the boss? Consensus

Several machines have to agree on **one** thing, such as who the leader is, even if some are down. **Raft** and **Paxos** are recipes for that. The heart of both: nothing counts until a **majority** has said yes. There can never be two majorities at once, so there can't be two leaders of the same term.

That is why such groups have 3, 5 or 7 machines. With 5, two may fail. A sixth adds nothing: 4 of 6 must agree then, so still only two may fail.

You nearly never build this yourself. You use etcd, ZooKeeper or Consul, or a database that has it inside.

```guess raft | A group has 7 machines and needs a majority. How many may fail, so that it still works?
answer: 3
unit: machines
within: 1.01
hint: A majority of 7 is 4.
after: 4 must be there, so 3 may fail. With 8 machines a majority is 5, so again only 3.
```

~ “For the seat I choose consistency: if I can't be sure, I'd rather show an error. For the number of likes I choose availability, and a value may be a second old.”

?* Explain the CAP theorem.
When the network between copies is cut, a system can either stay consistent and refuse some requests, or stay available and risk old or different values. Without a cut it can have both. So the choice is C or A during a partition, for each kind of data.

?* What is eventual consistency?
If nobody writes any more, all copies become equal after some time, usually less than a second. Until then readers may see old values. Good for likes, feeds and counters, not for money or the last seat.

?* What is a quorum?
The number of machines that must take part. With N copies, W for writing and R for reading, R + W > N makes sure that a read meets the newest write. Usual: 3, 2, 2.

? What does PACELC add to CAP?
The normal day. If there is a partition: availability or consistency. Else: latency or consistency. Being exact means waiting for other copies, also when nothing is broken.

? What is split brain?
After a cut, two machines both think they are the leader and take writes. A majority rule prevents it: only the side with more than half may have a leader.

? Is the C in CAP the same as the C in ACID?
No. In CAP it means that all copies show the newest value. In ACID it means that a transaction leaves the data in a valid state, following the rules of the database.

? What does a consensus algorithm such as Raft do?
It lets several machines agree on the same list of steps, even if some fail. They choose a leader by majority, and an entry counts when a majority has it.

?+ Why an odd number of machines?
4 machines need 3 for a majority and survive one failure, the same as 3 machines. The even one costs money and adds no safety.

?+ R + W > N. Is it then really always strictly consistent?
Not quite. If two writes happen at the same time, or a write only half succeeds, you can still see odd things. You also need versions and a rule for who wins. For strict guarantees take a leader or a consensus system.
