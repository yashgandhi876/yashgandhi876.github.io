= A cinema ticket. It opens one door, for one film, on one evening. The cashier prints it, and the person at the door checks the stamp. They don't need to know you, and they don't call the cashier.
## The problem
The bucket is private. But a customer should see their own invoice, and upload a photo. Giving them your keys is out of the question. Sending every file through your own server costs time and money.
## A presigned URL
Your server **signs** a request with its secret key: this method, this object, until this time. The result is a long address. Whoever has it can do exactly this one thing, directly with S3.
```page Sixty seconds
aws s3 mb s3://asha-bills
echo "invoice 12: 400" | aws s3 cp - s3://asha-bills/12.txt
curl https://asha-bills.s3.ap-south-1.amazonaws.com/12.txt
LINK=$(aws s3 presign s3://asha-bills/12.txt --expires-in 60)
curl "$LINK"
sleep 61
curl "$LINK"
```
Signing happens **on your own machine**. S3 isn't asked. So it costs nothing, and you even get a link for objects that don't exist.
@demo ticket
S3 calculates the signature again. If somebody changes a single letter, for example the key or the time, it doesn't fit any more.
## What to know about it
- **Longest time**: 7 days with the keys of a user. With a role the link dies as soon as the session of the role ends, often after an hour. This surprises many people.
- **The rights of the signer count**, at the moment of use. If the signer loses the right, the link stops working.
- **Everybody who has the link may use it.** It can be used several times. Treat it like a password: short times, not in logs.
- You can't take back a single link. You can only take the right away from the signer.
## Uploads directly from the browser
@demo upload
1. The browser asks your server: “may I upload a photo?”
2. The server checks who it is, chooses the **key itself**, and signs a PUT for it.
3. The browser sends the file directly to S3.
4. Your server hears about it through an event (chapter 12) and checks the file.
! Never let the browser choose the key. Otherwise somebody overwrites the photos of others. Take something like `uploads/user-7/` plus a random name.
With a presigned **PUT** you can fix the type and the size only exactly. With a presigned **POST** you can give rules, for example “at most 5 MB” and “the type begins with image/”. S3 then checks them itself.
## CORS: the browser asks first
If a page at `https://asha.example` wants to talk to S3 with JavaScript, the browser asks S3: do you allow this page? Without a **CORS** rule on the bucket, the browser blocks it.
```show A CORS rule
[{
  "AllowedOrigins": ["https://asha.example"],
  "AllowedMethods": ["PUT"],
  "AllowedHeaders": ["content-type"],
  "MaxAgeSeconds": 3000
}]
```
CORS doesn't protect the bucket. `curl` doesn't care about it. It only tells browsers which pages may use the answer. A simple `<img>` doesn't need it.
~ “For private files I give out presigned URLs: signed by the server, for one object, one method and a short time. Uploads go straight from the browser to S3. The server chooses the key, and checks the file afterwards.”
```task s1 | Make a link for `song.mp3` in `asha-music` that works for exactly one hour. The output of your last command must be the link.
hint: The time is in seconds.
given: aws s3 mb s3://asha-music ;; echo la | aws s3 cp - s3://asha-music/song.mp3
sol:
aws s3 presign s3://asha-music/song.mp3 --expires-in 3600
```
```quiz You sign a link for 7 days, but your server uses a role. After a few hours the link says “expired”. Why?
* The session of the role has ended | The link lives only as long as the keys that signed it.
- S3 allows at most one hour | With the keys of a user up to 7 days are possible.
- Somebody has already used the link | A link can be used as often as you like until it ends.
```
?* What is a presigned URL?
An address with a signature and an end time. It allows one request, such as GET or PUT on one object, with the rights of the one who signed it.
?* How do you let users upload files without sending them through your server?
The server checks the user, chooses the key and signs a PUT or POST. The browser sends the file directly to S3.
?* How long does a presigned URL work?
At most 7 days with the keys of a user. With temporary keys only until these end.
? Can you take back a presigned URL?
Not a single one. You can take the right away from the signer, deny it in the bucket policy, or delete the object. So choose short times.
? What is the difference between a presigned PUT and POST?
POST is for forms and can carry rules, such as the largest size. PUT is simpler, but the rules must fit exactly.
? What is CORS, and does it make S3 safer?
A rule for browsers: which foreign pages may read the answers. It isn't access control.
? How do you limit the size of an upload?
With a presigned POST and `content-length-range`. Or sign the exact `Content-Length` with a PUT. And check again after the upload.
? Does S3 know that a link was made?
No. Signing is only a calculation. S3 sees it when the link is used.
?+ When do you take signed URLs of CloudFront instead?
If files go to many people, or if one permission should cover many files, for example all pieces of a film. Then with signed cookies.
