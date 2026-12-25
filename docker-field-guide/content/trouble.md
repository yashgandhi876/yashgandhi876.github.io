= A good doctor doesn't guess. They ask: Where does it hurt? Since when? Then they measure, always in the same order. Error messages sound frightening, but each one tells you **where to look next**.
## The four commands
| Command | Answers |
|---|---|
| `kubectl get pods` | What state is it in? How many restarts? |
| `kubectl describe pod X` | **What happened?** Read the events at the very bottom. |
| `kubectl logs X` (`--previous`) | What did the program say (before it died)? |
| `kubectl exec X -- …` | How does the world look from inside? |
Always in this order. If the container never started, there are no logs. Then only `describe` helps.
@demo doctor
## Image can't be fetched
```run ImagePullBackOff
kubectl run web --image=shop:7
sleep 8
kubectl get pod web --no-headers | grep -oE "ErrImagePull|ImagePullBackOff"
kubectl describe pod web | grep -oE "Failed to pull image .shop:7." | head -1
```
Reasons: wrong name or tag, a private registry without `imagePullSecrets`, or the registry limits downloads. **BackOff** only means: “I'll wait a little longer before every new try.”
## Falls over again and again
```run CrashLoopBackOff
kubectl run api --image=shop:1 --env=NEED_DB=yes
sleep 12
kubectl get pod api --no-headers | grep -oE "Error|CrashLoopBackOff" | wc -l
kubectl logs api
kubectl get pod api -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}'
```
**CrashLoopBackOff** isn't a cause. It only says: “it starts, ends, starts, ends.” The cause is in the log or in the exit code:
| Exit code | Look here |
|---|---|
| `0` | The program simply finished. Wrong command? Should it be a Job? |
| `1`, `2` … | Error in the app: read the log |
| `126`, `127` | Command not there or not executable |
| `137` | Memory (`OOMKilled`), or a liveness probe that kills |
| `143` | Asked to end by SIGTERM |
## Doesn't find a place
```run Pending
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: giant
spec:
  containers:
    - name: shop
      image: shop:1
      resources:
        requests: { cpu: "8" }
=== run
kubectl apply -f pod.yaml
sleep 2
kubectl get pod giant --no-headers | grep -o Pending
kubectl describe pod giant | grep -oE "0/3 nodes are available|2 Insufficient cpu|1 node.s. had untolerated taint" | sort -u
```
The scheduler explains it node by node. You only have to read it.
## The whole table
| You see | Usually means | Next step |
|---|---|---|
| `Pending` | no node fits, or the volume is missing | `describe`: events |
| `ContainerCreating` for long | volume or network not ready | `describe`: events |
| `ErrImagePull`, `ImagePullBackOff` | name, tag, access | `describe`: events |
| `CreateContainerConfigError` | ConfigMap or Secret missing | `describe`: events |
| `RunContainerError` | command doesn't exist, wrong rights | `describe`: events |
| `CrashLoopBackOff` | the program ends | `logs --previous`, exit code |
| `OOMKilled` | memory limit too small, or a leak | measure memory |
| `Running`, `0/1` | readiness probe fails | `describe`: probe, `logs` |
| `Running`, but not reachable | Service: labels, ports, policy | endpoints |
| `Terminating` for long | app ignores SIGTERM, or a finalizer waits | `describe`, grace period |
## The Service doesn't answer
Go along the way, from the inside to the outside:
1. Does the app answer **in the pod**? `kubectl exec X -- wget -qO- localhost:8080`
2. Does the Service have **endpoints**? If not: labels or readiness.
3. Is `targetPort` right? Does the app listen on `0.0.0.0`?
4. Is a **NetworkPolicy** in the way?
5. Only then: Ingress, certificate, DNS, load balancer.
```run Port mixed up
kubectl create deployment shop --image=shop:1
kubectl expose deployment shop --port=80 --target-port=80
kubectl rollout status deployment/shop
kubectl exec deploy/shop -- wget -qO- localhost:8080/health
kubectl exec deploy/shop -- wget -T 3 -qO- http://shop/health
kubectl describe service shop | grep -E "^TargetPort"
```
There is an endpoint, but the door number is wrong: 80 instead of 8080.
## And with plain Docker?
```run The same way of thinking
docker run -d --name api -e NEED_DB=yes shop:1
sleep 1
docker ps -a --format '{{.Names}}: {{.Status}}' | cut -c1-15
docker logs api
docker inspect api -f '{{.State.ExitCode}} {{.State.OOMKilled}}'
docker run --rm --entrypoint sh shop:1 -c 'ls /app'
```
With `--entrypoint sh` you look into an image whose program doesn't start.
~ “First get, then describe with the events, then logs with --previous, then exec. CrashLoopBackOff is only the symptom. The exit code and the last log tell the cause. If a Service doesn't answer, I check the endpoints first.”
```task t1 | The Deployment `api` keeps crashing. Find out why, and repair it without deleting it. The address of the database is `redis://cache`.
hint: kubectl logs deploy/api tells what is missing. kubectl set env deployment/api NAME=VALUE
state: then
given: kubectl create deployment api --image=shop:1 ;; kubectl set env deployment/api NEED_DB=yes ;; sleep 5
start:
kubectl get pods
then: kubectl rollout status deployment/api --timeout=60s | tail -1 ;; kubectl exec deploy/api -- printenv NEED_DB DB_URL ;; kubectl get deployment api -o jsonpath='{.status.readyReplicas}'
sol:
kubectl logs deploy/api
kubectl set env deployment/api DB_URL=redis://cache
```
```task t2 | The new version hangs. Look at the reason, and bring the shop to the version that was really meant: `shop:2`.
hint: kubectl describe pod shows the mistyped image. Then kubectl set image.
state: then
given: kubectl create deployment shop --image=shop:1 --replicas=2 ;; kubectl rollout status deployment/shop ;; kubectl set image deployment/shop shop=shopp:2 ;; sleep 6
start:
kubectl get pods
then: kubectl rollout status deployment/shop --timeout=60s | tail -1 ;; sleep 2 ;; kubectl get pods -o jsonpath='{.items[*].spec.containers[0].image}'
sol:
kubectl set image deployment/shop shop=shop:2
```
```task t3 | Two mistakes prevent the shop from being reached: `http://shop/health` should answer `ok` in the cluster. Correct `app.yaml`.
hint: Look at the endpoints, and at the readiness probe. On which port does the shop listen?
state: then
start:
=== app.yaml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector: { app: shop, tier: web }
  ports: [{ port: 80, targetPort: 8080 }]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
          readinessProbe:
            httpGet: { path: /ready, port: 80 }
            periodSeconds: 1
