= One notebook can get lost. So three people keep the same notebook. One of them writes, the others copy. If the writer falls ill, the others vote, and one of them becomes the new writer.
## Three copies, one writer
A **replica set** is a group of servers with the same data, usually three. The **primary** takes all writes. The **secondaries** copy each change from the primary's list of changes, the **oplog**. In between, everybody asks “are you still there?” every 2 seconds.
Turn servers off and on, and see who takes over.
@demo election
> A server can only become primary with the votes of **more than half** of all members. With three members, two are enough. With two members, both are needed, so losing one stops all writes. That is why the number is odd.
| Members | Votes needed | Can lose |
|---|---|---|
| 2 | 2 | 0 |
| 3 | 2 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |
The majority also prevents two writers at once. If the network splits, only the side with more than half can have a primary. The old primary on the small side steps down.
## An election
When the secondaries have heard nothing from the primary for 10 seconds, one of them asks for votes. With default settings, a new primary is usually there after about 12 seconds. Until then, writes wait. Drivers try a failed write again once by themselves. This is called a **retryable write**.
## When is it really saved?
The **write concern** says how many members must have the change before you hear “done”.
@demo concern
| Write concern | You hear “done” when | Risk |
|---|---|---|
| `w: 0` | the message was sent | you don't even learn about errors |
| `w: 1` | the primary has it | lost if the primary fails before anybody copied it |
| `w: 'majority'` | more than half have it, safely | slower by the way to one more server |
Since version 5.0, `majority` is the default for normal replica sets.
What happens to a write that only the old primary had? When it comes back, it must follow the new primary. Its extra write is taken out again. This is a **rollback**. A write that a majority has can't be rolled back.
## Which copy do I read?
By default you read from the primary, so you see the newest data. A **read preference** can send reads to secondaries.
| Read preference | Reads from |
|---|---|
| `primary` | only the primary, the default |
| `primaryPreferred` | the primary, or a secondary if there is none |
| `secondary` | only secondaries |
| `secondaryPreferred` | a secondary, or the primary if there is none |
| `nearest` | the one that answers fastest |
! Secondaries are a little behind. This is the **replication lag**. You change your name, reload the page, and see the old name, because the read went to a secondary. For things a user has just changed, read from the primary, or use a causally consistent session with majority reads and writes.
Reading from secondaries is fine for reports. It is not a way to grow without limit: every secondary has to carry out all the writes too.
## Read concern
Read preference asks **which server**. **Read concern** asks **how sure** the data must be.
| Read concern | Gives you |
|---|---|
| `local` | what this server has now; it may be rolled back. The default |
| `majority` | only data that a majority has |
| `linearizable` | also every write finished before your read began; slow, one document |
| `snapshot` | one moment for everything, for transactions |
## The CAP question
Interviewers like it: if the network breaks, do you keep answering, or do you stay correct? With its default settings, MongoDB prefers to be **correct**. The side without a majority stops accepting writes. It is usually called a CP system. If you read from secondaries, you choose speed and accept older data.
~ “I run three members in three places. Important writes use `majority`, so a failover can't lose them. Reports may read from secondaries, because a few seconds of delay don't matter there.”
```quiz A replica set has 5 members. Two of them can't reach the other three. Who can take writes?
* The side with three | It has a majority of five, so it can keep or elect a primary.
- Both sides | Then the data would drift apart. The majority rule prevents it.
- Nobody | That would happen only if no side had three members.
```
?* What is a replica set?
A group of MongoDB servers with the same data. One primary takes the writes, the secondaries copy it, and if the primary fails, they elect a new one.
?* How does an election work?
Members check each other every 2 seconds. After 10 seconds without the primary, a secondary with recent data asks for votes. With more than half of the votes it becomes the primary.
?* What is write concern?
How many members must confirm a write before the client gets its answer. `w: 1` is only the primary, `majority` is more than half and survives a failover.
?* What is the oplog?
A special collection of fixed size with every change, in order. The secondaries read it and repeat the changes. Each entry can be repeated without harm.
?* What is the difference between replication and sharding?
Replication keeps the same data on several servers, for safety. Sharding puts different data on each server, for size and speed.
? Why should the number of members be odd?
For the majority. A fourth member doesn't allow you to lose more than three do: you still need three votes, so you can lose only one.
? What is an arbiter?
A member that votes but has no data. It helps to get a majority with less hardware. A real third copy is better, because an arbiter can't take over and can't confirm a `majority` write.
? What is replication lag, and why does it matter?
The delay until a secondary has a change. Reads from there can be old. If the lag gets longer than the oplog, the secondary has to copy everything again.
? What is a rollback?
When an old primary returns with writes that nobody else had, these writes are undone to match the new primary. Majority writes are safe from this.
? What is read preference?
A setting that says which member answers reads: `primary` by default, or secondaries for reports and nearby copies, if older data is acceptable.
?+ How do you guarantee that users see their own changes?
Read from the primary, or use a causally consistent session with `majority` for reads and writes, so a secondary answers only when it has that change.
?+ Can a write with `majority` still time out although it was done?
Yes. With `wtimeout`, you get an error when not enough members confirmed in time, but the write isn't undone. So make writes safe to repeat.
?+ How do you take one server out for maintenance?
One after the other: first the secondaries, then ask the primary to step down, and update it as the last one. The application only notices one short election.
