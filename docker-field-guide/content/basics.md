= “It works on my computer!” The app needs Node 26, a certain library, a certain setting. On the server something is different, and it breaks. A **container** is a lunch box: the app and everything it needs lie inside. The box is the same on your laptop, on the server and at a friend's.
## Image and container
An **image** is the finished recipe with all ingredients, frozen. It doesn't run. A **container** is a running thing made from it. From one image you can start a hundred containers, just as one recipe makes many cakes.
```run Your first container
docker run -d --name web -p 8080:8080 shop:1
sleep 1
curl -s localhost:8080
docker ps
```
Read it slowly: **run** a container from the image `shop:1`. `-d` puts it into the background. `--name` gives it a name. `-p 8080:8080` opens a door from your computer into the box.
> This page has a small Docker inside. You can change every command and run it again. `shop:1` is a tiny web shop that was prepared for you. Type `cat server.js` if you are curious.
## It is only a process
This is the sentence interviewers want to hear: **a container is a normal process that sees only a small part of the world.** The Linux kernel does it with two tools:
| Tool | Question it answers | Example |
|---|---|---|
| **Namespaces** | What can I *see*? | own process list, own network, own files, own host name |
| **Cgroups** | How much may I *use*? | at most 256 MB of memory, half a CPU |
```run Look around inside
docker run -d --name web shop:1
sleep 1
docker exec web hostname
docker exec web ls
docker exec web whoami
docker exec web ps
```
Inside, the process list shows almost nothing: only the shop as number 1, and our `ps`. It doesn't see your other programs. That is a namespace.
@demo window
## Container or virtual machine?
A **virtual machine** is a whole house: own foundation, own walls, own heating. That is a complete operating system with its own kernel. A **container** is a flat in a house: own door and own rooms, but the foundation is shared. That is the kernel of the host.
@fig vm
| | Virtual machine | Container |
|---|---|---|
| Contains | a whole operating system with its kernel | the app and its libraries |
| Size | gigabytes | megabytes |
| Start | up to a minute | about as fast as the program itself |
| Separation | strong, by virtual hardware | good, but one shared kernel |
| Good for | strangers on one machine, other operating systems | many copies of your own apps |
! Containers share the kernel. So a Linux container needs a Linux kernel. Docker Desktop on Mac and Windows quietly starts a small Linux virtual machine and runs the containers there.
## The life of a container
@demo life
```run From birth to the bin
docker run -d --name web shop:1
sleep 1
docker stop web
docker ps
docker ps -a --format '{{.Names}}: {{.Status}}'
docker start web
docker rm -f web
docker ps -a
```
`docker ps` shows only running ones. `-a` shows all. A stopped container still exists, with its files and its logs, until `docker rm`.
A container lives as long as its main program. If the program ends, the container ends:
```run Done, so it ends
docker run --name hello busybox:1.37 echo "I only say hello"
docker ps -a --format '{{.Names}}: {{.Status}}'
docker logs hello
```
## Who does what?
You type `docker`. This is only a remote control. It talks to **dockerd**, the daemon that builds images and looks after networks and volumes. For running, it uses **containerd**, and this uses **runc**, a small tool that sets up namespaces and cgroups and starts the process. Images and runtimes follow an open standard, **OCI**. So an image from Docker also runs with Podman or in Kubernetes.
~ “A container is an isolated process on a shared kernel. Namespaces limit what it sees, cgroups limit what it uses. A virtual machine brings its own kernel, so it is heavier but better separated. The image is the read-only template, the container is the running instance.”
```task b1 | Start a container from the image `nginx:1.29-alpine` in the background. Call it `front`, and make it reachable on port 8080 of your computer. nginx itself listens on port 80.
hint: The order is -p YOUR-COMPUTER:CONTAINER.
sol:
docker run -d --name front -p 8080:80 nginx:1.29-alpine
```
```task b2 | Three containers are running. Stop only the one that is called `old`, and remove it. The others should stay.
hint: First stop, then rm. Or both in one with rm -f.
given: docker run -d --name web shop:1 ;; docker run -d --name old shop:1 ;; docker run -d --name cache redis:8-alpine
sol:
docker stop old
docker rm old
```
```quiz You run `docker run busybox:1.37 echo hi`. Afterwards `docker ps` is empty. Why?
* The program was finished, so the container ended | A container lives as long as its main program. With docker ps -a you still see it.
- `-d` is missing | With -d it would also have ended after a moment.
- echo deleted the container | It still exists, only stopped. --rm would have removed it.
```
```quiz A colleague says: “Containers are small virtual machines.” What is wrong?
* They have no own kernel | All containers on a machine share its kernel. They are isolated processes.
- They can't be limited in memory | They can, with cgroups.
- They always need Docker | Others can run them too, but that isn't the difference.
```
?* What is a container?
A process, or a few, that the Linux kernel isolates: namespaces limit what it sees, cgroups what it may use. Its files come from an image.
?* What is the difference between a container and a virtual machine?
A virtual machine has a whole operating system with its own kernel on virtual hardware. A container shares the kernel of the host. So it is smaller and starts faster, but the separation is weaker.
?* What is the difference between an image and a container?
The image is a read-only template. The container is a running (or stopped) instance of it with its own thin layer for changes.
?* What are namespaces and cgroups?
Kernel features. Namespaces give a process its own view: processes, network, mounts, host name, users. Cgroups measure and limit CPU, memory and more.
? What happens when you type `docker run`?
Docker looks for the image and fetches it if needed. It adds a writable layer, connects a network and mounts volumes. Then containerd and runc start the process.
? Does a stopped container still use anything?
No CPU and no memory, but disk: its changed files and its logs stay until `docker rm`.
? Can you run a Windows container on Linux?
No. The container uses the kernel of the host. On a Mac, Linux containers only work because a small Linux virtual machine runs in between.
?+ Are containers a security border?
A good one, but not as strong as a virtual machine, because a hole in the kernel is a hole for all. For strange code people add a layer: gVisor, Kata Containers, or separate machines.
?+ What are Docker, containerd and runc?
Docker is the tool for people: build, networks, volumes. containerd manages images and containers. runc starts one container and is then done. Kubernetes uses containerd without Docker.
