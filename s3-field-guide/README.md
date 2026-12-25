# AWS S3 Field Guide

AWS S3 in plain words: 15 chapters, visual demos, a small S3 inside the page to type into, policies and lifecycle rules to test, and interview questions. No AWS account needed.

**Use it here: https://yashgandhi.app/s3-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. It runs every example and every solution, and stops if a solution is wrong. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `s3 label`: shell commands that run in the page, with the same output as the real AWS CLI.
- `page label`: the same, but not compared with the real CLI, because it waits (`sleep 12h` moves the clock), asks as a stranger (`curl`), or needs AWS itself.
- `policy label`: a bucket policy, or an IAM policy if it has no `Principal`. Lines with `? ` are requests: `? asha GetObject bucket/key http ip=1.2.3.4`. The people are in `PEOPLE` in `s3.js`.
- `life label`: lifecycle rules. Lines with `? ` are objects: `? logs/a.txt 5M old=10 newer=2`, also `versioned`, `upload`, or a tag such as `kind=invoice`.
- `show label`: only shown.
- `task id | question`: `given:` (commands separated by ` ;; `), `then:` (commands run afterwards, whose output must be the same), `hint:`, `sol:`.
- `policytask` and `lifetask`: one `test:` line per request (`… → yes` or `no`) or object, `start:` and `sol:`. In a `policytask`, `state: identity` means an IAM policy, and `given:` is the policy on the bucket.

## How the practice works

`s3.js` is our own small S3 with a small shell and the parts of the AWS CLI that the guide uses. It also decides about policies and plays lifecycle rules. Signatures of links are really calculated. Nothing leaves the browser. `jmespath.js` (for `--query`) is loaded only when it is needed. Prices come from the public AWS price list, and stand in `content/` and `demos.js`.

## Tests

- `PORTS=5055,5056 node test/run.mjs`: runs every example and solution in the page and with the real AWS CLI against [Moto](https://docs.getmoto.org) test servers, and compares the output. The servers get emptied. `aws` must be on the PATH (`pip install awscli "moto[server,s3]"`, then `moto_server -p 5055`). Without `PORTS`, only the page's own S3 is checked.
- `node guide-kit/test/browser.cjs s3-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.
