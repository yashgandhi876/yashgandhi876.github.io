= A bakery with one oven and many small shops. The bread is made in one place. But people buy it at the shop around the corner, where it already lies on the shelf. Only when the shelf is empty does the shop order from the oven.
## A website from a bucket
A page that only consists of files (HTML, CSS, JavaScript, pictures) needs no server. S3 can hand it out. The **website setting** says which file to show for `/` and which for errors.
```page A small site
aws s3 mb s3://asha-tea
echo "<h1>Tea 20</h1>" | aws s3 cp - s3://asha-tea/index.html --content-type text/html
echo "<h1>Not here</h1>" | aws s3 cp - s3://asha-tea/error.html --content-type text/html
aws s3 website s3://asha-tea --index-document index.html --error-document error.html
aws s3api delete-public-access-block --bucket asha-tea
aws s3api put-bucket-policy --bucket asha-tea --policy '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::asha-tea/*"}]}'
curl http://asha-tea.s3-website.ap-south-1.amazonaws.com/
curl -i http://asha-tea.s3-website.ap-south-1.amazonaws.com/cake
```
This is good for understanding, but not for real life: only **HTTP**, the bucket must be public, and people far away wait long.
## CloudFront in front
**CloudFront** is the network of small shops: hundreds of places around the world that keep copies. This is called a CDN.
@demo cdn
| | S3 alone | CloudFront and S3 |
|---|---|---|
| HTTPS with your own domain | no | yes |
| Bucket stays private | no | yes |
| Speed far away | one region | from a place nearby |
| Traffic | from S3 to the internet: expensive | S3 to CloudFront is free, out from there cheaper or in a flat plan |
| Protection (WAF, limits) | no | yes |
The bucket stays closed. Only CloudFront may read it, and only **your** distribution. This is called **OAC**, origin access control. In old texts you find **OAI**, the way before that.
```policy Only my CloudFront
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::asha-tea/*",
    "Condition": { "StringEquals": { "aws:SourceArn": "arn:aws:cloudfront::111122223333:distribution/E1ASHA" } }
  }]
}
? cloudfront GetObject asha-tea/index.html from=arn:aws:cloudfront::111122223333:distribution/E1ASHA
? cloudfront GetObject asha-tea/index.html from=arn:aws:cloudfront::999988887777:distribution/E9OTHER
? anyone GetObject asha-tea/index.html
```
! Without the condition, anybody could make their own CloudFront distribution and point it at your bucket.
## Old copies on the shelf
If you change a file, the shops still hand out the old copy until its time is over. Two ways:
1. **A new name for each content**: `app.8f3a.js`. These files may stay for a year. Only `index.html`, which names them, must always be asked again.
2. **Invalidation**: tell CloudFront to throw copies away. Some thousand paths per month are free. Good for accidents, not for every day.
```page The right labels
aws s3 mb s3://asha-tea
echo "let a=1" > app.8f3a.js
echo "<script src=app.8f3a.js></script>" > index.html
aws s3 cp app.8f3a.js s3://asha-tea/ --cache-control "max-age=31536000, immutable"
aws s3 cp index.html s3://asha-tea/ --cache-control no-cache
LINK=$(aws s3 presign s3://asha-tea/index.html)
curl -I "$LINK"
```
`no-cache` doesn't mean “don't keep it”. It means “ask before you use it”. If nothing changed, S3 answers `304 Not Modified`, without content.
## A single-page app
React or Angular have only one `index.html`. If somebody opens `/orders/7` directly, there is no such object. So CloudFront must show `index.html` with status 200 for such paths, by a rule for errors or a small function.
~ “I keep the bucket private, with CloudFront in front and OAC. Files get their content's fingerprint in the name and a year of cache, and index.html gets no-cache. That gives HTTPS, speed everywhere, and lower traffic costs.”
```task d1 | Bring `site` to `asha-tea`. Everything under `site/assets/` may be cached for a year (`max-age=31536000`). `site/index.html` gets `no-cache`.
hint: Two commands: one with --recursive for the assets, one for index.html.
given: aws s3 mb s3://asha-tea ;; echo a > site/assets/app.1a.js ;; echo b > site/assets/app.2b.css ;; echo "<h1>Hi</h1>" > site/index.html
sol:
aws s3 cp site/assets s3://asha-tea/assets --recursive --cache-control max-age=31536000
aws s3 cp site/index.html s3://asha-tea/index.html --cache-control no-cache
```
```policytask d2 | `asha-films` should only be readable by the CloudFront distribution `arn:aws:cloudfront::111122223333:distribution/E7FILMS`. This policy is too open. Correct it.
hint: The Principal is a Service, and the Condition compares aws:SourceArn.
test: cloudfront GetObject asha-films/a.mp4 from=arn:aws:cloudfront::111122223333:distribution/E7FILMS → yes
test: cloudfront GetObject asha-films/a.mp4 from=arn:aws:cloudfront::999988887777:distribution/E9OTHER → no
test: cloudfront PutObject asha-films/a.mp4 from=arn:aws:cloudfront::111122223333:distribution/E7FILMS → no
test: anyone GetObject asha-films/a.mp4 → no
start:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::asha-films/*"
  }]
}
sol:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::asha-films/*",
    "Condition": { "StringEquals": { "aws:SourceArn": "arn:aws:cloudfront::111122223333:distribution/E7FILMS" } }
  }]
}
```
```quiz You upload a new logo.png, but visitors still see the old one for hours. What is the best long-term answer?
* Give each version a new name, such as logo.8f3a.png | A new name is never in a cache. And the old one may stay as long as it likes.
- Invalidate everything after each change | It works, but browsers of visitors keep their own copy.
- Switch off all caches | Then every visitor waits, and you pay for all the traffic.
```
?* How do you host a website on S3?
Upload the files, private bucket, CloudFront in front with OAC, a certificate and your domain. S3 alone can also do it, but only over HTTP and with a public bucket.
?* Why put CloudFront in front of S3?
Copies near the visitors, HTTPS with your own domain, a private bucket, protection, and usually cheaper traffic.
?* What is OAC?
Origin access control: CloudFront signs its requests to S3, and the bucket policy only lets in your distribution. It follows on the older OAI.
? How do you avoid old files after a release?
Fingerprints in the file names with a long cache, and `no-cache` for `index.html`. Invalidation only for accidents.
? What is the difference between the website address and the normal address of a bucket?
The website address knows index and error pages and redirects, but only HTTP and only public content. The normal one speaks HTTPS and knows signed requests.
? Why does a single-page app give 403 or 404 on reload?
For the path there is no object. CloudFront has to answer with `index.html`.
? What does `no-cache` mean?
The copy may be kept, but must be checked before each use. “Never keep” is `no-store`.
?+ How do you deliver paid videos?
Cut into small pieces, a private bucket, CloudFront with signed cookies. For strict protection a DRM system in addition.
