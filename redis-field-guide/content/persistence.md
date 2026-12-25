= Everything is in your head, and at night you forget it. There are two ways: take a **photo** of the desk every evening, or keep a **diary** of every single step. The photo is quickly looked at, but shows yesterday evening. The diary knows everything, but takes long to read.
## Memory forgets
If the power goes, the memory is empty. Redis has two ways to write to disk:
| | RDB (photo) | AOF (diary) |
|---|---|---|
| What is written | everything, at certain times | each command that changes something |
| Size | small | bigger |
| Restart | fast | slower |
| What can be lost | all since the last photo, often minutes | usually at most about a second |
| Good for | backups, copies | not losing much |
AOF stands for **append-only file**.
@demo crash
## RDB: the photo
How can Redis take a photo while everybody goes on writing? It makes a copy of its process (**fork**). Parent and child share the same memory. Only when the parent changes a page is this page copied (**copy-on-write**). The child writes the state of that moment to disk in peace.
The catch: with much writing, a lot gets copied. In the worst case Redis needs twice the memory for a moment. So don't fill the machine completely.
```redis When is a photo taken?
CONFIG GET save
```
Read it in pairs: after 3600 seconds if at least 1 key has changed, after 300 seconds if 100, after 60 if 10,000.
## AOF: the diary
Each writing command is added to a file. But the operating system keeps new lines in memory for a while. `appendfsync` says when they really go to the disk:
| Setting | Lost in a power cut | Speed |
|---|---|---|
| `always` | nearly nothing | slow |
| `everysec` (usual) | about one second | fast |
| `no` | what the system hasn't written yet | fastest |
```redis Look and change
CONFIG GET appendonly
CONFIG SET appendonly yes
CONFIG GET appendonly
CONFIG GET appendfsync
```
The diary grows. A counter that went up a thousand times is a thousand lines. So now and then Redis writes a new, short diary that leads to the same state (**rewrite**): one line `SET counter 1000`.
Today the AOF begins with a photo and goes on as a diary. So you get both: a quick start and little loss.
## What do you choose?
| Use | Setting |
|---|---|
| Pure cache | nothing, or only RDB |
| Sessions, queues | AOF with `everysec` |
| Important data | both, plus replicas and backups elsewhere |
~ “RDB is a snapshot: compact, quick to load, but I lose the time since the last one. AOF logs each write, with `everysec` I lose about a second. I take both if the data matters, and copy the RDB files somewhere else.”
! A replica is not a backup. A wrong `FLUSHALL` reaches it within a millisecond.
```task e1 | Turn the diary on, and make it write to the disk every second.
hint: CONFIG SET appendonly … and CONFIG SET appendfsync …
given: CONFIG SET appendfsync no
then: CONFIG GET appendonly ; CONFIG GET appendfsync
state: then
sol:
CONFIG SET appendonly yes
CONFIG SET appendfsync everysec
```
```quiz RDB takes a photo every 5 minutes. The server loses power 4 minutes after the last one. What is there after the restart?
* The state of 4 minutes ago | All changes since the photo are gone.
- Everything | Only an AOF with always comes close to this.
- Nothing | The last photo is still on the disk.
```
?* What is the difference between RDB and AOF?
RDB saves everything from time to time: compact, fast start, loses the time since the last photo. AOF writes down each change: safer, bigger. Both together is the usual choice for data that matters.
?* Can Redis lose data?
Yes. With RDB minutes, with AOF `everysec` about a second. And because replicas are updated a little later, also at a failover.
?* How does Redis save without stopping?
It forks. The child writes the snapshot, the parent goes on answering. The operating system copies only the pages that change.
? What does the fork cost?
A short pause that grows with the size of the memory, and additional memory for changed pages. Big servers with much writing notice it.
? What is an AOF rewrite?
A new, shorter file with the same final state. It happens in the background.
? What do you choose for a pure cache?
No persistence, or only RDB, so that it isn't completely cold after a restart.
? Is a replica a backup?
No. Mistakes are copied too. A backup lies elsewhere and is from an earlier time.
?+ What does `WAIT` do?
`WAIT 1 100` waits until at least one replica has received the last writes, or 100 ms are over. It makes loss less likely, but not impossible.
