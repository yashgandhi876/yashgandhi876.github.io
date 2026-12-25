= Now you play the architect. Read the task, think for two minutes, say your answer out loud. Then compare.
## Design: photos for a million users
**“Build the storage for an app where people upload and show photos.”**
@demo design
1. **Upload**: the server checks the user and signs a PUT. The browser sends directly to `asha-uploads`, key `user-7/<random>.jpg`.
2. **Processing**: event, queue, worker. It checks the type and size, removes the place from the photo, makes three sizes, and writes to `asha-photos`. If it comes twice, it writes the same thing again.
3. **Facts**: who, when, which key, how many likes: in a database. Never ask S3 for this.
4. **Showing**: CloudFront with OAC. Names with a fingerprint, cached for a year. Private photos with signed links.
5. **Costs**: originals after 60 days to Glacier Instant, thumbnails stay in Standard, uploads that nobody finished go after 7 days.
6. **Deleting**: the user deletes the account, so delete by the prefix `user-7/`, also old versions, and tell the CDN.
What interviewers like to ask next: What if the worker is down? (The queue waits.) What if ten million people see one photo? (The CDN.) What if somebody uploads a film as `.jpg`? (Check the content, not the name.)
## Design: a backup that survives a blackmailer
- Copy to **another account**, better also another region.
- There **versioning and Object Lock** in Compliance mode for 30 days.
- The servers may only **write**, not delete and not change rules.
- After 30 days to Deep Archive, after a year gone.
- And the point that most people forget: **practise bringing it back**, twice a year, with a stopwatch.
## Design: logs from a thousand servers
Collect first, then write: one file per 5 minutes or 100 MB, not one per line. Key: `logs/year=2026/month=12/day=01/server-17-0830.parquet`. Ask with Athena. After 30 days IA, after a year gone.
## Practice: everything together
```task p1 | A colleague ran `rm --recursive` on `asha-docs`. Versioning was on. `a.txt` and `b.txt` are hidden. Bring **both** back.
hint: List the DeleteMarkers with key and id. Then delete each marker with its version id. In this page you can type the ids.
given: aws s3 mb s3://asha-docs ;; aws s3api put-bucket-versioning --bucket asha-docs --versioning-configuration Status=Enabled ;; echo A | aws s3 cp - s3://asha-docs/a.txt ;; echo B | aws s3 cp - s3://asha-docs/b.txt ;; aws s3 rm s3://asha-docs --recursive
sol:
A=$(aws s3api list-object-versions --bucket asha-docs --prefix a.txt --query 'DeleteMarkers[0].VersionId' --output text)
aws s3api delete-object --bucket asha-docs --key a.txt --version-id $A
B=$(aws s3api list-object-versions --bucket asha-docs --prefix b.txt --query 'DeleteMarkers[0].VersionId' --output text)
aws s3api delete-object --bucket asha-docs --key b.txt --version-id $B
```
```task p2 | Move all `.log` files from `asha-app` to the prefix `old/` in `asha-archive`, in the class `DEEP_ARCHIVE`. The other files stay where they are.
hint: mv --recursive with --exclude "*" --include "*.log" and --storage-class.
given: aws s3 mb s3://asha-app ;; aws s3 mb s3://asha-archive ;; echo 1 | aws s3 cp - s3://asha-app/a.log ;; echo 2 | aws s3 cp - s3://asha-app/b.log ;; echo 3 | aws s3 cp - s3://asha-app/c.txt
sol:
aws s3 mv s3://asha-app s3://asha-archive/old --recursive --exclude "*" --include "*.log" --storage-class DEEP_ARCHIVE
```
```task p3 | List the keys in `asha-app` that are bigger than 1,000 bytes, as a JSON list. Use `list-objects-v2` with `--query`.
hint: A filter in a query looks like this: Contents[?Size > `1000`].Key
given: aws s3 mb s3://asha-app ;; truncate -s 2K big.bin ;; truncate -s 5K huge.bin ;; echo x > small.txt ;; aws s3 cp big.bin s3://asha-app/ ;; aws s3 cp huge.bin s3://asha-app/ ;; aws s3 cp small.txt s3://asha-app/
sol:
aws s3api list-objects-v2 --bucket asha-app --query 'Contents[?Size > `1000`].Key'
```
```lifetask p4 | The backup bucket: files under `daily/` go to Glacier Flexible (`GLACIER`) after 30 days and are deleted after 400 days. Files under `yearly/` go to `DEEP_ARCHIVE` after 1 day and stay. Two rules.
hint: Each rule has its own Filter with a Prefix.
test: daily/1.zip 1G
test: yearly/2025.zip 1G
test: other/x.zip 1G
start:
{
  "Rules": [
    { "ID": "daily", "Status": "Enabled", "Filter": { "Prefix": "daily/" } },
    { "ID": "yearly", "Status": "Enabled", "Filter": { "Prefix": "yearly/" } }
  ]
}
sol:
{
  "Rules": [
    {
      "ID": "daily", "Status": "Enabled", "Filter": { "Prefix": "daily/" },
      "Transitions": [{ "Days": 30, "StorageClass": "GLACIER" }],
      "Expiration": { "Days": 400 }
    },
    {
      "ID": "yearly", "Status": "Enabled", "Filter": { "Prefix": "yearly/" },
      "Transitions": [{ "Days": 1, "StorageClass": "DEEP_ARCHIVE" }]
    }
  ]
}
```
```policytask p5 | Two accounts. The role of the partner (`arn:aws:iam::444455556666:role/partner`) may upload to `asha-inbox/partner/`, and only there. It may not read or list anything. Only over HTTPS.
hint: Allow PutObject for the partner's role, and a Deny for aws:SecureTransport false.
test: partner PutObject asha-inbox/partner/1.csv → yes
test: partner PutObject asha-inbox/partner/1.csv http → no
test: partner PutObject asha-inbox/other/1.csv → no
test: partner GetObject asha-inbox/partner/1.csv → no
test: partner ListBucket asha-inbox → no
test: anyone PutObject asha-inbox/partner/1.csv → no
sol:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::444455556666:role/partner" },
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::asha-inbox/partner/*"
    },
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": ["arn:aws:s3:::asha-inbox", "arn:aws:s3:::asha-inbox/*"],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } }
    }
  ]
}
```
?* How would you design file uploads for a web app?
Signed uploads straight to S3, the server chooses the key, an event and a queue for checking, the facts in a database, and CloudFront for showing.
?* How do you move 100 TB into S3?
Over the network with parallel uploads or AWS DataSync, if the line is good: 100 TB at 1 Gbit/s take about ten days. If not, a way with disks.
? Files in the database or in S3?
In S3, and only the key in the database. Databases are expensive for big files, and get slow backups.
? How do you keep the database and S3 in step?
Upload first, then write the row. What was uploaded without a row is cleaned up later by a job or a lifecycle rule on a prefix for unconfirmed files.
? How do you delete all data of one user?
Keep it under a prefix of the user. Delete all versions, not only the newest, and think of replicas, caches and backups.
? How do you serve files to users in several countries?
CloudFront. If laws demand it, one bucket per region, and the app chooses.
? How do you test code that uses S3?
Against a stand-in such as LocalStack or MinIO, or a separate test bucket with a rule that deletes everything after a day.
?+ S3 or your own storage such as MinIO?
S3: no operation, eleven nines, pay per use. Your own: full control and perhaps cheaper with very much traffic, but you look after disks, copies and updates.
