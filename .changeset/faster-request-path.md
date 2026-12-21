---
'@asenajs/ergenecore': patch
---

Requests are handled with less work per request. Unmatched routes without a global middleware or `onNotFound`, routes with one middleware and routes with one validation step take a shorter path, and response headers staged by a middleware are written once. Responses are unchanged.
