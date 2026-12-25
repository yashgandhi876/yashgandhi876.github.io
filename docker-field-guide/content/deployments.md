= You change the tyres of a car while it is driving: put on one new wheel, check whether it holds, only then take off an old one. A **Deployment** updates your app like this. Nobody on the road notices.
## Three floors
You talk to the **Deployment**. It manages **ReplicaSets**, one for each version. The ReplicaSet makes sure that the right number of **pods** is there.
```run Update to version 2
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl rollout status deployment/shop
kubectl set image deployment/shop shop=shop:2
kubectl rollout status deployment/shop
kubectl get replicasets
kubectl get pods -o jsonpath='{.items[*].spec.containers[0].image}'
```
There are two ReplicaSets: the new one with 3 pods, the old one with 0. The old one isn't thrown away. It is the way back.
@demo wheels
## How fast, how careful?
Two numbers control the **rolling update**. Both are 25 % if you say nothing:
| Setting | Question | Example with 4 pods |
|---|---|---|
| `maxSurge` | How many **more** may there be for a moment? | `1`: at most 5 |
| `maxUnavailable` | How many may be **missing**? | `0`: always at least 4 |
`maxSurge: 1, maxUnavailable: 0` is the careful way: first a new one that is ready, only then an old one goes.
The other strategy is `Recreate`: all old ones out, then the new ones in. There is a gap, but never two versions at the same time. You need that if the two can't stand each other, for example because of the database.
## A bad version
What if version 3 doesn't even exist?
```run The update gets stuck, and the shop stays open
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl rollout status deployment/shop
kubectl set image deployment/shop shop=shop:3
kubectl rollout status deployment/shop --timeout=20s
kubectl get pods --no-headers | cut -c1-55
kubectl get deployment shop
kubectl rollout undo deployment/shop
kubectl rollout status deployment/shop
kubectl get deployment shop -o wide | cut -c1-90
```
The new pod can't fetch its image and never gets ready. So the old ones stay, and the customers notice nothing. `rollout undo` goes back to the version before.
! This safety only works if Kubernetes knows when a pod is **ready**. Without a readiness probe, a version that starts but answers with errors would also be rolled out completely.
## What starts a rollout?
Only a change in the **template** of the pod: image, environment, resources. A new number of `replicas` only scales. `kubectl rollout restart` renews all pods without another change, for example to read a new secret.
```run Look back
kubectl create deployment shop --image=shop:1
kubectl rollout status deployment/shop
kubectl set image deployment/shop shop=shop:2
kubectl rollout status deployment/shop
kubectl rollout history deployment/shop
```
Ten old versions are kept (`revisionHistoryLimit`).
> The way back only changes the pods. It does **not** undo changes in the database. So change databases in small steps that both versions can live with: first add the new column, later delete the old one.
## Other ways to update
- **Rolling**: pod by pod. The normal way.
- **Blue-green**: the new version stands complete beside the old one. Then you turn the switch (the selector of the Service). Going back is quick, but for a while you need twice the machines.
- **Canary**: first 5 % of the visitors get the new version. You look at errors and times, then more. For exact shares you need the Gateway API or a tool such as Argo Rollouts.
@fig strategies
~ “A Deployment manages one ReplicaSet per version. In a rolling update the new one grows and the old one shrinks, controlled by maxSurge and maxUnavailable. Readiness decides when it goes on. With rollout undo I go back, because the old ReplicaSet is still there.”
```task de1 | `shop` runs with version 1. Update it to `shop:2`. The container in it is called `shop`.
hint: kubectl set image deployment/NAME CONTAINER=IMAGE
given: kubectl create deployment shop --image=shop:1 --replicas=3 ;; kubectl rollout status deployment/shop
sol:
kubectl set image deployment/shop shop=shop:2
kubectl rollout status deployment/shop
```
```task de2 | Somebody rolled out `shop:9`, and that doesn't exist. Bring the Deployment back to the version that worked.
hint: kubectl rollout …
state: then
given: kubectl create deployment shop --image=shop:1 --replicas=3 ;; kubectl rollout status deployment/shop ;; kubectl set image deployment/shop shop=shop:9 ;; sleep 5
then: kubectl rollout status deployment/shop ;; kubectl get deployment shop -o jsonpath='{.spec.template.spec.containers[0].image}' ;; kubectl get pods --no-headers | grep -c Running ;; kubectl get pods --no-headers | grep -c shop
sol:
kubectl rollout undo deployment/shop
kubectl rollout status deployment/shop
```
```task de3 | During an update there must never be fewer than 4 pods that are ready, and never more than 5 in total. Complete the Deployment and apply it.
hint: strategy: with type: RollingUpdate and rollingUpdate: maxSurge / maxUnavailable, on the same level as replicas.
start:
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 4
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
=== run
kubectl apply -f shop.yaml
sol:
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
=== run
kubectl apply -f shop.yaml
```
```quiz You change `replicas` from 3 to 6. Is there a new ReplicaSet?
* No, the same one gets a higher number | Only a change in the pod template makes a new version.
- Yes, every change is a new version | Only changes in the template are.
- Yes, one for the three new pods | A ReplicaSet has as many pods as needed.
```
?* What is the difference between a Deployment and a ReplicaSet?
The ReplicaSet keeps the number of equal pods. The Deployment manages ReplicaSets and can thereby update and go back. You nearly always use the Deployment.
?* How does a rolling update work?
A new ReplicaSet grows step by step, the old one shrinks. maxSurge and maxUnavailable set the limits, readiness decides when it goes on.
?* How do you go back?
`kubectl rollout undo`, if needed with `--to-revision`. If you work with git, better by undoing the change there.
?* How do you get zero downtime?
Several replicas, a readiness probe, `maxUnavailable: 0`, a clean end on SIGTERM, and database changes that suit both versions.
? What is the difference between blue-green and canary?
Blue-green switches all at once between two complete versions. Canary gives a small part of the traffic to the new one first.
? When do you use `Recreate`?
When two versions mustn't run at the same time, or a volume can only be used once. There is a short break.
? How does Kubernetes notice that a rollout is stuck?
If there is no progress for 10 minutes (`progressDeadlineSeconds`), it reports it. It doesn't go back by itself.
? How do you restart all pods without a change?
`kubectl rollout restart deployment/x`. They are renewed one after another.
?+ How does the Deployment know which ReplicaSet belongs to which version?
By a hash of the pod template. It is in the name and in the label `pod-template-hash`.
