= A caretaker with a list. “What has been in the hall for 30 days goes to the cellar. What has been in the cellar for a year goes to the bin.” The caretaker comes once a day and never forgets.
## A rule
A lifecycle rule says **which** objects, **when**, and **what** happens. The `?` lines below are not part of the rule. They are objects that we send through it.
```life Logs: cheaper after 30 days, gone after a year
{
  "Rules": [{
    "ID": "logs",
    "Status": "Enabled",
    "Filter": { "Prefix": "logs/" },
    "Transitions": [
      { "Days": 30, "StorageClass": "STANDARD_IA" },
      { "Days": 90, "StorageClass": "GLACIER" }
    ],
    "Expiration": { "Days": 365 }
  }]
}
? logs/app.txt 5M
? photos/goa.jpg 5M
? logs/tiny.txt 20K
```
Look at the last line: small objects under **128 KB don't move**, because it isn't worth it. But they are deleted. Change the numbers with “Edit” and run it again.
@demo life
| Part | Choices |
|---|---|
| Filter | prefix, tags, size, or several of them inside `And`; `{}` means all |
| Transitions | after how many days into which class |
| Expiration | after how many days it is deleted |
| Noncurrent… | the same for old versions |
| AbortIncomplete… | throw away unfinished uploads |
## Only downwards
Objects can move from Standard towards Deep Archive, never up again. The way back is a copy. And into the two IA classes only after 30 days.
```life This is refused
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "Transitions": [{ "Days": 10, "StorageClass": "STANDARD_IA" }]
  }]
}
? a.txt 5M
```
## With versioning
In a versioned bucket, `Expiration` only puts a delete marker on top. Nothing gets cheaper. For the old versions you need rules of their own. They count from the day on which the version **became** old.
```life Old versions
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "NoncurrentVersionExpiration": { "NoncurrentDays": 30, "NewerNoncurrentVersions": 2 },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
  }]
}
? plan.txt 1M
? plan.txt 1M old=10 newer=0
? plan.txt 1M old=10 newer=2
? film.mp4 1G upload
```
`old=10` means: this version was replaced on day 10. `newer=2`: two other old versions are newer than this one. The two newest old versions are always kept, the third goes after 30 days.
> A good beginning for almost every bucket: end unfinished uploads after 7 days, and old versions after 30.
## What to know
- The caretaker works **once a day**, and counts from midnight UTC. Something may still be visible a little later. You don't pay for it any more once it is due to be deleted.
- If two rules want something at the same time, deleting wins, and otherwise the cheaper class.
- Deleting by rule costs nothing. Moving costs per object.
- A rule also works on objects that are already there. A mistake in the prefix can delete a lot. Try with a small prefix first.
! Setting a lifecycle configuration replaces the whole old one. If you want to add a rule, send all the rules.
~ “I use lifecycle rules by prefix, tag or size: first cheaper classes, then deletion. In versioned buckets I need separate rules for old versions. And every bucket gets a rule for unfinished uploads.”
```lifetask l1 | Write a rule for everything under `tmp/`: delete it after 7 days. Nothing else may be touched.
hint: Filter with a Prefix, and Expiration.
test: tmp/a.csv 5M
test: tmp/b.txt 1K
test: report.pdf 5M
start:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {}
  }]
}
sol:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": { "Prefix": "tmp/" },
    "Expiration": { "Days": 7 }
  }]
}
```
```lifetask l2 | Invoices have the tag `kind=invoice`. They are needed often for 60 days, then hardly ever, but at once when a customer calls: `GLACIER_IR`. After 10 years (3650 days) they are deleted.
hint: "Filter": { "Tag": { "Key": …, "Value": … } }
test: 12.pdf 1M kind=invoice
test: 13.pdf 1M kind=draft
test: 14.pdf 1M
start:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "Transitions": []
  }]
}
sol:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": { "Tag": { "Key": "kind", "Value": "invoice" } },
    "Transitions": [{ "Days": 60, "StorageClass": "GLACIER_IR" }],
    "Expiration": { "Days": 3650 }
  }]
}
```
```lifetask l3 | A versioned bucket is getting expensive. Delete old versions 14 days after they were replaced, and unfinished uploads after 3 days. The current versions stay forever.
hint: NoncurrentVersionExpiration with NoncurrentDays, and AbortIncompleteMultipartUpload.
test: a.txt 1M versioned
test: a.txt 1M old=5 newer=0
test: b.mp4 1G upload
start:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "Expiration": { "Days": 14 }
  }]
}
sol:
{
  "Rules": [{
    "Status": "Enabled",
    "Filter": {},
    "NoncurrentVersionExpiration": { "NoncurrentDays": 14 },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 3 }
  }]
}
```
```quiz A versioned bucket has the rule “Expiration after 30 days”. The bill doesn't go down. Why?
* It only adds delete markers | The old versions stay. A rule with NoncurrentVersionExpiration is missing.
- Lifecycle rules need a year | They work once a day.
- Expiration only works with a prefix | An empty filter means all objects.
```
?* What is a lifecycle rule?
A rule per bucket that moves objects to cheaper classes after some days, or deletes them. It chooses them by prefix, tag or size.
?* How do you delete old versions automatically?
With `NoncurrentVersionExpiration`: so many days after they became old. Optionally the newest few are kept.
?* What does Expiration do in a versioned bucket?
It adds a delete marker to the current version. The data stays until a rule for old versions deletes it.
? Can a rule move objects back to Standard?
No, only downwards. Back means copying. Intelligent-Tiering goes in both directions by itself.
? Why don't small objects move?
Since September 2024 objects under 128 KB stay where they are by default. The move would cost more than it saves. A size filter can change this.
? How soon does a rule work?
It runs once a day. A new rule can take a day or more until you see something. It also works on existing objects.
? Two rules fit the same object. Which one wins?
Deleting wins over moving. Between two classes the cheaper one wins.
?+ How do you delete a billion objects?
With a lifecycle rule. Deleting by rule costs no requests. One by one you would need a million requests with 1,000 keys each, and a list before that.
