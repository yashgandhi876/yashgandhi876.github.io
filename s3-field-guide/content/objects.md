= A parcel with a label. The content is inside. On the label stands what it is, how big, and when it came. You can read the label without opening the parcel.
## What belongs to an object
| Part | Example |
|---|---|
| Key | `menu/today.html` |
| Content | 0 bytes to about 50 TB |
| System metadata | size, time, `Content-Type`, `Cache-Control` |
| Your own metadata | `author=asha`, up to 2 KB |
| Tags | `kind=invoice`, up to 10 |
| ETag | a fingerprint of the content |
| Storage class | `STANDARD` |
```s3 Read the label
aws s3 mb s3://asha-cafe
echo "<h1>Tea 20</h1>" > today.html
aws s3 cp today.html s3://asha-cafe/menu/today.html --cache-control max-age=60 --metadata author=asha
aws s3api head-object --bucket asha-cafe --key menu/today.html
```
`aws s3` has the comfortable commands. `aws s3api` has one command for each request that S3 really knows. Here it was `HEAD`: only the label, no content.
@fig requests
## The type matters
A browser looks at `Content-Type`, not at the end of the name. If a photo has the type `binary/octet-stream`, the browser downloads it instead of showing it. `aws s3 cp` guesses the type from the name. `s3api put-object` doesn't guess.
```s3 Who guesses?
aws s3 mb s3://asha-cafe
echo "<h1>Hi</h1>" > a.html
aws s3 cp a.html s3://asha-cafe/one.html
aws s3api put-object --bucket asha-cafe --key two.html --body a.html
aws s3api head-object --bucket asha-cafe --key one.html --query ContentType
aws s3api head-object --bucket asha-cafe --key two.html --query ContentType
```
## Only a piece of it
You can't write a part, but you can **read** a part. A video player jumps to minute 40 this way, and big downloads fetch several pieces at once.
```s3 Bytes 0 to 4
aws s3 mb s3://asha-cafe
echo "tea with ginger" | aws s3 cp - s3://asha-cafe/note.txt
aws s3api get-object --bucket asha-cafe --key note.txt --range bytes=0-2 part.txt --query ContentRange
cat part.txt
```
## Listing
You can ask for a **prefix**, and group at a **delimiter**. The answers come sorted by key, at most 1,000 per request. Then S3 gives a token for the next page.
```s3 Prefix and delimiter
aws s3 mb s3://asha-photos
echo 1 | aws s3 cp - s3://asha-photos/2025/diwali/a.jpg
echo 2 | aws s3 cp - s3://asha-photos/2026/goa/b.jpg
echo 3 | aws s3 cp - s3://asha-photos/2026/goa/c.jpg
echo 4 | aws s3 cp - s3://asha-photos/2026/list.txt
aws s3api list-objects-v2 --bucket asha-photos --prefix 2026/ --delimiter / --query '[Contents[].Key, CommonPrefixes[].Prefix]'
aws s3api list-objects-v2 --bucket asha-photos --prefix 2026/ --max-keys 2 --query '[Contents[].Key, IsTruncated]'
```
! S3 can't search by size, by date or by metadata. If your app needs such questions, keep the facts in a database, and in S3 only the files. For reports there are **S3 Inventory** (a list per day or week) and **S3 Metadata** (tables that you can ask with SQL).
## Metadata or tags?
| | Your own metadata | Tags |
|---|---|---|
| Change it later | only by copying the object onto itself | yes, at any time |
| Comes with a GET | yes, as `x-amz-meta-…` | no, only the count |
| Usable in rules | no | yes: lifecycle, access, costs |
```s3 A tag later
aws s3 mb s3://asha-docs
echo "bill 12" | aws s3 cp - s3://asha-docs/12.txt
aws s3api put-object-tagging --bucket asha-docs --key 12.txt --tagging 'TagSet=[{Key=kind,Value=invoice}]'
aws s3api get-object-tagging --bucket asha-docs --key 12.txt
```
~ “An object is content plus metadata under a key. I set the Content-Type on upload. For later rules I use tags, because metadata can't be changed without a copy. And I never use a bucket listing as the database of my app.”
```task o1 | Upload `logo.png` to the bucket `asha-cafe` with the same name. Browsers may keep it for one day, so set `Cache-Control` to `max-age=86400`.
hint: aws s3 cp with --cache-control.
given: aws s3 mb s3://asha-cafe ;; echo picture > logo.png
sol:
aws s3 cp logo.png s3://asha-cafe/logo.png --cache-control max-age=86400
```
```task o2 | The object `two.html` in `asha-cafe` has the wrong type. Correct it to `text/html`. The file `two.html` is on your computer.
hint: The type can't be changed alone. Upload it again, or copy it onto itself with --metadata-directive REPLACE.
given: aws s3 mb s3://asha-cafe ;; echo "<p>Hi</p>" > two.html ;; aws s3api put-object --bucket asha-cafe --key two.html --body two.html
sol:
aws s3 cp two.html s3://asha-cafe/two.html --content-type text/html
```
```task o3 | Show only the keys that begin with `logs/2026`, in the bucket `asha-app`. The answer should be a JSON list of keys. Use `list-objects-v2`.
hint: --prefix and --query 'Contents[].Key'.
given: aws s3 mb s3://asha-app ;; echo 1 | aws s3 cp - s3://asha-app/logs/2025-12.txt ;; echo 1 | aws s3 cp - s3://asha-app/logs/2026-01.txt ;; echo 1 | aws s3 cp - s3://asha-app/logs/2026-02.txt ;; echo 1 | aws s3 cp - s3://asha-app/readme.txt
sol:
aws s3api list-objects-v2 --bucket asha-app --prefix logs/2026 --query 'Contents[].Key'
```
```quiz A photo from S3 is downloaded by the browser instead of being shown. Why?
* Its Content-Type is wrong | Probably binary/octet-stream. The browser believes the type, not the name.
- The object is encrypted | S3 decrypts before it sends.
- The key has no folder | Folders don't exist, and the browser doesn't care.
```
?* What is the largest object?
About 50 TB since December 2025, before that 5 TB. In one PUT at most 5 GB. Everything bigger needs a multipart upload.
?* What is the difference between metadata and tags?
Metadata is fixed at the upload and comes with every GET. Tags can be changed at any time, and rules for lifecycle, access and costs can use them.
?* How do you list a bucket with a million objects?
In pages of at most 1,000, with the continuation token. With prefixes you can list several parts at once. For a full list, S3 Inventory is cheaper.
? How do you change the metadata of an object?
Copy it onto itself with the directive `REPLACE`. Objects can't be changed in place.
? What does a HEAD request do?
It brings the label without the content: size, type, ETag. Good for the question “does it exist?”
? What are byte-range requests good for?
Jumping in videos, continuing a broken download, and reading several pieces at the same time.
? How do you search in S3?
Not at all by content. Keep the facts in a database, use Inventory or S3 Metadata, or ask files with Athena in SQL.
?+ Can you append to an object?
In normal buckets no. Only the class Express One Zone in directory buckets can. Elsewhere you write a new object per piece and join them later.