=== run
kubectl apply -f app.yaml
sleep 5
kubectl get pods
kubectl describe service shop | grep Endpoints
then: kubectl rollout status deployment/shop --timeout=30s | tail -1 ;; sleep 2 ;; kubectl exec deploy/shop -- wget -T 3 -qO- http://shop/health
sol:
=== app.yaml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector: { app: shop }
  ports: [{ port: 80, targetPort: 8080 }]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }
            periodSeconds: 1
=== run
kubectl apply -f app.yaml
```
```quiz A pod is in `CrashLoopBackOff`, `kubectl logs` is empty. What do you look at next?
* `kubectl logs --previous` and the exit code in `describe` | The new container has perhaps not written anything yet. The old one knows why it died.
- Delete the pod and hope | The next one crashes in the same way.
- Restart the node | It hardly ever has to do with the node.
```
?* A pod is in `CrashLoopBackOff`. What do you do?
`describe` (events, exit code, reason), `logs --previous`. Usually a missing setting, an error at the start, too little memory, or an impatient liveness probe.
?* What does `ImagePullBackOff` mean?
The image can't be fetched: name or tag wrong, no access, registry limited or not reachable. The events tell which.
?* A pod stays `Pending`. Why?
No node has enough free (requests), taints, selectors, or a volume that isn't ready. `describe` lists it for each node.
?* The pods are running, but the app isn't reachable. How do you go about it?
From the inside out: answer in the pod, endpoints of the Service, targetPort, NetworkPolicy, Ingress, DNS.
? How do you debug a container without a shell?
`kubectl debug -it pod/x --image=busybox --target=container`: a helper container in the same pod.
? A namespace stays in `Terminating`. Why?
An object in it has a finalizer that nobody works off, often because its operator is already gone.
? A container ends with 0 and is restarted again and again. Why?
The program finishes, but `restartPolicy: Always` starts it again. Use a Job, or a command that keeps running.
? How do you find out who changed something?
The rollout history, the audit log of the API server, and best of all: changes only through git.
?+ A node is `NotReady`. What do you look at?
`describe node` (memory, disk, network), then on the node: is the kubelet running, is containerd running, is the disk full?
?+ Requests are sometimes slow, the CPU looks fine. What is a suspect?
CPU throttling by a limit that is too tight. Averages hide short peaks. Look at the throttling metric.
