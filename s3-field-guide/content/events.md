= A letter box with a bell. As soon as a letter falls in, it rings, and somebody goes and does something with it. Nobody has to look into the box every five minutes.
## Something happened
S3 can report: an object was created, deleted, restored, moved to another class. This is an **event notification**.
| Goes to | Good for |
|---|---|
| **Lambda** | a small function per object, for example a thumbnail |
| **SQS** (a queue) | many objects; workers fetch them at their own speed |
| **SNS** | several listeners get the same news |
| **EventBridge** | finer filters, many targets, repeat old events |
```show What Lambda gets (shortened)
{ "Records": [{
    "eventName": "ObjectCreated:Put",
    "s3": {
      "bucket": { "name": "asha-photos" },
      "object": { "key": "uploads/my+photo.jpg", "size": 120000, "eTag": "9f2c…", "sequencer": "0055AED6DCD90281E5" }
    } }] }
```
The event only says **that** something is there. The content you fetch yourself. And the key is encoded as in a web address: a space arrives as `+`.
## Three rules
1. **At least once.** The same event can come twice. So the work must be **idempotent**: doing it twice gives the same result as doing it once.
2. **Not in order.** “Created” and “deleted” can overtake each other. The `sequencer` tells you which is newer, for the same key.
3. **Usually within seconds**, but sometimes a minute or more.
@demo loop
! The most expensive beginner's mistake: a Lambda function reads from a bucket and writes its result **into the same bucket**. That is a new object, so a new event, so again the function, without end. Use a second bucket, or at least another prefix.
> Put a queue in between if more than a few objects may come at once. If the function fails, the message stays, and after some tries it goes to a dead-letter queue. Nothing gets lost.
## A copy somewhere else: replication
**Replication** copies new objects to another bucket by itself, in the background.
| | Same region (SRR) | Another region (CRR) |
|---|---|---|
| For | collecting logs, a second account | a disaster in one region, users far away, laws |
| Costs | storage and requests | also traffic between regions |
@demo replicate
What you have to know:
- **Both buckets need versioning.**
- Only **new** objects are copied. For old ones there is Batch Replication.
- Delete markers are only copied if you want it. Deleting a version for good is **never** copied. That protects from a blackmailer.
- Most objects arrive within 15 minutes. With **Replication Time Control** there is a promise for this, for extra money.
> Replication isn't a backup on its own: if somebody overwrites a file with nonsense, the nonsense is copied too. Versioning in the target bucket helps.
## Work on millions of objects
**S3 Batch Operations** takes a list (for example from S3 Inventory) and does one thing to each object: copy, tag, restore, call a function. With progress and a report at the end.
~ “Uploads trigger events. I put SQS between S3 and the workers, because events come at least once and sometimes in bundles. The worker is idempotent, and writes into another bucket so that there is no loop.”
```quiz A function makes thumbnails and writes them into the bucket that triggers it. What happens?
* It triggers itself again and again | Each thumbnail is a new object. Use a second bucket or a filter on the prefix.
- Nothing, S3 knows its own functions | S3 only sees “object created”.
- The thumbnail replaces the photo | Only if the key is the same. And even then there would be a new event.
```
```quiz You switch on replication today. Is the photo from last year in the other bucket tomorrow?
* No | Only new objects are copied. For existing ones start a Batch Replication job.
- Yes, everything is copied | This would be expensive, so S3 doesn't do it on its own.
- Yes, but only the newest version | Not this one either.
```
?* How do you react when a file is uploaded?
With event notifications to Lambda, SQS, SNS or EventBridge. For many files a queue in between.
?* What guarantee do S3 events give?
At least once, and without a fixed order. So the receiver must be idempotent, and look at the `sequencer` if order matters.
?* What are CRR and SRR?
Replication to another region or in the same one. Asynchronous, only for new objects, and both buckets need versioning.
? How do you prevent an endless loop with Lambda?
Write into another bucket, or filter by prefix and write outside of it.
? How do you make image processing idempotent?
Take the key and the version or ETag as the name of the result. A second run then writes the same thing to the same place.
? Are deletions replicated?
Delete markers only if you switch it on. Deleting a version for good never.
? Notifications or EventBridge?
Direct notifications are simple and free of extra cost. EventBridge has finer filters, more targets, and an archive to repeat old events.
? How do you change ten million objects?
With S3 Batch Operations and a list from Inventory.
?+ How does S3 stay reachable if a whole region fails?
Replication in both directions, and a Multi-Region Access Point in front: one address, and a switch that sends all requests to the healthy region.
