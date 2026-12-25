= A safe-deposit box. Your papers lie locked in the bank. The question is only: who keeps the key? The bank, a separate key office that writes down every visit, or you yourself.
## On the way, and at rest
- **On the way** (in transit): HTTPS. Force it with a Deny in the bucket policy, as in chapter 8.
- **At rest**: how the bytes lie on the disk. Since January 2023 S3 encrypts **every** new object, at no cost. You don't have to do anything.
## Who has the key?
| | The key belongs to | Good because | Remember |
|---|---|---|---|
| **SSE-S3** | S3 | free, the default, nothing to do | no log of who used the key |
| **SSE-KMS** | you, inside AWS KMS | own rights, a log of each use, can be switched off | costs per request, has limits |
| **DSSE-KMS** | like KMS, but two layers | for very strict rules | slower and more expensive |
| **SSE-C** | you send it with every request | AWS never stores it | lose the key, lose the data; off by default in new buckets since April 2026 |
| **Client-side** | you, before the upload | S3 only ever sees nonsense | you must do everything yourself |
SSE means “server-side encryption”: S3 encrypts when it writes, and decrypts when it reads. Whoever is allowed to read sees normal content.
```s3 Look at it
aws s3 mb s3://asha-safe
echo secret > a.txt
aws s3api put-object --bucket asha-safe --key a.txt --body a.txt --query ServerSideEncryption
aws s3api put-object --bucket asha-safe --key b.txt --body a.txt --server-side-encryption aws:kms --query ServerSideEncryption
```
## Why KMS, if S3 already encrypts?
Because then there are **two locks**. To read, you need the right for the object **and** the right `kms:Decrypt` for the key. If a bucket is opened by mistake, strangers still can't read. And every use of the key is in the log.
@demo envelope
**Envelope encryption**: each object gets its own small data key. This one is encrypted with the big key in KMS and lies beside the object. The big key never leaves KMS.
! With KMS every read and write also asks KMS. This costs money and has a limit per second. Switch on **S3 Bucket Keys**: S3 then keeps a key for a short time, and asks up to 99% less.
## What encryption at rest does not do
It protects against somebody who steals a disk. It doesn't protect against a policy that is too open: whoever may read gets the content in clear text. Most leaks come from wrong rights, not from missing encryption.
> A sentence for interviews: “Encryption at rest is the minimum. The real question is who may use the key.”
~ “S3 encrypts everything with SSE-S3 by default. For sensitive data I take SSE-KMS with my own key: a second permission, a log, and I can switch the key off. With Bucket Keys, so that KMS doesn't get expensive.”
```policytask e1 | Nobody may upload to `asha-safe` without KMS. The requests say it with `sse=aws:kms`. Everybody in the account may already do everything else.
hint: Deny PutObject if s3:x-amz-server-side-encryption is not "aws:kms": StringNotEquals.
test: asha PutObject asha-safe/a.txt sse=aws:kms → yes
test: asha PutObject asha-safe/a.txt sse=AES256 → no
test: asha PutObject asha-safe/a.txt → no
test: asha GetObject asha-safe/a.txt → yes
start:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::111122223333:root" },
    "Action": "s3:*",
    "Resource": "arn:aws:s3:::asha-safe/*"
  }]
}
sol:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:root" },
      "Action": "s3:*",
      "Resource": "arn:aws:s3:::asha-safe/*"
    },
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::asha-safe/*",
      "Condition": { "StringNotEquals": { "s3:x-amz-server-side-encryption": "aws:kms" } }
    }
  ]
}
```
In real life you would rather set KMS as the **default** of the bucket. Then uploads without the word also get it. But this Deny would refuse them.
```quiz A user has s3:GetObject for an object with SSE-KMS, but gets “Access Denied”. What is missing?
* The right kms:Decrypt for the key | With KMS there are two locks.
- The user must send the key | That is SSE-C.
- The object must be decrypted first | S3 does this while reading, if the user may use the key.
```
?* Which kinds of encryption does S3 have?
On the way: TLS. At rest: SSE-S3, SSE-KMS, DSSE-KMS and SSE-C. And client-side, before the upload.
?* What is the default today?
SSE-S3 with AES-256, for all new objects since January 2023, at no cost.
?* SSE-S3 or SSE-KMS?
SSE-S3 is free and simple. SSE-KMS gives your own rights on the key, a log of each use, and a way to switch it off. For that it costs per request.
? What is envelope encryption?
A data key encrypts the object, and a main key in KMS encrypts the data key. So KMS never handles the big data, and the main key never leaves it.
? What are S3 Bucket Keys?
A short-lived key per bucket. S3 then asks KMS far less often, up to 99% less, and that saves money.
? Why is SSE-C off by default now?
Hardly anybody uses it, and blackmailers used it: with stolen access keys they encrypted objects with a key that only they knew.
? How do you force HTTPS?
A Deny in the bucket policy if `aws:SecureTransport` is false.
?+ What happens if you delete the KMS key?
All objects with it are unreadable forever. So KMS waits 7 to 30 days before it really deletes. Disabling is the safer first step.
