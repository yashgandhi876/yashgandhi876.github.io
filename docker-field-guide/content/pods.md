= Flatmates share one address, one kitchen and one fridge, but everybody has their own room. A **pod** is such a flat for containers. Mostly only one lives in it. Kubernetes never moves a single container, always the whole flat.
## The smallest unit
```run A pod by hand
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
  labels:
    app: shop
spec:
  containers:
    - name: shop
      image: shop:1
      ports:
        - containerPort: 8080
=== run
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl get pod shop
kubectl exec shop -- wget -qO- localhost:8080
kubectl logs shop
```
All containers in a pod share the **network**: one IP address, and they reach each other on `localhost`. They can share **folders** too. They always run on the same node, and come and go together.
@demo flat
> One pod, one copy of your app. Web server and database do **not** belong in one pod: you want to scale and update them separately.
## Nobody saves a bare pod
A pod is mortal. If its node dies or somebody deletes it, it is gone. Nobody makes a new one, because nobody has the wish written down. So in practice you hardly ever create pods yourself, but a Deployment that makes them.
```run Gone is gone
kubectl run lonely --image=shop:1
kubectl wait --for=condition=Ready pod/lonely
kubectl delete pod lonely
kubectl get pods
```
## But a container in it gets up again
If the **program** ends, the kubelet starts the container again, in the same pod. How? `restartPolicy`: `Always` (normal), `OnFailure` or `Never`.
```run Crash and restart
kubectl run shop --image=shop:1
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- wget -qO- localhost:8080/crash
sleep 5
kubectl get pod shop
kubectl logs shop --previous
```
`RESTARTS` counts up. With `--previous` you read the last words of the container that died. If it crashes again and again, the kubelet waits longer every time: 10 seconds, 20, 40, up to 5 minutes. This waiting is called **CrashLoopBackOff**.
## Phases
| Phase | Meaning |
|---|---|
| `Pending` | accepted, but not running yet: no node, or the image is still being fetched |
| `Running` | on a node, at least one container is running |
| `Succeeded` | all ended with 0 and won't be started again |
| `Failed` | all ended, at least one with an error |
| `Unknown` | the node no longer answers |
! `Running` doesn't mean that the app works. For this there is **Ready**, in the chapter about [health](health.html).
## Labels: sticky notes
**Labels** are small notes: `app=shop`, `stage=test`. **Selectors** look for them. This is how everything in Kubernetes finds its pods: no lists, only notes.
```run Stick on and search
kubectl run a1 --image=shop:1 --labels=app=shop,stage=test
kubectl run a2 --image=shop:1 --labels=app=shop,stage=prod
kubectl run a3 --image=nginx:1.29-alpine --labels=app=front,stage=prod
kubectl get pods -l app=shop -o name
kubectl get pods -l 'stage=prod,app!=shop' -o name
kubectl label pod a1 owner=asha
kubectl get pods -l owner -o name
```
**Annotations** look similar but are only remarks for tools and people. You can't select by them.
## Init containers and sidecars
**Init containers** run before the app, one after the other, and must finish: wait for a database, prepare a folder.
A **sidecar** runs beside the app the whole time: collects logs, fetches certificates. Since version 1.33 there is a proper way for it: an init container with `restartPolicy: Always`. It starts before the app and ends after it.
```run A helper prepares the table
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: site
spec:
  volumes:
    - name: page
      emptyDir: {}
  initContainers:
    - name: write
      image: busybox:1.37
      command: [sh, -c, "echo 'Written by the init container' > /work/index.html"]
      volumeMounts:
        - { name: page, mountPath: /work }
  containers:
    - name: nginx
      image: nginx:1.29-alpine
      volumeMounts:
        - { name: page, mountPath: /usr/share/nginx/html }
=== run
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/site
kubectl exec site -- wget -qO- localhost
```
`emptyDir` is a folder that lives as long as the pod. Both containers see it.
~ “A pod is the smallest unit that Kubernetes places. Its containers share network and volumes and always run together on one node. Pods are disposable, so I let a Deployment create them. Labels connect everything.”
```task p1 | Write a pod `cache` with the image `redis:8-alpine` and the label `app: cache`.
hint: apiVersion: v1, kind: Pod, metadata with name and labels, spec with containers.
start:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name:
spec:
  containers:
=== run
kubectl apply -f pod.yaml
sol:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: cache
  labels:
    app: cache
spec:
  containers:
    - name: cache
      image: redis:8-alpine
=== run
kubectl apply -f pod.yaml
```
```task p2 | Several pods are running. Delete, with one command, all that have the label `stage=test`.
hint: delete also knows -l.
given: kubectl run a1 --image=shop:1 --labels=stage=test ;; kubectl run a2 --image=shop:1 --labels=stage=prod ;; kubectl run a3 --image=redis:8-alpine --labels=stage=test
sol:
kubectl delete pod -l stage=test
```
```quiz Two containers run in one pod. Both want to listen on port 8080. What happens?
* The second one can't start its server | They share one network, so every port exists only once.
- Each has its own address | Every pod has one address, not every container.
- Kubernetes shares out the requests | That is what a Service does, between pods.
```
?* What is a pod? Why not simply a container?
One or more containers that belong closely together: same network, same volumes, same node. So a helper can work beside the app without being built into its image.
?* When do you put two containers into one pod?
Only if one can't be without the other, for example a proxy or a log collector. Not for web server and database.
?* What is the difference between labels and annotations?
Labels are for searching and connecting (selectors). Annotations are remarks for tools and people.
?* What is an init container?
It runs to its end before the app starts. Several run one after the other. If one fails, it is repeated and the app waits.
? What is a sidecar?
A helper container that runs beside the app. Since 1.33 stable as an init container with `restartPolicy: Always`.
? A pod is `Pending`. What can it be?
No node has room or fits (taint, selector), or the volume isn't there. `kubectl describe pod` says it at the bottom.
? What happens to a pod when its node dies?
After about five minutes it is marked for deletion, and the Deployment creates a new one elsewhere. A bare pod isn't replaced.
? How do you look into an image without a shell?
`kubectl debug` attaches a helper container with tools to the running pod.
?+ What is the pause container?
A tiny container in every pod that holds the network. So the address stays when your container restarts.
?+ What is a static pod?
The kubelet starts it from a file on the node, without the API server. This is how the control plane itself often runs.
