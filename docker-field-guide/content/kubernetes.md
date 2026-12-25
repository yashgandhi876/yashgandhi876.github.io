= You run ten containers on one computer. Fine. Now it is two hundred on thirty computers. At night one computer dies. Who notices? Who starts its containers somewhere else? Who shares out the visitors? **Kubernetes** is the caretaker who never sleeps. You say what you want, and it keeps looking until it is so.
## What it does for you
- **Puts** containers onto machines that have room.
- **Heals**: starts again what falls over, moves what sat on a dead machine.
- **Scales** up and down.
- **Updates** without a break, and goes back if it was wrong.
- Gives **names and shares out** the traffic.
What it doesn't do: build images, or replace your database backups. And it costs effort. For one small app on one machine, Compose or a ready platform is wiser. Say this in the interview too. It sounds experienced.
## Desired state
This is the heart of Kubernetes. You don't give orders such as “start a container”. You describe the goal: “**three** copies of the shop should run.” Little programs, the **controllers**, go round and round: *What is wanted? What is there? What is the difference?* They do only the difference.
```run Write down a wish
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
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
kubectl rollout status deployment/shop
kubectl get pods
kubectl apply -f shop.yaml
```
A **pod** is the wrapper around a container, more in the next chapter. The second `apply` says `unchanged`: the wish is already fulfilled. So you can apply the same file a hundred times.
Now we break something on purpose:
```run Delete one and look again
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl rollout status deployment/shop
kubectl get pods -o name | head -1 | xargs kubectl delete
kubectl rollout status deployment/shop
kubectl get deployment shop
```
Nobody gave the order “start a new one”. The controller only counted: wanted 3, there 2.
@demo loop
## Who is who
@fig cluster
A **cluster** is a group of machines (**nodes**). Some of them think, the others work.
| Part | Where | Job in one sentence |
|---|---|---|
| **API server** | control plane | The only counter. Everybody asks and reports here. |
| **etcd** | control plane | The memory: a database with all wishes and states. |
| **Scheduler** | control plane | Picks a node for every new pod. |
| **Controller manager** | control plane | The controllers that compare wish and reality. |
| **kubelet** | every node | Starts the containers of this node, looks after them, reports. |
| **kube-proxy** | every node | Rules in the network, so that Services lead to pods. |
| **Container runtime** | every node | Really runs the containers, mostly containerd. |
```run Your practice cluster
kubectl get nodes
kubectl describe node control | grep Taints
```
The page has one control plane and two workers. The control plane has a sign “no normal pods here”: a taint.
## What happens after kubectl apply?
This is a favourite question, because the answer shows whether you know the parts:
1. `kubectl` sends the file to the **API server**. It checks who you are, whether you may, and whether the file is correct. Then it writes the Deployment into **etcd**.
2. The **Deployment controller** sees a new Deployment and creates a **ReplicaSet**. The ReplicaSet controller creates three **pods**. So far they are only entries in the database.
3. The **scheduler** sees pods without a node, and enters a node for each.
4. The **kubelet** on this node sees “a pod for me”, fetches the image and starts the containers.
5. The kubelet reports back: `Running`.
Nobody gives orders to anybody. Each one watches the API server and does its part.
```run The diary of the cluster
kubectl create deployment shop --image=shop:1
kubectl rollout status deployment/shop
kubectl get deployment,replicaset,pod
kubectl events | cut -c1-58
```
> If the control plane fails, running containers **keep running**. Only nothing new happens: no healing, no scaling, no changes.
## YAML in four parts
Nearly every object has the same shape: `apiVersion` and `kind` (what is it?), `metadata` (name, labels), `spec` (**your wish**) and `status` (**the reality**, written by Kubernetes).
~ “Kubernetes is declarative. I describe the desired state, it lands in etcd through the API server, and controllers compare it all the time with reality. The scheduler picks the node, the kubelet starts the containers.”
```task k1 | Create a Deployment `front` with the image `nginx:1.29-alpine` and 2 replicas.
hint: kubectl create deployment NAME --image=… --replicas=2, or a YAML file.
sol:
kubectl create deployment front --image=nginx:1.29-alpine --replicas=2
```
```task k2 | The Deployment `shop` runs with one replica. Four are wanted. Change it, without deleting anything.
hint: kubectl scale deployment NAME --replicas=…
given: kubectl create deployment shop --image=shop:1 ;; kubectl rollout status deployment/shop
sol:
kubectl scale deployment shop --replicas=4
```
```quiz A Deployment wants 3 pods. You delete all 3 by hand. What happens?
* Three new ones are created | The controller sees: wanted 3, there 0.
- They are gone | To get rid of them, you delete the Deployment.
- The Deployment becomes 0 | Your wish in spec stays the same.
```
```quiz Which part decides on which node a pod runs?
* The scheduler | It writes the name of the node into the pod. The kubelet of this node starts it.
- The kubelet | It only starts what was assigned to its node.
- etcd | It only stores.
```
?* What is Kubernetes, and why do we need it?
A system that runs containers on many machines: placing, healing, scaling, updating, connecting. You describe the desired state, and it makes sure of it.
?* What are the parts of the control plane?
API server, etcd, scheduler, controller manager. In the cloud also the cloud controller manager.
?* What runs on every node?
kubelet, kube-proxy (or a replacement by the network plugin) and a container runtime such as containerd.
?* What happens when you run `kubectl apply`?
API server checks and stores in etcd. Controllers create ReplicaSet and pods. The scheduler picks nodes. The kubelet starts the containers and reports the state.
?* What does “declarative” mean?
You describe the goal and not the steps. The same file can be applied again and again, and it lies in git.
? What is the difference between `kubectl create` and `apply`?
`create` makes something new and fails if it exists. `apply` creates or changes until it fits the file.
? What happens if etcd is lost?
The cluster forgets everything. So it runs with 3 or 5 members, and is backed up.
? What happens if the control plane fails?
Running pods go on. But nothing is started, healed or changed until it is back.
? Does Kubernetes still use Docker?
Since version 1.24 not directly any more. It uses containerd or CRI-O. Images from Docker still run, because the format is the same.
?+ Why does etcd have an odd number of members?
Changes need a majority. With 3 one may fail, with 4 also only one. So the fourth brings nothing.
?+ When would you not use Kubernetes?
Few services, small team, one machine is enough. Then Compose, a virtual machine, or a managed platform is cheaper and simpler.
