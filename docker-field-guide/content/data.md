= The writable layer of a container is a whiteboard in a rented room. When you move out, it gets wiped. What should stay belongs into a notebook that you take along: a **volume**.
## The surprise
```run Everything is gone
docker run -d --name web shop:1
sleep 1
docker exec web wget -qO- localhost:8080/visit
docker exec web wget -qO- localhost:8080/visit
docker rm -f web
docker run -d --name web shop:1
sleep 1
docker exec web wget -qO- localhost:8080/visit
```
The counter begins at 1 again. A new container starts from the clean image. `docker stop` and `start` would have kept the number, but every new version of your app is a **new** container.
## A named volume
```run A notebook for the counter
docker volume create numbers
docker run -d --name web --user root -v numbers:/data -e DATA_FILE=/data/visits shop:1
sleep 1
docker exec web wget -qO- localhost:8080/visit
docker exec web wget -qO- localhost:8080/visit
docker rm -f web
docker run -d --name web2 --user root -v numbers:/data -e DATA_FILE=/data/visits shop:2
sleep 1
docker exec web2 wget -qO- localhost:8080/visit
docker volume ls --format '{{.Name}}'
```
`-v numbers:/data` means: the volume `numbers` appears in the container at `/data`. The new container, even with a new version, goes on counting at 3.
@demo board
## Three kinds of storage
| | Named volume | Bind mount | tmpfs |
|---|---|---|---|
| Example | `-v data:/data` | `-v ./src:/app` | `--tmpfs /tmp` |
| Where it lies | Docker manages it | a folder of yours | in memory |
| Survives `docker rm` | yes | yes, it is your folder | no |
| Good for | databases, production | developing: change code and see it at once | secrets, quick scratch files |
How does Docker know which one you mean? If it begins with `/` or `.`, it is a path. Otherwise it is a name.
```run Bind mount: the folder is the same
echo "price list 1" > prices.txt
docker run -d --name front -p 8080:80 -v ./prices.txt:/usr/share/nginx/html/prices.txt:ro nginx:1.29-alpine
sleep 1
curl -s localhost:8080/prices.txt
echo "price list 2" > prices.txt
curl -s localhost:8080/prices.txt
docker exec front sh -c 'echo hack > /usr/share/nginx/html/prices.txt'
```
No new build was needed, and `:ro` (read only) makes sure that the container can't write.
! A mount **hides** what lies in the image at this place. If you mount your folder over `/app`, the installed `node_modules` from the image are suddenly gone. The usual trick: an additional volume for exactly this folder, `-v /app/node_modules`.
A new, empty **named volume** is different: Docker first copies the files of the image into it. A bind mount never does this.
## Who owns the file?
The most frequent error with volumes is `Permission denied`. The process has a user number, the folder belongs to another one.
```run Permission denied, and why
docker run --rm -v box:/data shop:1 sh -c 'id -u; echo hi > /data/a'
docker run --rm -v box:/data --user root busybox:1.37 chown 1000 /data
docker run --rm -v box:/data shop:1 sh -c 'echo hi > /data/a && cat /data/a'
```
Better: create the folder in the Dockerfile and give it to the user. A new volume takes over the owner.
## Backups
A volume is not a backup. It lies on one disk of one machine. To save it, a small helper container packs it: `docker run --rm -v data:/from -v ./backup:/to busybox tar czf /to/data.tgz /from`. For databases use their own tool, such as `pg_dump`, because files can change while they are being copied.
## Clean up
```run What may go?
docker volume create old
docker run -d --name cache -v live:/data redis:8-alpine
docker volume rm old
docker volume rm live
```
~ “Containers should be disposable, so state belongs outside: in a volume, or better in a managed database. Named volumes for data, bind mounts for developing, tmpfs for things that mustn't touch the disk. Permission problems are nearly always a wrong user id.”
```task v1 | Redis stores its data in `/data`. Start Redis (`redis:8-alpine`) as `cache` in the background, so that the data lies in the named volume `cache-data`.
hint: -v NAME:/PATH
sol:
docker run -d --name cache -v cache-data:/data redis:8-alpine
```
```task v2 | The container `old` counts visitors in the volume `numbers`. Replace it by a container `new` from `shop:2` that goes on counting. Remove `old`. The settings are the same: user `root`, `DATA_FILE=/data/visits`.
hint: rm -f doesn't delete the volume. Start the new one with the same -v.
given: docker run -d --name old --user root -v numbers:/data -e DATA_FILE=/data/visits shop:1 ;; sleep 1 ;; docker exec old wget -qO- localhost:8080/visit ;; docker exec old wget -qO- localhost:8080/visit
then: sleep 1 ;; docker exec new wget -qO- localhost:8080/visit ;; docker ps -a --format '{{.Names}}'
sol:
docker rm -f old
docker run -d --name new --user root -v numbers:/data -e DATA_FILE=/data/visits shop:2
```
```quiz You developed with `-v ./:/app`. Suddenly: `Cannot find module 'express'`. In the image it was installed. Why?
* The mount hides /app of the image, together with node_modules | Your folder on the laptop has none. Install there, or put a volume on /app/node_modules.
- Bind mounts are read only | Only with :ro.
- npm ci has to run at every start | It ran while building. You just can't see the result any more.
```
?* What happens to the data when a container is deleted?
Everything in its writable layer is gone. What lies in a volume or a bind mount stays.
?* What is the difference between a volume and a bind mount?
Docker manages the volume, and it has a name. A bind mount is a certain folder of the host. Volumes for data and production, bind mounts for developing.
? What does `docker rm -v` do?
It also removes the anonymous volumes of the container. Named ones stay.
? Why `Permission denied` in a volume?
The user in the container has another number than the owner of the folder. Create the folder in the image with the right owner, or change the owner.
? Would you run a database in a container?
For developing and tests yes. In production it works with a volume, backups and somebody who looks after it. Often a managed database is less work.
? What is tmpfs good for?
Files that live only in memory: secrets and scratch files, especially together with `--read-only`.
?+ Two containers use the same volume. Is this a problem?
Docker allows it. But the programs must be able to deal with it. Two database servers on the same files break them.
?+ How do you move a volume to another machine?
Pack it with a helper container and unpack it there. Or use a volume driver for network storage.
