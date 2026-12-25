= A notice board in the office. If you pin up a new note, everybody who looks after that sees the new one. But if two people come at the same moment with two different notes, the later one covers the earlier one, and nobody notices.
## Read after write
Since December 2020 S3 is **strongly consistent**: when a PUT or DELETE was successful, every GET, HEAD and LIST after that sees it. In all regions, at no extra cost, without a setting.
! Many old articles and interview lists still say “eventual consistency for overwrites”. This was true before December 2020. Say the new answer, and that you know the old one.
What still takes a moment: **settings** of the bucket, such as versioning or policies. After switching on versioning, AWS advises to wait about 15 minutes before writing. And caches in front, such as CloudFront, have their own expiry.
## Two write at the same time
S3 has no lock. If two PUTs run for the same key, the one that S3 dates later wins. **Last writer wins.** You never see a mixture: an object is either the old one or the new one.
@demo lost
The danger is the pattern “read, change, write back”. Two do it at once, and one change is lost.
## Conditional writes
The **ETag** is the fingerprint of the content. With it you can say: only write if nobody was faster.
| Condition | Means | If not: |
|---|---|---|
| `If-None-Match: *` | only if the key doesn't exist yet | `412 Precondition Failed` |
| `If-Match: "etag"` | only if it is still the version I read | `412 Precondition Failed` |
```s3 Only the first may write
aws s3 mb s3://asha-jobs
echo "worker 1" > me.txt
aws s3api put-object --bucket asha-jobs --key lock.txt --body me.txt --if-none-match '*' --query ETag
aws s3api put-object --bucket asha-jobs --key lock.txt --body me.txt --if-none-match '*'
```
```s3 Only if nobody was faster
aws s3 mb s3://asha-jobs
echo '{"stock": 5}' > stock.json
aws s3 cp stock.json s3://asha-jobs/stock.json
OLD=$(aws s3api head-object --bucket asha-jobs --key stock.json --query ETag --output text)
echo '{"stock": 4}' > ben.json
aws s3 cp ben.json s3://asha-jobs/stock.json
echo '{"stock": 3}' > asha.json
aws s3api put-object --bucket asha-jobs --key stock.json --body asha.json --if-match "$OLD"
```
Ben was faster. Asha gets an error instead of silently deleting Ben's change. Now Asha reads again and tries again. This is **optimistic locking**, the same idea as a version number in a database.
If two such writes run at the same moment, S3 may also answer `409 Conflict`. Then simply try again.
> With this S3 can choose a leader or guard a counter without a database. Tools such as Terraform use it to lock their state file in S3.
## Did it arrive in one piece?
Every upload can carry a **checksum**. S3 calculates its own and refuses the object if they differ. New tools do this by themselves, usually with CRC64NVME or CRC32.
The ETag is often the MD5 of the content, but not always: with multipart uploads, and with KMS encryption, it is something else. So use the ETag to ask “has it changed?”, and a checksum to ask “is it correct?”.
```s3 An ETag is a fingerprint
aws s3 mb s3://asha-jobs
echo same > a.txt
echo same > b.txt
aws s3 cp a.txt s3://asha-jobs/
aws s3 cp b.txt s3://asha-jobs/
aws s3api list-objects-v2 --bucket asha-jobs --query 'Contents[].[Key,ETag]'
```
~ “S3 is strongly consistent since the end of 2020. But it has no locks: last writer wins. If two may write the same key, I use conditional writes with If-Match or If-None-Match, or I give each write its own key.”
```task c1 | Two servers may start the nightly job. Write `me.txt` to `asha-jobs` under the key `jobs/2026-12-01`, but only if nobody did it yet.
hint: put-object with --if-none-match.
given: aws s3 mb s3://asha-jobs ;; echo "server A" > me.txt
then: echo other > x.txt ;; aws s3api put-object --bucket asha-jobs --key jobs/2026-12-01 --body x.txt --if-none-match '*'
sol:
aws s3api put-object --bucket asha-jobs --key jobs/2026-12-01 --body me.txt --if-none-match '*'
```
```task c2 | Put `new.json` over `config.json` in `asha-jobs`, but only if the object is still the one that you see now. Fetch the ETag first, into a variable.
hint: E=$(aws s3api head-object … --query ETag --output text), then --if-match "$E".
given: aws s3 mb s3://asha-jobs ;; echo '{"v":1}' | aws s3 cp - s3://asha-jobs/config.json ;; echo '{"v":2}' > new.json
sol:
E=$(aws s3api head-object --bucket asha-jobs --key config.json --query ETag --output text)
aws s3api put-object --bucket asha-jobs --key config.json --body new.json --if-match "$E"
```
```quiz A program overwrites an object and reads it 5 milliseconds later. What does it get in 2026?
* Always the new content | Strong read-after-write consistency, also for overwrites and lists.
- Sometimes the old content | That was so until December 2020.
- An error until all copies are done | S3 only confirms the write when it is safe.
```
?* What consistency does S3 have?
Strong read-after-write consistency for PUT, DELETE and LIST, since December 2020. Before that, overwrites and deletes were only eventually consistent.
?* What happens if two clients write the same key at the same time?
Last writer wins. No mixture, but also no error, unless you use conditional writes or versioning.
? What is an ETag?
A fingerprint of the content. For simple uploads usually the MD5. For multipart uploads it is calculated from the parts and has `-N` at the end.
? How can you build a lock with S3?
Write a key with `If-None-Match: *`. Only the first one succeeds. You also need a plan for owners that crash, for example a time inside the object.
? What do 412 and 409 mean on a conditional write?
412: the condition is not true, somebody was faster. Read again and decide. 409: two writes collided at this moment. Try again.
? How do you check that a file arrived correctly?
Send a checksum. S3 calculates it too, and refuses the upload if it doesn't match. It is stored, so you can check later.
? Are changes of the bucket settings also strongly consistent?
No. Policies, versioning and lifecycle rules can take some minutes until they work everywhere.
?+ Can you delete conditionally?
Yes, `DELETE` with `If-Match` only deletes if the ETag still fits. And with a bucket policy you can force all clients to write conditionally.
