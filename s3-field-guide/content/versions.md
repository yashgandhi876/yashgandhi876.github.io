= A diary in which you may not erase. If you correct something, you write a new page, and the old one stays. If you “delete” something, you put a sticker over it. Whoever lifts the sticker sees everything again.
## Overwritten and deleted, but not gone
With **versioning** S3 keeps every version of an object. You switch it on per bucket.
```s3 Watch the versions
aws s3 mb s3://asha-docs
aws s3api put-bucket-versioning --bucket asha-docs --versioning-configuration Status=Enabled
echo "first draft" | aws s3 cp - s3://asha-docs/letter.txt
echo "second draft" | aws s3 cp - s3://asha-docs/letter.txt
aws s3api list-object-versions --bucket asha-docs --query 'Versions[].[VersionId,IsLatest,Size]'
aws s3 cp s3://asha-docs/letter.txt -
```
In this page the ids are short: `v1`, `v2`. Real ones are long random texts.
## Deleting puts a sticker on it
A normal delete only adds a **delete marker**. For everybody who asks, the object is gone (404). But the versions lie below.
```s3 Delete, and bring it back
aws s3 mb s3://asha-docs
aws s3api put-bucket-versioning --bucket asha-docs --versioning-configuration Status=Enabled
echo "important" | aws s3 cp - s3://asha-docs/letter.txt
aws s3 rm s3://asha-docs/letter.txt
aws s3 ls s3://asha-docs
aws s3api list-object-versions --bucket asha-docs --query '[Versions[].VersionId, DeleteMarkers[].VersionId]'
aws s3api delete-object --bucket asha-docs --key letter.txt --version-id v2
aws s3 cp s3://asha-docs/letter.txt -
```
Deleting **with a version id** is real: that version is gone forever. Here we deleted the marker, and so the letter came back.
@demo versions
| You do | Without versioning | With versioning |
|---|---|---|
| upload again | the old one is lost | a new version on top |
| `rm` | gone | a delete marker on top |
| delete with a version id | – | this version is gone for good |
## Three states
A bucket is **never versioned**, **enabled** or **suspended**. There is no way back to “never”. “Suspended” means: old versions stay, new objects get the id `null` and overwrite each other.
! You pay for every version in full. S3 doesn't store differences. A 1 GB file that is overwritten daily costs 30 GB after a month. So versioning always goes together with a lifecycle rule for old versions.
> Before you switch it on, ask: who cleans up? Before you leave it off, ask: what if somebody deletes the wrong thing?
## Object Lock: nobody may delete it
Some data **must not** be changed for a time: books for the tax office, or backups that a blackmailer wants to destroy. **Object Lock** does this. People call it WORM: write once, read many.
| | Governance | Compliance | Legal hold |
|---|---|---|---|
| Ends | on a date | on a date | when somebody takes it off |
| Who can go around it | people with a special right | **nobody, not even the root user** | people with a special right |
| For | accidents | laws | a court case |
```s3 Not even you
aws s3api create-bucket --bucket asha-tax --object-lock-enabled-for-bucket --create-bucket-configuration LocationConstraint=ap-south-1
echo "2026: 40000" > tax.txt
aws s3api put-object --bucket asha-tax --key 2026.txt --body tax.txt --query VersionId
aws s3api put-object-retention --bucket asha-tax --key 2026.txt --retention Mode=COMPLIANCE,RetainUntilDate=2036-01-01T00:00:00Z
aws s3api delete-object --bucket asha-tax --key 2026.txt --version-id v1
```
**MFA Delete** is an older way: deleting a version for good then needs a code from a device. Only the root user can switch it on.
~ “Versioning protects from overwriting and deleting. A delete is only a marker. I combine it with a lifecycle rule for old versions, because each one costs in full. Against blackmail and for legal rules I use Object Lock.”
```task v1 | Somebody deleted `plan.txt` in `asha-docs`. Versioning is on. Bring it back by removing the delete marker.
hint: Find the id of the marker: --query 'DeleteMarkers[0].VersionId'. In this page you may also simply type the id that you see.
given: aws s3 mb s3://asha-docs ;; aws s3api put-bucket-versioning --bucket asha-docs --versioning-configuration Status=Enabled ;; echo "the plan" | aws s3 cp - s3://asha-docs/plan.txt ;; aws s3 rm s3://asha-docs/plan.txt
sol:
M=$(aws s3api list-object-versions --bucket asha-docs --prefix plan.txt --query 'DeleteMarkers[0].VersionId' --output text)
aws s3api delete-object --bucket asha-docs --key plan.txt --version-id $M
```
```task v2 | `price.txt` in `asha-docs` was overwritten with nonsense. Make the older version the newest one again. Nothing should be deleted. Look for the ids first.
hint: Copy the old version onto the same key: --copy-source "asha-docs/price.txt?versionId=…".
given: aws s3 mb s3://asha-docs ;; aws s3api put-bucket-versioning --bucket asha-docs --versioning-configuration Status=Enabled ;; echo "tea 20" | aws s3 cp - s3://asha-docs/price.txt ;; echo "xxxx" | aws s3 cp - s3://asha-docs/price.txt
sol:
aws s3api copy-object --bucket asha-docs --key price.txt --copy-source "asha-docs/price.txt?versionId=v1"
```
```quiz A bucket has versioning. You run `aws s3 rm` on a 10 GB object to save money. What happens to the bill?
* Nothing, you still pay for the 10 GB | Only a marker was added. Delete the version itself, or let a lifecycle rule do it.
- It gets smaller at once | Without versioning yes.
- It gets smaller after 30 days | Only if you have such a rule.
```
?* What does versioning do?
It keeps every version. Overwriting makes a new one, deleting adds a marker. So mistakes can be undone.
?* What is a delete marker?
An empty version on top that hides the object. Delete the marker, and the object is there again.
?* How do you get a deleted object back?
With versioning: remove the delete marker, or copy an older version to the top. Without versioning: only from a backup or a replica.
? Can versioning be switched off?
Only suspended. Old versions stay. New writes get the id `null`.
? What does versioning cost?
Each version its full size. So a lifecycle rule for old versions belongs to it.
?* What is Object Lock?
Write once, read many. Until a date nobody may delete or overwrite the version. In Compliance mode not even the root user.
? Governance or Compliance?
Governance: people with a special right can go around it. Compliance: nobody. Try with Governance first. A mistake in Compliance costs until the last day.
? Does versioning replace a backup?
Partly. It helps against mistakes. Whoever has all rights can still delete versions. A copy in another account, with Object Lock, is safer.
?+ What does MFA Delete protect?
Deleting versions for good and changing the versioning state. It can only be switched on by the root user, and it doesn't fit together with lifecycle rules.
