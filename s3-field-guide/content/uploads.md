= You move house. Nobody carries the whole flat in one go. You pack boxes, several friends carry at once, and if one box falls, you only pack that one again. At the end you say: this is everything, now it's a home.
## Multipart upload
| | One PUT | Multipart |
|---|---|---|
| Size | up to 5 GB | 5 MB to about 50 TB |
| If the line breaks | everything again | only the missing part |
| At the same time | one stream | many parts |
| AWS advises it | for small files | from 100 MB |
The rules: at most **10,000 parts**, each between **5 MB and 5 GB**. Only the last one may be smaller.
@demo parts
It has three steps: **start** (you get an upload id), **upload parts** in any order (each gives an ETag), **complete** with the list of parts. Only then does the object exist.
```s3 By hand, once
aws s3 mb s3://asha-films
truncate -s 12M film.mp4
split -b 5M film.mp4 part-
ls
UP=$(aws s3api create-multipart-upload --bucket asha-films --key film.mp4 --query UploadId --output text)
E1=$(aws s3api upload-part --bucket asha-films --key film.mp4 --upload-id $UP --part-number 1 --body part-aa --query ETag --output text)
E3=$(aws s3api upload-part --bucket asha-films --key film.mp4 --upload-id $UP --part-number 3 --body part-ac --query ETag --output text)
E2=$(aws s3api upload-part --bucket asha-films --key film.mp4 --upload-id $UP --part-number 2 --body part-ab --query ETag --output text)
aws s3 ls s3://asha-films
aws s3api complete-multipart-upload --bucket asha-films --key film.mp4 --upload-id $UP --multipart-upload "Parts=[{PartNumber=1,ETag=$E1},{PartNumber=2,ETag=$E2},{PartNumber=3,ETag=$E3}]" --query ETag
aws s3 ls s3://asha-films
```
`truncate` makes an empty file of 12 MB, `split` cuts it. Look at the ETag at the end: `-3` means “made of three parts”.
In real life you never type this. `aws s3 cp` and the libraries do it by themselves for bigger files.
```s3 The same, without work
aws s3 mb s3://asha-films
truncate -s 20M film.mp4
aws s3 cp film.mp4 s3://asha-films/
aws s3api head-object --bucket asha-films --key film.mp4 --query '[ContentLength, ETag]'
```
## The invisible bill
If an upload breaks off and nobody ends it, the parts stay. You don't see them in the list of objects, but you **pay for them**.
```s3 Find and remove
aws s3 mb s3://asha-films
truncate -s 5M part-aa
UP=$(aws s3api create-multipart-upload --bucket asha-films --key big.mp4 --query UploadId --output text)
aws s3api upload-part --bucket asha-films --key big.mp4 --upload-id $UP --part-number 1 --body part-aa --query ETag
aws s3 ls s3://asha-films
aws s3api list-multipart-uploads --bucket asha-films --query 'Uploads[].Key'
aws s3api abort-multipart-upload --bucket asha-films --key big.mp4 --upload-id $UP
aws s3api list-multipart-uploads --bucket asha-films --query 'Uploads[].Key'
```
> Every bucket should have the lifecycle rule “throw away unfinished uploads after 7 days”. You write it in chapter 7.
## sync: only what is new
`aws s3 sync` compares size and time and copies only the differences. With `--delete` it also removes what isn't in the source any more.
```s3 Twice
aws s3 mb s3://asha-site
echo "<h1>Hi</h1>" > site/index.html
echo "body{}" > site/a.css
aws s3 sync site s3://asha-site
aws s3 sync site s3://asha-site
rm site/a.css
aws s3 sync site s3://asha-site --delete --dryrun
aws s3 sync site s3://asha-site --delete
```
! `--delete` in the wrong direction empties a bucket. Always look with `--dryrun` first.
## Far away
**Transfer Acceleration**: the file goes to the nearest point of the AWS network, and from there over the lines of AWS to the bucket. It costs extra per GB, and helps for uploads over long distances. For petabytes where the line is too slow, AWS has other ways, such as its own devices or places where you bring your disks.
~ “From about 100 MB I use multipart: parallel, and only a broken part is repeated. The object appears when I complete it. I clean unfinished uploads with a lifecycle rule, because they cost money and are invisible.”
```task u1 | The upload for `video.mp4` in `asha-films` was forgotten. End it, so that nothing is left. The id is in `list-multipart-uploads`.
hint: First the id: UP=$(… --query 'Uploads[0].UploadId' --output text). Then abort.
given: aws s3 mb s3://asha-films ;; truncate -s 5M p ;; U0=$(aws s3api create-multipart-upload --bucket asha-films --key video.mp4 --query UploadId --output text) ;; aws s3api upload-part --bucket asha-films --key video.mp4 --upload-id $U0 --part-number 1 --body p
sol:
UP=$(aws s3api list-multipart-uploads --bucket asha-films --query 'Uploads[0].UploadId' --output text)
aws s3api abort-multipart-upload --bucket asha-films --key video.mp4 --upload-id $UP
```
```task u2 | Bring the folder `site` to the bucket `asha-site`, so that the bucket looks exactly like the folder. What isn't in the folder has to go.
hint: sync, with one more word.
given: aws s3 mb s3://asha-site ;; echo old | aws s3 cp - s3://asha-site/old.html ;; echo new > site/index.html ;; echo b > site/img/b.png
sol:
aws s3 sync site s3://asha-site --delete
```
```quiz You upload 9 of 10 parts, then your computer crashes. What do you see in the bucket?
* No object, but the parts cost money | They stay until you complete or abort the upload, or a rule does it.
- An object with nine parts | Without “complete” there is no object.
- Nothing, and nothing costs | S3 keeps the parts and waits for you.
```
?* What is a multipart upload, and when do you use it?
A big file is sent in parts, in any order and at the same time, and joined at the end. AWS advises it from 100 MB. Above 5 GB you have to.
?* What happens to parts of an unfinished upload?
They stay and cost money, but no list of objects shows them. A lifecycle rule with `AbortIncompleteMultipartUpload` removes them.
? What are the limits?
10,000 parts, 5 MB to 5 GB each, the last one may be smaller. Together about 50 TB.
? How big should a part be?
Big enough to stay under 10,000 parts, small enough that a repeat doesn't hurt. Often 8 to 100 MB.
? What does `aws s3 sync` compare?
Size and time of change, not the content. If a file changed but has the same size and an older time, it is missed.
? What is Transfer Acceleration?
Uploads enter the AWS network at the nearest edge location. It helps over long distances and costs extra.
? How can a user continue an upload after a broken line?
Ask `list-parts` which parts have arrived, send only the missing ones, then complete.
?+ Is the ETag of a multipart object the MD5 of the file?
No. It is the MD5 of the MD5s of the parts, with the number of parts at the end. The same file with other part sizes gets another ETag.
