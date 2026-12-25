Read this the evening before.
## The big picture
- S3 is **object storage over HTTP**: bucket, key, whole objects. No folders, no partial updates.
- **Strongly consistent** since December 2020. No locks: last writer wins, unless you write conditionally.
- **Eleven nines** of durability, in at least three zones. It doesn't protect you from your own mistakes. Versioning does.
- Closed at the beginning. **An explicit Deny always wins.**
- You pay for storage, requests, fetching and traffic out.
## Numbers
| What | How much |
|---|---|
| Largest object | about 50 TB (one PUT: 5 GB) |
| Multipart | 10,000 parts, 5 MB to 5 GB, advised from 100 MB |
| Requests per second and prefix | 3,500 writes, 5,500 reads |
| One page of a list | 1,000 keys |
| Presigned URL | at most 7 days |
| Tags per object | 10 |
| Own metadata | 2 KB |
| Smallest billed size in IA and Glacier Instant | 128 KB |
## Which class?
| How it is read | Class |
|---|---|
| often | Standard |
| nobody knows | Intelligent-Tiering |
| about once a month, at once | Standard-IA |
| the same, and I can make it again | One Zone-IA |
| about once a quarter, at once | Glacier Instant |
| once or twice a year, hours are fine | Glacier Flexible |
| hopefully never | Deep Archive |
| all the time, under 10 ms | Express One Zone |
## Words you must be able to explain
| Word | In one line |
|---|---|
| delete marker | hides the object, the versions stay |
| Object Lock | nobody may delete it until a date |
| lifecycle rule | cheaper class or deletion after some days |
| presigned URL | a signed ticket for one request and a short time |
| Block Public Access | overrules every public policy |
| OAC | only my CloudFront may read the bucket |
| SSE-KMS | a second lock with its own rights and a log |
| CORS | a rule for browsers, not access control |
| replication | copies new objects, asynchronously, needs versioning |
| idempotent | doing it twice changes nothing |
## One-line answers
- **IAM or bucket policy?** What may I do, or who may come in.
- **403, but I have the right?** `/*`, a Deny, KMS, Block Public Access, or the key doesn't exist.
- **Safe overwriting?** `If-Match` with the ETag.
- **Only the first one?** `If-None-Match: *`.
- **Website?** Private bucket, CloudFront, OAC, fingerprints in file names.
- **Upload from the browser?** The server signs, the browser sends directly.
- **Bill too high?** Old versions, unfinished uploads, traffic, NAT gateway.
- **Events?** At least once, not in order. Queue in between, worker idempotent.
## Rules to know by heart
```policy Only HTTPS
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Deny",
    "Principal": "*",
    "Action": "s3:*",
    "Resource": ["arn:aws:s3:::asha-app", "arn:aws:s3:::asha-app/*"],
    "Condition": { "Bool": { "aws:SecureTransport": "false" } }
  }]
}
? asha GetObject asha-app/a.txt http
```
```life Clean up
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "NoncurrentVersionExpiration": { "NoncurrentDays": 30 },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
  }]
}
? plan.txt 1M old=10
? film.mp4 1G upload
```
