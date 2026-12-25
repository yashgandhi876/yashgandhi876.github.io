= An office building with a guard. Everybody has a staff card that says where they may go. Every room has a list on the door. If neither card nor list says yes, you stay outside. And if one of them says “never this person”, then no other yes helps.
## Closed at the beginning
A new bucket is private. Only the account that owns it gets in. You open it on purpose, with **policies**: short JSON texts.
| | Policy of a user or role | Bucket policy |
|---|---|---|
| Hangs on | the person or program (IAM) | the bucket |
| Answers | “what may I do?” | “who may come in here?” |
| Names a `Principal` | no, it is whoever has the policy | yes |
| For other accounts, services, the public | no | yes |
## Reading a policy
Who (`Principal`), what (`Action`), on which thing (`Resource`), and under which condition (`Condition`). The lines with `?` are requests that we send against it.
```policy A bucket policy
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::111122223333:user/asha" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::asha-photos/*"
  }]
}
? asha GetObject asha-photos/goa.jpg
? asha PutObject asha-photos/goa.jpg
? asha ListBucket asha-photos
? ben GetObject asha-photos/goa.jpg
? anyone GetObject asha-photos/goa.jpg
```
Click “Edit” and change `s3:GetObject` to `s3:*`. What can Asha do now, and what still not?
! The bucket and the objects in it are two different things. `ListBucket` belongs to `arn:aws:s3:::asha-photos`. `GetObject` and `PutObject` belong to `arn:aws:s3:::asha-photos/*`. Forgetting one of the two is the most common mistake.
## How S3 decides
1. Everything is **denied** at first.
2. Is there a **Deny** that fits? Then no. Always.
3. Is there an **Allow** that fits? Then yes.
Inside **one account**, one yes is enough: from the user's policy **or** from the bucket. Between **two accounts** you need both: the other account lets its user go, and the bucket lets them in.
@demo decide
```policy A Deny beats everything
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:root" },
      "Action": "s3:*",
      "Resource": ["arn:aws:s3:::asha-photos", "arn:aws:s3:::asha-photos/*"]
    },
    {
      "Sid": "OnlyHttps",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": ["arn:aws:s3:::asha-photos", "arn:aws:s3:::asha-photos/*"],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } }
    }
  ]
}
? asha GetObject asha-photos/goa.jpg
? asha GetObject asha-photos/goa.jpg http
? asha ListBucket asha-photos
```
`http` means: without encryption on the way. This Deny belongs into almost every bucket.
## The emergency brake: Block Public Access
Many data leaks began with a bucket that somebody opened by mistake. That is why **Block Public Access** exists: four switches that overrule public policies. Since April 2023 they are on in every new bucket.
```page Open it to the world? Not so quickly
aws s3 mb s3://asha-open
echo "hello world" | aws s3 cp - s3://asha-open/hi.txt
cat > public.json <<'EOF'
{ "Version": "2012-10-17", "Statement": [{ "Effect": "Allow", "Principal": "*", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::asha-open/*" }] }
EOF
aws s3api put-bucket-policy --bucket asha-open --policy file://public.json
aws s3api delete-public-access-block --bucket asha-open
aws s3api put-bucket-policy --bucket asha-open --policy file://public.json
curl https://asha-open.s3.ap-south-1.amazonaws.com/hi.txt
```
`curl` asks like a browser of a stranger, without any password.
> Leave Block Public Access on, for the whole account. For websites and downloads put CloudFront in front (chapter 11), or give out signed links (chapter 9).
## ACLs: old, and off
Before there were policies, each object had a small list of its own, an **ACL**. Since April 2023 ACLs are off in new buckets (“bucket owner enforced”): everything in the bucket belongs to the owner of the bucket. If you see `public-read` in an old guide, it won't work any more.
## 403 or 404?
If you ask for an object that doesn't exist and you may not list the bucket, S3 says **403**, not 404. It doesn't tell strangers what isn't there. So when you debug a 403, first check whether the key is right.
~ “S3 begins with deny. An explicit Deny always wins. In one account one Allow is enough, across accounts both sides must allow. I keep Block Public Access on, ACLs off, give programs roles instead of keys, and only the actions they need.”
```policytask a1 | Ben may read all objects of `asha-photos` **and** list the bucket. He may do nothing else.
hint: Two different resources: the bucket itself, and everything in it.
test: ben GetObject asha-photos/a.jpg → yes
test: ben ListBucket asha-photos → yes
test: ben PutObject asha-photos/a.jpg → no
test: ben DeleteObject asha-photos/a.jpg → no
test: anyone GetObject asha-photos/a.jpg → no
start:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::111122223333:user/ben" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::asha-photos"
  }]
}
sol:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::111122223333:user/ben" },
    "Action": ["s3:GetObject", "s3:ListBucket"],
    "Resource": ["arn:aws:s3:::asha-photos", "arn:aws:s3:::asha-photos/*"]
  }]
}
```
```policytask a2 | This is the policy of a **program** (IAM, so without a Principal). It may write and read under `uploads/` in `asha-app`. It must never delete anything, in no bucket.
hint: An Allow with two actions, and a Deny for s3:Delete* on everything.
state: identity
test: app PutObject asha-app/uploads/1.jpg → yes
test: app GetObject asha-app/uploads/1.jpg → yes
test: app GetObject asha-app/config.json → no
test: app DeleteObject asha-app/uploads/1.jpg → no
test: app DeleteBucket asha-app → no
given: {"Statement":[{"Effect":"Allow","Principal":{"AWS":"arn:aws:iam::111122223333:root"},"Action":"s3:Delete*","Resource":["arn:aws:s3:::asha-app","arn:aws:s3:::asha-app/*"]}]}
start:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": "s3:*",
    "Resource": "arn:aws:s3:::asha-app/*"
  }]
}
sol:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::asha-app/uploads/*"
    },
    { "Effect": "Deny", "Action": "s3:Delete*", "Resource": "*" }
  ]
}
```
```policytask a3 | The office has the network `203.0.113.0/24`. Everybody in the account may already do everything. Make sure that **nobody** reaches `asha-books` from another network.
hint: A Deny for everybody, with the condition NotIpAddress and the key aws:SourceIp.
test: asha GetObject asha-books/1.txt ip=203.0.113.20 → yes
test: asha GetObject asha-books/1.txt ip=198.51.100.7 → no
test: ben ListBucket asha-books ip=203.0.113.99 → yes
test: ben ListBucket asha-books ip=198.51.100.7 → no
test: anyone GetObject asha-books/1.txt ip=203.0.113.20 → no
start:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::111122223333:root" },
    "Action": "s3:*",
    "Resource": ["arn:aws:s3:::asha-books", "arn:aws:s3:::asha-books/*"]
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
      "Resource": ["arn:aws:s3:::asha-books", "arn:aws:s3:::asha-books/*"]
    },
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": ["arn:aws:s3:::asha-books", "arn:aws:s3:::asha-books/*"],
      "Condition": { "NotIpAddress": { "aws:SourceIp": "203.0.113.0/24" } }
    }
  ]
}
```
```quiz The policy of Asha allows s3:*. The bucket policy has a Deny for everybody without HTTPS. Asha comes over HTTP. What happens?
* Denied | An explicit Deny always wins, no matter how many Allows there are.
- Allowed, because her own policy is stronger | No policy is stronger. Deny beats Allow.
- Allowed, because it is her account | Being the owner doesn't help against a Deny.
```
?* What is the difference between an IAM policy and a bucket policy?
One hangs on the user or role and says what they may do. The other hangs on the bucket and says who may come in. It can also let in other accounts, services and the public.
?* How does AWS decide whether a request is allowed?
Deny by default. An explicit Deny wins. Otherwise one fitting Allow is enough. Across accounts both sides need one.
?* How do you prevent a bucket from becoming public?
Block Public Access for the whole account, ACLs off, and Access Analyzer to look for open buckets.
?* Why do I get a 403 although my policy allows `s3:GetObject`?
Often the resource lacks the `/*`. Or a Deny somewhere, the KMS key isn't allowed, Block Public Access, the other account, or the object doesn't exist and you may not list.
? What are ACLs, and should you use them?
Old lists per object or bucket. They are off in new buckets since April 2023. Use policies.
? How does a program get its rights?
With a role. It gives short-lived keys that change by themselves. Never put fixed keys into code.
? What are access points?
Own addresses for one bucket, each with its own policy. Good if many teams share a bucket and one policy would get too long.
? How do you give another company access?
The bucket policy allows a role of their account, and their account allows the role. For a single file a signed link is enough.
?+ How do you make sure that a bucket is only reached from your own network?
A VPC endpoint, and a Deny in the bucket policy with the condition `aws:SourceVpce` for everything else. Careful: such a Deny can also lock you out yourself.
