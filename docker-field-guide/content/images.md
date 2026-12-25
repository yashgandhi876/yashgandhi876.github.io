= Think of transparent sheets for a projector. On the lowest one is the ground, on the next a house, on the next a tree. From above you see one picture. An **image** is such a stack. Every sheet is a **layer**, and nobody may draw on a finished sheet any more.
## Look at the layers
Each step that changes files makes one layer. `docker history` shows them, the newest on top:
```run The layers of the shop
docker history shop:1
```
Steps like `CMD` or `ENV` only change settings. They have the size `0B`.
Layers are **shared**. `shop:1` and `shop:2` both stand on `node:26-alpine`. The big lower layers lie on the disk only once, and are downloaded only once. This is why a second version of your app arrives within moments.
@demo sheets
## The container writes on its own sheet
When a container starts, it gets one more, empty sheet on top: the **writable layer**. If it changes a file from below, the file is first copied up and then changed. This is called **copy on write**. The image stays as it was, so a hundred containers can use it at the same time.
```run What did the container change?
docker run -d --name web shop:1
sleep 1
docker exec web sh -c 'echo note > /tmp/note.txt'
docker diff web
docker run --rm shop:1 ls /tmp
```
`A` means added, `C` changed, `D` deleted. The second container, from the same image, knows nothing about the note. And with `docker rm web` the note is gone too.
## The file that you can't get rid of
```run Deleted, but still there
=== Dockerfile
FROM node:26-alpine
RUN truncate -s 50M /big.tmp
RUN rm /big.tmp
=== run
docker build -q -t thick .
docker history thick --format '{{.Size}} {{.CreatedBy}}' | grep big
docker run --rm thick sh -c 'ls /big.tmp || echo "you cannot see it"'
```
The second `RUN` only puts a sheet on top that says “not visible”. The 50 MB still lie below, and travel along with every download. So clean up **in the same step**: `RUN fetch && use && delete`.
! The same is true for secrets. If you copy a password in and delete it in the next step, everybody who has the image can take it out of the lower layer.
## Names: tag and digest
`nginx:1.29-alpine` means: repository `nginx`, **tag** `1.29-alpine`. Without a tag Docker takes `latest`. That is only a name. It doesn't mean “the newest”, and nobody updates it for you.
A tag is a label that can be stuck on another image tomorrow. The **digest** (`nginx@sha256:5616…`) is calculated from the content. It always means exactly the same bytes.
```run One image, two names
docker tag shop:1 shop:stable
docker images shop
docker rmi shop:stable
docker images shop --format '{{.Repository}}:{{.Tag}}' | sort
```
> For production, give every build its own tag, such as the commit: `shop:9f3c2ab`. Then you always know what is running, and can go back. Never overwrite a tag that is in use.
## The registry
A **registry** is a warehouse for images: Docker Hub, GitHub, Amazon ECR, Google Artifact Registry. `docker push` brings an image there, `docker pull` fetches it. Only layers that are missing are transferred. The usual way: your build server builds and pushes, the servers pull.
An image can exist for several processors under one name (**multi-platform**). An Apple laptop has `arm64`, many servers `amd64`. If you see `exec format error`, the image was built for the other one.
~ “An image is a stack of read-only layers plus settings. Layers are found by their content, and shared. A container adds a thin writable layer with copy on write. Deleting in a later layer doesn't make the image smaller. In production I use fixed tags or digests, not latest.”
```task i1 | The image `shop:2` was tested and is good. Give it the second name `shop:stable`.
hint: docker tag OLD NEW
sol:
docker tag shop:2 shop:stable
```
```task i2 | This image carries 80 MB around that nobody can see. Change the Dockerfile so that `tools` works the same, but the image is at least 80 MB smaller. Build it as `tools`.
hint: Create, use and delete the file in one single RUN, joined with &&.
state: then
start:
=== Dockerfile
FROM busybox:1.37
RUN truncate -s 80M /download.tmp
RUN echo "ready" > /tools.txt
RUN rm /download.tmp
=== run
docker build -t tools .
then: docker run --rm tools cat /tools.txt ;; docker run --rm tools ls /download.tmp ;; docker history tools --format '{{.Size}}' | grep -c MB
sol:
=== Dockerfile
FROM busybox:1.37
RUN truncate -s 80M /download.tmp && echo "ready" > /tools.txt && rm /download.tmp
=== run
docker build -t tools .
```
```quiz You use `FROM node:latest`. In spring it builds, in summer it breaks, although nobody changed anything. Why?
* `latest` points to another image now | A tag can move. Write a fixed version, for example node:26-alpine.
- Docker deleted old layers | They are kept until you clean up.
- latest images expire | They don't expire.
```
```quiz Ten containers run from an image of 250 MB. How much disk do they need, roughly?
* 250 MB plus the changes of each one | The layers of the image are shared. Each container only has its own thin layer.
- 2,500 MB | This would be so if each had a copy.
- Nothing, everything is in memory | Image and changes lie on the disk.
```
?* What is a layer?
The changes to the files that one step of the build made. Layers are read-only, are recognised by their content, and are shared between images.
?* What is copy on write?
A container sees the files of the image. Only when it changes one is it copied into its own writable layer. So many containers can share one image.
?* What does the tag `latest` mean?
Only “no tag given”. It isn't automatically the newest. In production use a fixed tag or a digest.
? Why is my image still big although I delete files?
The files lie in an earlier layer. Delete them in the same `RUN`, or use a multi-stage build.
? What is the difference between a tag and a digest?
A tag is a name that can be moved. A digest is a fingerprint of the content and always means the same image.
? What is a dangling image?
An image without a name, usually because a new build took its tag. `docker image prune` clears them away.
? What does `docker commit` do, and why is it seldom used?
It makes an image out of a container. But nobody can see later how it came about. A Dockerfile is repeatable.
?+ How do you move an image without a registry?
With `docker save` into a file and `docker load` on the other side.
?+ `exec format error`: what is it?
The image was built for another processor. Build it for both with `docker buildx build --platform linux/amd64,linux/arm64`.
