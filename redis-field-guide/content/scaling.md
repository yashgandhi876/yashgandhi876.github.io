= A popular recipe book. First you make copies, so that more people can read (**replicas**). Then you want someone who names a new main book if the old one burns (**Sentinel**). And when the book gets too thick, you split it into volumes A to F, G to M and so on (**cluster**).
## Replicas: copies that follow
One server is the **primary** (older word: master). It takes the writes. The **replicas** get each change and can answer reads.
The primary doesn't wait for them: replication is **asynchronous**. Two things follow:
- A replica may be a moment behind. If you write and then read from a replica, you may see the old value.
- If the primary dies, its last writes may never have reached a replica. They are gone.
How a new replica starts: it gets a photo (RDB), then everything that happened since then, and after that each change. After a short break it only fetches what it missed (**partial resync**).
## Sentinel: someone who watches
Three or more small programs watch the primary. If a majority agrees that it's dead, they make a replica the new primary, and tell the apps its address.
@demo failover
Why three? With two, nobody can have a majority if one is cut off. And a single watcher might just have a bad line itself.
## Cluster: split the data
If the data doesn't fit on one server any more, or one server can't bear the writes, you split. A **Redis Cluster** has **16,384 slots**. Each key belongs to one slot, and each server owns some of the slots.
```redis Which slot?
CLUSTER KEYSLOT user:7
CLUSTER KEYSLOT user:8
CLUSTER KEYSLOT {user:7}:cart
CLUSTER KEYSLOT {user:7}:orders
```
The slot is a checksum of the key (CRC16) modulo 16,384. If there are curly braces, only the part **inside** counts. This is a **hash tag**, and brings keys together that you need together.
@demo cluster
**Why together?** `MGET`, `SINTER`, `MULTI` and scripts only work if all their keys are in the same slot. Otherwise: `CROSSSLOT Keys in request don't hash to the same slot`.
If a client asks the wrong server, it gets `MOVED 2780 10.0.0.3:6379`. A good client remembers the map and asks the right one at once.
**Why slots, and not simply “checksum modulo number of servers”?** Then one more server would move nearly all keys. With slots you only move some slots to the new one. The keys never change their slot.
Each part has its own replicas. If a primary fails, the others in the cluster choose one of its replicas. So a cluster needs no Sentinel. The usual smallest size: three primaries with one replica each.
| | Replicas | Sentinel | Cluster |
|---|---|---|---|
| More reads | yes | yes | yes |
| Survives a failure by itself | no | yes | yes |
| More data, more writes | no | no | **yes** |
| Commands on any keys | yes | yes | only within a slot |
~ “Replicas scale reads, Sentinel adds automatic failover, Cluster adds sharding with 16,384 hash slots. I only take a cluster when one machine isn't enough, because it limits multi-key commands.”
## First bigger, then more
One server with 100 GB and some 100,000 commands per second is a lot. Many teams never need a cluster. The makers of the big cloud services sell it as a switch, but the rule about slots stays.
```task k1 | In a cluster you want to read the name and the points of user 7 with one `MGET`. Store `Asha` and `250` under two keys so that both are in the same slot. Take `user:7` as the hash tag, and `:name` and `:points` behind it.
hint: The part in braces decides: {…}:name
then: MGET {user:7}:name {user:7}:points
sol:
MSET {user:7}:name Asha {user:7}:points 250
```
```quiz You write to the primary and read from a replica at once. You get the old value. Is that a bug?
* No, replication is asynchronous | If you need your own write at once, read from the primary.
- Yes, the replica is broken | It is only a moment behind.
- Yes, SET must wait for the replicas | It doesn't. WAIT can do that if you ask for it.
```
?* How does replication work in Redis?
A replica first gets a full copy and then each change. The primary doesn't wait for it, so a replica can be behind.
?* What is the difference between Sentinel and Cluster?
Sentinel watches one primary with its replicas and organises the change if it fails. A cluster also splits the data over several primaries, and does the change by itself.
?* What are hash slots?
16,384 compartments. `CRC16(key) mod 16384` says which one a key belongs to. Servers own slots, and to grow you move slots.
?* What is a hash tag?
The part in `{ }` in a key. Only it decides on the slot. So `{user:7}:cart` and `{user:7}:orders` lie together, and commands with both work.
? Why are there writes that get lost at a failover?
The primary had said OK, but died before the replica got the change. The new primary doesn't know it.
? What is a split brain, and what helps?
A cut in the network leaves two primaries. The old one goes on taking writes that are thrown away later. `min-replicas-to-write 1` makes it stop when it no longer sees a replica.
? What do `MOVED` and `ASK` mean?
`MOVED`: this slot now belongs to another server, remember it. `ASK`: the slot is just being moved, ask over there only this once.
? Why exactly 16,384 slots?
Enough for about 1000 servers, and small enough: each server tells the others in 2 KB which slots it has.
?+ How is this different from consistent hashing?
There, keys and servers lie on a ring, and each key goes to the next server. Here there is a fixed table of slots. Both avoid moving everything when one server is added.
