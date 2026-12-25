= You call into a house: “Please come down, we are leaving!” If the child at the door hears it, it packs up and comes. If somebody stands at the door who doesn't pass anything on, nobody comes, and after ten seconds you pull the plug. The one at the door is **process number 1**.
## CMD and ENTRYPOINT
Both say what happens at the start. The difference shows when somebody writes something after the image name:
| Dockerfile | `docker run img` | `docker run img b` |
|---|---|---|
| `CMD ["echo","a"]` | `echo a` | `b` (replaced) |
| `ENTRYPOINT ["echo","a"]` | `echo a` | `echo a b` (appended) |
| `ENTRYPOINT ["echo"]` and `CMD ["a"]` | `echo a` | `echo b` |
```run Try it out
=== Dockerfile
FROM busybox:1.37
ENTRYPOINT ["echo", "Hello"]
CMD ["world"]
=== run
docker build -q -t hello .
docker run --rm hello
docker run --rm hello Asha
docker run --rm --entrypoint date hello -u +%s | wc -l
```
@demo words
> **ENTRYPOINT is the program, CMD are the default arguments.** For a normal app `CMD` alone is enough. ENTRYPOINT makes sense if the image is meant to be one certain tool.
## Two ways of writing it
- **Exec form**, a list: `CMD ["node", "server.js"]`. Docker starts exactly this program.
- **Shell form**, a text: `CMD node server.js`. Docker starts `/bin/sh -c "node server.js"`.
In the shell form you can use `$VARIABLES` and `&&`. But now a shell stands at the door.
## docker stop and process number 1
`docker stop` sends the signal **SIGTERM**: “please finish”. It waits 10 seconds. Then comes **SIGKILL**, and that can't be ignored. A good app finishes open requests on SIGTERM, closes the database, and goes.
But a rule of Linux says: process number 1 ignores signals for which it has no handler. A shell has none, and doesn't pass the signal on.
```run Who hears it?
docker run -d --name polite shop:1
docker run -d --name deaf busybox:1.37 sh -c 'sleep 1000; echo end'
sleep 1
docker stop polite deaf
docker logs polite
docker ps -a --format '{{.Names}}: {{.Status}}'
```
The shop hears it, says goodbye and ends with `0`. The other one needs 10 seconds and ends with `137`: pulled out of the wall.
@demo goodbye
In many books it says: “the shell form never gets signals”. Today it is a bit different. For a single command, the shells in Alpine and Debian give up their place to the program, as if you had written `exec`. So `CMD node server.js` often works. But with `npm start`, with `a && b` where something comes after the app, or with a start script, it still goes wrong. The exec form always works.
! If you need a start script, end it with **`exec "$@"`**. Then the app takes the place of the script and becomes number 1.
```run A start script that gives up its place
=== entry.sh
#!/bin/sh
echo "preparing for $USER_NAME"
exec "$@"
=== Dockerfile
FROM shop:1
COPY entry.sh .
ENTRYPOINT ["sh", "entry.sh"]
CMD ["node", "server.js"]
=== run
docker build -q -t scripted .
docker run -d --name web -e USER_NAME=Asha scripted
sleep 1
docker stop web
docker logs web
```
If you can't change the program, use `docker run --init`. It puts a tiny doorman at number 1 who passes signals on and clears away dead child processes (**zombies**).
## What the exit code tells
| Code | Meaning |
|---|---|
| `0` | finished, all good |
| `1` and others | the program itself reported an error. Read the logs. |
| `125` | Docker itself couldn't start it |
| `126`, `127` | command can't be run, or doesn't exist |
| `137` | killed with SIGKILL (128 + 9): too much memory, or stopped too slowly |
| `143` | ended by SIGTERM (128 + 15) |
## When it falls over: restart policies
| `--restart` | Starts again … |
|---|---|
| `no` (normal) | never |
| `on-failure:3` | only after an error, at most 3 times |
| `always` | always, also after a restart of Docker |
| `unless-stopped` | like always, but not if you stopped it yourself |
```run Get up again
docker run -d --name shaky --restart on-failure:3 busybox:1.37 sh -c 'echo trying; exit 1'
sleep 5
docker logs shaky
docker inspect shaky -f 'restarts: {{.RestartCount}}, exit code: {{.State.ExitCode}}'
```
~ “CMD gives defaults that can be replaced, ENTRYPOINT fixes the program. I use the exec form, so the app is process number 1 and gets SIGTERM. Then it can finish cleanly within the grace period. 137 means it was killed.”
```task s1 | Build an image `greet` from `busybox:1.37`. `docker run greet` should print `Hello friend`, and `docker run greet Ravi` should print `Hello Ravi`.
hint: The fixed part goes into ENTRYPOINT, the part that can be replaced into CMD.
state: then
start:
=== Dockerfile
FROM busybox:1.37
=== run
docker build -t greet .
then: docker run --rm greet ;; docker run --rm greet Ravi
sol:
=== Dockerfile
FROM busybox:1.37
ENTRYPOINT ["echo", "Hello"]
CMD ["friend"]
=== run
docker build -t greet .
```
```task s2 | This container takes 10 seconds to stop and is then killed. Change the script so that the shop hears the signal and ends with code 0. Build it as `polite`.
hint: One word before "$@" is missing, so that the shop takes the place of the script.
state: then
start:
=== entry.sh
#!/bin/sh
echo "getting ready"
"$@"
echo "the end"
=== Dockerfile
FROM shop:1
COPY entry.sh .
ENTRYPOINT ["sh", "entry.sh"]
CMD ["node", "server.js"]
=== run
docker build -t polite .
then: docker run -d --name x1 polite | wc -l ;; sleep 1 ;; docker stop x1 ;; docker inspect x1 -f '{{.State.ExitCode}}' ;; docker logs x1 | head -2
sol:
=== entry.sh
#!/bin/sh
echo "getting ready"
exec "$@"
=== Dockerfile
FROM shop:1
COPY entry.sh .
ENTRYPOINT ["sh", "entry.sh"]
CMD ["node", "server.js"]
=== run
docker build -t polite .
```
```quiz `ENTRYPOINT ["ping"]` and `CMD ["localhost"]`. What does `docker run img example.com` do?
* `ping example.com` | The argument replaces CMD, ENTRYPOINT stays.
- `ping localhost example.com` | CMD is replaced, not extended.
- `example.com` | This would be so without ENTRYPOINT.
```
?* What is the difference between `CMD` and `ENTRYPOINT`?
Arguments after the image name replace CMD, but are appended to ENTRYPOINT. Together: ENTRYPOINT is the program, CMD its default arguments.
?* What is the difference between the exec form and the shell form?
Exec is a list and starts the program directly. Shell is a text and runs through `/bin/sh -c`. So variables work, but signals may not reach the app.
?* What happens on `docker stop`?
SIGTERM to process number 1, wait 10 seconds, then SIGKILL. With `-t 30` it waits longer.
?* What does exit code 137 mean?
128 + 9: the process was killed with SIGKILL. Usually it needed too much memory, or it didn't react to SIGTERM.
? Why is process number 1 special?
The kernel ignores signals for it if it has no handler, and it must clear away dead child processes. Normal programs don't expect this job.
? What is `--init` for?
It starts a tiny program as number 1 that passes signals on and collects zombies.
? How do you override the ENTRYPOINT?
With `docker run --entrypoint sh image`. Useful for looking into an image that doesn't start.
? Which restart policies are there?
`no`, `on-failure[:n]`, `always`, `unless-stopped`.
?+ What does your app have to do on SIGTERM?
Accept nothing new, finish open requests, give back connections, end. And all of it within the grace period.
