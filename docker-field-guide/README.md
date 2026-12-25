# Docker and Kubernetes Field Guide

Docker and Kubernetes in plain words: 20 chapters, visual demos, a small Docker and a small Kubernetes inside the page to type into, and interview questions. Nothing to install.

**Use it here: https://yashgandhi.app/docker-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. It runs every example and every solution, and stops if a solution is wrong. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `run label`: commands that run in the page, with the same output as the real tools. `=== name` starts a file, `=== run` goes back to commands.
- `page label`: the same, but not compared with the real tools, because it waits for minutes or asks from outside of the cluster.
- `show label`: only shown.
- `task id | question`: `given:` (commands separated by ` ;; `), `start:` (what is in the box at the beginning), `then:` (commands run afterwards, whose output must be the same), `state: then` (only those outputs count, otherwise the containers and objects are compared too), `hint:`, `sol:`.

## How the practice works

Everything is our own code and runs in the browser:

- `box.js`: files with layers, a small shell, programs, and a clock. Waiting takes no real time.
- `docker.js`: images, builds with a cache, containers, volumes, networks and Compose.
- `kube.js`: a cluster with three nodes, the controllers, scheduler and kubelet, and `kubectl`.
- `yaml.js` reads YAML. `lab.js` puts it together and grades the tasks.
- `shop.js` is made by `build.mjs` from `content/files`: the small app that the examples run.

Sizes and build times are estimates.

## Tests

- `node test/run.mjs`: runs every example and solution in the page's own Docker and Kubernetes, and checks the links.
- `REAL=/folder KUBECONFIG=/folder/kc.yaml node test/run.mjs`: also runs them with a real Docker 29 and a real Kubernetes 1.37, and compares the output. It needs a Docker daemon **used for nothing else**, because it deletes containers, volumes and images between the examples. It also needs a cluster with the nodes `control` (with the usual taint), `node-1` and `node-2` (2 free CPUs each), the images `shop:1` and `shop:2` in both, and folders `shop1` and `shop2` with a Dockerfile for them. `node:26-alpine` was replaced by one with a stand-in for `npm` that needs no network. `PART=kube` or `PART=docker` runs one half, `ONLY="a|b"` only some examples.
- `node guide-kit/test/browser.cjs docker-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.
