---
'@asenajs/ergenecore': patch
---

A static route registered without a `root` fails with `Static route '<path>' needs a root directory` instead of Node's `The "paths[0]" property must be of type string`. It was and remains a startup error.
