= A hair dryer is the same in every country. Only the plug is different. Your image should be the same in test and in production. Only the settings are different, and they come from outside.
## ConfigMap: settings
```run As environment
=== app.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: shop-config
data:
  GREETING: Namaste
  PORT: "9000"
---
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  containers:
    - name: shop
      image: shop:1
      envFrom:
        - configMapRef:
            name: shop-config
=== run
kubectl apply -f app.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- wget -qO- localhost:9000
```
All values are texts. So `"9000"` needs quotation marks, otherwise the API server refuses it.
Single values you take with `valueFrom`, and whole files with a **volume**:
```run As a file
=== app.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: page
data:
  index.html: |
    <h1>Open until 8</h1>
---
apiVersion: v1
kind: Pod
metadata:
  name: front
spec:
  volumes:
    - name: page
      configMap: { name: page }
  containers:
    - name: nginx
      image: nginx:1.29-alpine
      volumeMounts:
        - { name: page, mountPath: /usr/share/nginx/html }
=== run
kubectl apply -f app.yaml
kubectl wait --for=condition=Ready pod/front
kubectl exec front -- wget -qO- localhost
```
## What happens on a change?
| Used as | After a change of the ConfigMap |
|---|---|
| environment | **nothing**, until the pod is new |
| file in a volume | the file changes by itself after up to about a minute. The app must read it again. |
| file with `subPath` | nothing |
@demo plug
> A simple, safe way: `kubectl rollout restart` after a change. Or put a hash of the content into the name (Kustomize does this by itself). Then a new setting is a new rollout, and you can go back.
## Secret: the same, for sensitive things
```run A Secret is not locked
kubectl create secret generic db --from-literal=password=mango42
kubectl get secret db -o jsonpath='{.data.password}'
kubectl get secret db -o jsonpath='{.data.password}' | base64 -d
kubectl describe secret db | tail -1
```
**Base64 is not encryption.** It is only another way of writing. So what is a Secret good for?
- Who may read it can be controlled **separately** (RBAC).
- It isn't shown in `describe`, and is only sent to nodes that need it, there in memory.
- The cluster can encrypt it in etcd, but you have to **switch this on** (cloud providers often do).
! Never put a Secret as YAML into git. Two common ways: store it in a vault (AWS Secrets Manager, HashiCorp Vault) and let the **External Secrets Operator** fetch it. Or encrypt it for git with **Sealed Secrets** or SOPS.
```run Use it, and hide it well
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  volumes:
    - name: db
      secret: { secretName: db }
  containers:
    - name: shop
      image: shop:1
      env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef: { name: db, key: password }
      volumeMounts:
        - { name: db, mountPath: /secrets, readOnly: true }
=== run
kubectl create secret generic db --from-literal=password=mango42
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- printenv DB_PASSWORD
kubectl exec shop -- cat /secrets/password
```
File or environment? Files are a little safer: the environment is inherited by child processes and likes to end up in error reports. Files can also be renewed without a restart.
## If something is missing
```run A pod waits for its settings
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: waits
spec:
  containers:
    - name: shop
      image: shop:1
      envFrom:
        - configMapRef: { name: not-there }
=== run
kubectl apply -f pod.yaml
sleep 4
kubectl get pod waits
kubectl create configmap not-there --from-literal=GREETING=Hola
kubectl wait --for=condition=Ready pod/waits
```
`CreateContainerConfigError` always means: a ConfigMap, a Secret or a key in it is missing. As soon as it is there, the pod starts by itself.
~ “The image stays the same everywhere, settings come from ConfigMaps, sensitive things from Secrets. Secrets are only base64, so I need RBAC, encryption in etcd and preferably an external vault. Environment variables change only with a new pod.”
```task co1 | Create a ConfigMap `shop-config` with `GREETING=Vanakkam`, and a pod `shop` from `shop:1` that takes all values from it as environment.
hint: envFrom with configMapRef.
state: then
start:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  containers:
    - name: shop
      image: shop:1
=== run
kubectl apply -f pod.yaml
then: kubectl wait --for=condition=Ready pod/shop ;; kubectl exec shop -- printenv GREETING ;; kubectl get configmap shop-config -o jsonpath='{.data}'
sol:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  containers:
    - name: shop
      image: shop:1
      envFrom:
        - configMapRef:
            name: shop-config
=== run
kubectl create configmap shop-config --from-literal=GREETING=Vanakkam
kubectl apply -f pod.yaml
```
```task co2 | The pod `api` doesn't start. Look for the reason and fix it, without changing `pod.yaml`. The password is `mango42`.
hint: kubectl describe pod api, at the very bottom.
state: then
start:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  containers:
    - name: api
      image: shop:1
      env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef: { name: db, key: password }
=== run
kubectl apply -f pod.yaml
sleep 3
kubectl describe pod api | tail -5
then: kubectl wait --for=condition=Ready pod/api --timeout=60s ;; kubectl exec api -- printenv DB_PASSWORD
sol:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  containers:
    - name: api
      image: shop:1
      env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef: { name: db, key: password }
=== run
kubectl create secret generic db --from-literal=password=mango42
kubectl apply -f pod.yaml
```
```quiz You change a ConfigMap that is used with `envFrom`. The app still shows the old value. Why?
* Environment variables are set only at the start | You need new pods: kubectl rollout restart.
- You have to wait a minute | This is only so with files in a volume.
- ConfigMaps can't be changed | They can, unless they are marked immutable.
```
?* What is the difference between a ConfigMap and a Secret?
Both store keys and values. Secrets are for sensitive things: separate rights, not shown in describe, can be encrypted in etcd. But they are only base64, not encrypted by themselves.
?* How do you get settings into a pod?
As environment (`env`, `envFrom`) or as files through a volume.
?* Are Secrets safe?
Not without further work. RBAC, encryption at rest, no YAML in git, better an external vault.
? What happens when a ConfigMap changes?
Files are renewed after a while, environment variables not. Usually you do a rollout restart.
? What does `CreateContainerConfigError` mean?
A ConfigMap or Secret that the pod needs, or a key in it, is missing.
? What do Helm and Kustomize do?
Both create YAML for several environments. Helm with templates and values, as installable packages. Kustomize lays changes over a base, without templates.
?+ What is an immutable ConfigMap?
`immutable: true`: it can't be changed any more, only created again under another name. It protects from mistakes and takes load off the API server.
?+ How big may a ConfigMap be?
1 MB. For bigger things use a volume or object storage.
