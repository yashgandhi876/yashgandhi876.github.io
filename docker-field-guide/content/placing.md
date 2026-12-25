= At a big party you decide who sits where. Some have wishes (“near the window”), some tables carry a sign (“family only”), and the two loud uncles should sit far apart. In the cluster the **scheduler** does this job.
## Filter, then score
For each new pod the scheduler does two steps: it **strikes out** all nodes that don't fit (not enough room, wrong label, a taint). It gives the others **points**, and the best one wins. After that it never moves the pod again.
```run Who sits where?
kubectl create deployment shop --image=shop:1 --replicas=4
kubectl rollout status deployment/shop
kubectl get pods -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort | uniq -c
```
The replicas are spread by themselves over both workers. Nobody sits on `control`.
@demo party
## Wishes of the pod
| Tool | Sounds like | Strict? |
|---|---|---|
| `nodeSelector` | “only on nodes with this label” | yes |
| node affinity | the same, with more ways of saying it | `required…` or `preferred…` |
| pod affinity | “near to those pods” | both |
| pod **anti**-affinity | “not beside my own kind” | both |
| topology spread | “evenly over nodes or zones” | both |
```run Only where the fast disk is
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: db
spec:
  nodeSelector:
    disk: fast
  containers:
    - name: db
      image: redis:8-alpine
=== run
kubectl apply -f pod.yaml
sleep 2
kubectl get pod db --no-headers
kubectl label node node-2 disk=fast
kubectl wait --for=condition=Ready pod/db
kubectl get pod db -o jsonpath='{.spec.nodeName}'
```
First no node fits, so it waits. As soon as one gets the label, it goes on by itself.
## Signs on the node: taints
A **taint** is a sign on the node: “Keep out!” A **toleration** is a pass in the pod: “I may ignore this sign.”
```run A node for special guests
kubectl taint node node-2 only=gpu:NoSchedule
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl rollout status deployment/shop
kubectl get pods -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort -u
kubectl taint node node-2 only=gpu:NoSchedule-
```
| Effect | Means |
|---|---|
| `NoSchedule` | nobody new comes in, those inside stay |
| `PreferNoSchedule` | please not, but if need be |
| `NoExecute` | nobody new, and those inside must leave |
! A toleration is only **permission**, not a wish. A pod with the pass may go to the special node, but doesn't have to. To reserve a node **and** bring the right pods there, you need both: a taint and a node selector.
## Clear out a node
A machine needs an update. `cordon` closes the door for new ones. `drain` also asks everybody inside to leave, politely, one eviction at a time.
```run Out for maintenance
kubectl create deployment shop --image=shop:1 --replicas=4
kubectl rollout status deployment/shop
kubectl drain node-1 --ignore-daemonsets | grep -c "evicting pod"
kubectl rollout status deployment/shop
kubectl get nodes --no-headers | cut -c1-34
kubectl get pods -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort -u
kubectl uncordon node-1
```
After `uncordon` the pods don't wander back by themselves. The scheduler only decides about new ones.
## Not all at once
What if all copies happen to sit on this node? A **PodDisruptionBudget** says: “at least 2 must always be left.” Then `drain` waits until a replacement is ready.
```run With a budget
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl rollout status deployment/shop
kubectl create pdb shop --selector=app=shop --min-available=2
kubectl get pdb shop -o jsonpath='{.spec.minAvailable}'
```
It protects only against **wanted** disruptions, such as drain and updates of the cluster. If a machine burns down, no budget helps. For that you have copies on several nodes and zones.
~ “The scheduler filters and scores. Selectors and affinity are wishes of the pod, taints are a refusal of the node, a toleration is only a permission. For maintenance I drain, and a PodDisruptionBudget makes sure enough stay.”
```task pl1 | `node-1` is to be repaired. Clear it out, so that no pod of `shop` runs there and no new ones come.
hint: kubectl drain NODE, with --ignore-daemonsets.
state: then
given: kubectl create deployment shop --image=shop:1 --replicas=4 ;; kubectl rollout status deployment/shop
then: kubectl rollout status deployment/shop --timeout=60s | tail -1 ;; kubectl get pods -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort | uniq -c ;; kubectl get node node-1 -o jsonpath='{.spec.unschedulable}'
sol:
kubectl drain node-1 --ignore-daemonsets
```
```task pl2 | `node-2` has a taint `only=gpu:NoSchedule` and the label `kind=gpu`. Write the pod so that it runs exactly there.
hint: You need both: a toleration (the pass) and a nodeSelector (the wish).
state: then
given: kubectl taint node node-2 only=gpu:NoSchedule ;; kubectl label node node-2 kind=gpu
start:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: train
spec:
  containers:
    - name: train
      image: shop:1
=== run
kubectl apply -f pod.yaml
then: kubectl wait --for=condition=Ready pod/train --timeout=20s ;; kubectl get pod train -o jsonpath='{.spec.nodeName} {.spec.nodeSelector}'
sol:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: train
spec:
  nodeSelector:
    kind: gpu
  tolerations:
    - key: only
      operator: Equal
      value: gpu
      effect: NoSchedule
  containers:
    - name: train
      image: shop:1
=== run
kubectl apply -f pod.yaml
```
```quiz A pod tolerates the taint of the GPU node. Where does it run?
* On any node that fits, maybe the GPU node | The toleration allows, it doesn't pull.
- Certainly on the GPU node | For this it also needs a node selector or affinity.
- Nowhere | It fits everywhere.
```
?* How does the scheduler choose a node?
It filters out nodes that don't fit (room, labels, taints, volumes) and scores the rest. The best gets the pod.
?* What are taints and tolerations?
A taint keeps pods away from a node. A toleration in the pod allows it to go there all the same. It doesn't pull it there.
?* What is the difference between node affinity and `nodeSelector`?
nodeSelector knows only “label is equal”. Affinity also knows in, not in, exists, and soft wishes.
?* How do you spread replicas over several zones?
With topologySpreadConstraints on `topology.kubernetes.io/zone`, or pod anti-affinity.
? What is the difference between `cordon` and `drain`?
cordon: no new pods. drain: cordon, and move the existing ones out.
? What does a PodDisruptionBudget protect against?
Against too many wanted interruptions at once. Not against a machine that fails.
? Why does `drain` hang?
A PodDisruptionBudget allows nothing more, for example `minAvailable: 1` with only one replica.
? What does `NoExecute` do?
Pods without a matching toleration are thrown out at once. This is how Kubernetes also clears nodes that no longer answer.
?+ Pods sit unevenly after a node comes back. What now?
The scheduler doesn't move anything. A `rollout restart` shares them out anew, or the descheduler does it regularly.
?+ What is a PriorityClass?
More important pods may push out less important ones if there is no room.
