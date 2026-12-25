= A shop in the evening. Is the door locked? Who was here today? What did it cost? Three questions, every day.
## The bill
| You pay for | N. Virginia, December 2026 |
|---|---|
| Storage, Standard | $0.023 per GB and month (first 50 TB) |
| PUT, COPY, POST, LIST | $0.005 per 1,000 |
| GET | $0.0004 per 1,000 |
| DELETE, uploading, traffic inside the region | free |
| Traffic to the internet | about $0.09 per GB, the first 100 GB per month free |
| Fetching from IA and Glacier | per GB, see chapter 6 |
@demo bill
Play with it: for a site with many visitors, not the storage is expensive but the **traffic**. That is one more reason for CloudFront.
## Hidden costs
- **Old versions** and **unfinished uploads**: invisible in the normal list.
- **NAT gateway**: servers in a private network often reach S3 through it, and pay about $0.045 per GB. A **gateway endpoint** for S3 is free and does the same.
- **Traffic to other regions**, also through replication.
- **KMS** without Bucket Keys.
- Tiny objects in the IA classes and Glacier.
> A public bucket with a big file is an open purse: whoever downloads it a million times does it on your bill.
## Who was here?
| Tool | Answers |
|---|---|
| **CloudTrail** | who changed the bucket; with “data events” (extra cost) also who read which object |
| **Server access logs** | every request, free of charge apart from storage, but late and not guaranteed |
| **Storage Lens** | how much lies where, old versions, unfinished uploads, over all accounts |
| **Inventory** | a list of all objects, daily or weekly |
| **CloudWatch** | errors, number of requests, waiting times, with alarms |
| **Access Analyzer** | which buckets can be reached from outside |
| **Macie** | looks for personal data in objects |
! Never let the access logs write into the bucket that they watch. Each log would again make a log.
## The checklist for a new bucket
1. Block Public Access on, ACLs off (that is the default, leave it).
2. Versioning on, with a rule for old versions.
3. A rule for unfinished uploads.
4. A Deny for requests without HTTPS.
5. A role for each program, only with the actions it needs.
6. The right region, encryption with KMS if the data is sensitive.
7. Tags for the costs: which team, which project.
8. A name nobody can guess wrong, and no secrets in it. Names of buckets are not secret.
## When something goes wrong
| Symptom | First look at |
|---|---|
| `403 AccessDenied` | key right? resource with `/*`? a Deny? KMS key? Block Public Access? |
| `404` although it was there | delete marker? wrong region or prefix? capital letters? |
| `301 PermanentRedirect` | wrong region |
| `503 SlowDown` | too many requests per prefix, wait and repeat |
| `RequestTimeTooSkewed` | the clock of your computer is wrong by more than 15 minutes |
| `SignatureDoesNotMatch` | the link was changed, or another method or header |
| Browser: “blocked by CORS” | the CORS rule of the bucket |
## Somebody has your keys
Act in this order: switch off the key, look into CloudTrail what was done with it, end the sessions of the role, bring deleted objects back from versions, and only then find the hole. Against blackmailers help Object Lock and a copy in **another account**, whose keys are not lying on the same server.
~ “I watch three things: access with CloudTrail and Access Analyzer, costs with Storage Lens and tags, and errors with CloudWatch. The usual surprises on the bill are old versions, unfinished uploads, and traffic through a NAT gateway.”
```task r1 | Security check: which of the four switches of Block Public Access is off in `asha-app`? Switch all four on.
hint: get-public-access-block shows them. put-public-access-block wants all four: BlockPublicAcls=true,IgnorePublicAcls=true,…
given: aws s3 mb s3://asha-app ;; aws s3api put-public-access-block --bucket asha-app --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=true
sol:
aws s3api put-public-access-block --bucket asha-app --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```
```task r2 | How many objects lie under `logs/` in `asha-app`, and how big are they together? Use `aws s3 ls` with a summary.
hint: --recursive --summarize.
given: aws s3 mb s3://asha-app ;; echo one | aws s3 cp - s3://asha-app/logs/1.txt ;; echo three | aws s3 cp - s3://asha-app/logs/2.txt ;; echo x | aws s3 cp - s3://asha-app/x.txt
sol:
aws s3 ls s3://asha-app/logs/ --recursive --summarize
```
```quiz Servers in a private network load 10 TB per month from S3 in the same region. The bill shows $450 for a “NAT gateway”. What do you do?
* Set up a gateway endpoint for S3 | It is free, and the traffic no longer runs through the NAT gateway.
- Move the bucket to another region | Then traffic between regions is added.
- Take Standard-IA | It lowers the storage price, but reading costs extra.
```
?* What do you pay for with S3?
Storage per class, requests, fetching from cheaper classes, traffic out, and extras such as replication or KMS. Uploading is free.
?* How do you lower the costs of S3?
First look with Storage Lens. Then lifecycle rules, old versions, unfinished uploads, the right class, CloudFront in front, and a gateway endpoint instead of NAT.
?* How do you secure a bucket?
Block Public Access, no ACLs, roles with few rights, HTTPS only, encryption, versioning, logs, and Access Analyzer.
? How do you find out who deleted an object?
With CloudTrail data events, if they were switched on before. Otherwise perhaps in the server access logs.
? What is the difference between CloudTrail and server access logs?
CloudTrail is reliable, knows the identity, and costs for data events. Access logs are cheap and detailed, but come late and may have gaps.
? What is a gateway endpoint?
A free way from your VPC to S3 inside the AWS network, without a NAT gateway and without the internet.
? What do you do if a key has leaked?
Switch it off at once, look at what happened, restore from versions, then change to roles.
?+ Do you pay for requests that are refused?
Since May 2024 you don't pay for most 403 and other errors that come from strangers outside of your account.
