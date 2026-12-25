= A **Dockerfile** is a recipe. Docker is a cook with a good memory: if a step and its ingredients are the same as last time, the cook takes the finished dish out of the fridge. But from the first changed step on, everything has to be cooked again.
## A good first Dockerfile
```run Build and start
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js .
EXPOSE 8080
USER node
CMD ["node", "server.js"]
=== run
docker build -t my-shop .
docker run -d --name web -p 8080:8080 my-shop
sleep 1
curl -s localhost:8080
```
| Line | In plain words |
|---|---|
| `FROM` | On which image do we build? |
| `WORKDIR` | Go into this folder. Create it if it is missing. |
| `COPY` | Take files from your computer into the image. |
| `RUN` | Do something **while building**, and keep the result. |
| `ENV` | A setting that is also there later, when it runs. |
| `EXPOSE` | A note: “I listen here.” It opens nothing. |
| `USER` | From now on as this user, not as root. |
| `CMD` | What to do **when starting**. |
> `RUN` happens once, while building. `CMD` happens at every start. This is asked again and again.
## The fridge: the build cache
Now the most important trick. We build, change one line of the app, and build again:
```run Only what changed
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "server.js"]
=== run
docker build -t good .
echo "// a small change" >> server.js
docker build -t good .
```
The second build is quick: `npm ci` is `CACHED`, because `package.json` is the same. In this page the times are estimates. On a real computer you feel the difference even more.
@demo cache
> Put what changes **seldom** at the top, and what changes **often** at the bottom. First the list of libraries, then install, then your code.
How does Docker know that nothing changed? For `COPY` it compares the **content** of the files. For `RUN` it only compares the **text** of the command and what lies below. So `RUN apt-get update` stays in the fridge for weeks, although there would be news. This is why `update` and `install` belong into one line: `RUN apt-get update && apt-get install -y curl`.
## What doesn't belong in the box
`docker build .` hands the whole folder to Docker: the **build context**. In `.dockerignore` you write what should stay outside.
```run Leave things at home
=== .dockerignore
node_modules
.git
.env
*.md
=== .env
DB_PASSWORD=secret
=== notes.md
do not ship me
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY . .
CMD ["node", "server.js"]
=== run
docker build -q -t clean .
docker run --rm clean ls -A
```
Without this file `.env` would be in the image, and with it your password. The build also gets quicker, and changes to `notes.md` don't spoil the cache.
## ARG or ENV?
| | `ARG` | `ENV` |
|---|---|---|
| There while building | yes | yes |
| There while running | **no** | yes |
| Change it | `docker build --build-arg` | `docker run -e` |
```run Both at work
=== Dockerfile
FROM node:26-alpine
ARG BUILD=unknown
ENV GREETING=Namaste
RUN echo "built as $BUILD" > /built.txt
COPY server.js .
CMD ["node", "server.js"]
=== run
docker build -q -t both --build-arg BUILD=42 .
docker run --rm both cat /built.txt
docker run --rm both sh -c 'echo "greeting: $GREETING, build: $BUILD"'
docker run --rm -e GREETING=Hola both sh -c 'echo "greeting: $GREETING"'
```
! Neither is a place for passwords. `ENV` is written in the image, and `ARG` can be read in `docker history`. For secrets while building there is `RUN --mount=type=secret`, in the chapter about [small and safe images](small.html).
## COPY or ADD?
`COPY` copies. `ADD` can do more: fetch from an address, and unpack archives by itself. Because surprises are bad, the rule is: **always COPY, and ADD only if you want exactly that.**
~ “I order the Dockerfile from seldom to often: base, list of dependencies, install, then the code. So the cache works. I have a .dockerignore, combine update and install, use fixed versions, and don't run as root.”
```task d1 | In this Dockerfile every small change to the code installs all libraries again. Change the order so that `npm ci` comes from the cache if only `server.js` changed. Build it as `quick`.
hint: Copy only package*.json first, then install, then copy the rest.
state: then
start:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY . .
RUN npm ci
CMD ["node", "server.js"]
=== run
docker build -t quick .
then: echo "// changed" >> server.js ;; docker build -t quick . | grep "npm ci" | grep -c CACHED ;; docker run --rm quick ls node_modules ;; docker run --rm quick grep -c changed server.js
sol:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "server.js"]
=== run
docker build -t quick .
```
```task d2 | Write a Dockerfile for the shop: from `node:26-alpine`, in the folder `/app`, only with `server.js`, as user `node`, greeting everybody with `Namaste` (the setting is called `GREETING`). Build it as `namaste`.
hint: FROM, WORKDIR, ENV, COPY, USER, CMD.
state: then
start:
=== Dockerfile
FROM node:26-alpine
=== run
docker build -t namaste .
then: docker run --rm namaste ls ;; docker run --rm namaste whoami ;; docker run --rm namaste pwd ;; docker run -d --name x1 -p 9000:8080 namaste | wc -l ;; sleep 1 ;; curl -s localhost:9000 | head -c 7
sol:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
ENV GREETING=Namaste
COPY server.js .
USER node
CMD ["node", "server.js"]
=== run
docker build -t namaste .
```
```quiz `EXPOSE 8080` stands in the Dockerfile. You start it with `docker run -d shop`. Can you reach it on `localhost:8080`?
* No | EXPOSE is only a note. The door is opened with -p 8080:8080.
- Yes, that is what EXPOSE is for | It documents the port and is used by -P, but opens nothing by itself.
- Only as root | The user has nothing to do with it.
```
```quiz Which line is best in a Debian image?
* `RUN apt-get update && apt-get install -y curl` | Together. So the list is never older than the installation.
- `RUN apt-get update`, then `RUN apt-get install -y curl` | The first line stays in the cache for weeks. Then the list is old, and the install fails.
- `RUN apt-get install -y curl` | The base image usually has no package lists.
```
?* How does the build cache work?
For each step Docker asks: same step, same input, same layer below? Then it takes the finished layer. From the first change on, all following steps run again.
?* How do you make a Docker build quicker?
Copy the list of dependencies first and install, then the code. A .dockerignore. A smaller base. And give the build server a cache from the registry.
?* What is the difference between `COPY` and `ADD`?
COPY only copies. ADD can also load from an address and unpack archives. Use COPY unless you need this.
?* What is the difference between `RUN` and `CMD`?
RUN runs while building and creates a layer. CMD is only stored, and runs when the container starts.
? What is the difference between `ARG` and `ENV`?
ARG exists only while building. ENV is also there in the running container. Both are no place for secrets.
? What is the build context?
The folder that you hand over to the build, usually `.`. COPY can only take files from there. `.dockerignore` makes it smaller.
? What does `EXPOSE` do?
It documents which port the app uses. It opens nothing. That is what `-p` is for.
? Why put `apt-get update` and `install` into one line?
RUN is cached by its text. Alone, `update` would stay old, and install would ask for packages that no longer exist.
?+ How do you find out why a step wasn't cached?
Look for the first step without CACHED. There something changed: a file, an ARG, or a tag. Often it is `COPY . .` with a file that is always new, such as a log.
?+ What is BuildKit?
The builder that Docker has used for years. It leaves out stages that nobody needs, works on several at once, and can mount secrets and caches.
