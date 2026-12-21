# @asenajs/ergenecore

## 5.2.2

### Patch Changes

- ee0eb4e: Requests are handled with less work per request. Unmatched routes without a global middleware or `onNotFound`, routes with one middleware and routes with one validation step take a shorter path, and response headers staged by a middleware are written once. Responses are unchanged.

## 5.2.1

### Patch Changes

- d42c9e5: A static route registered without a `root` fails with `Static route '<path>' needs a root directory` instead of Node's `The "paths[0]" property must be of type string`. It was and remains a startup error.

## 5.2.0

### Minor Changes

- 0009b7d: The package compiles under `strict: true`. What changes for an application:
  
  - The parameter type of `registerRoute()` is exported as `ErgenecoreRouteParams`. It accepts a route without `staticServe` and `validator`, and validator schemas of type `ValidationSchema` as well as `ValidationSchemaWithHook`.
  - The `hostname` accessor is typed `string | undefined` (was `any`). Code that uses the value as a `string` without a check, or assigns anything else to it, gets a compile error.
  - `start()` rejects with `Validator target "<key>" is declared by @asenajs/asena but not handled by this adapter` when a route has a validator and the installed `@asenajs/asena` declares a validator target this adapter does not implement. No `@asenajs/asena` version in the peer range declares one.

### Patch Changes

- ef66062: The `typescript` peer range now also accepts 6.x and 7.x (`^5.9.3 || ^6.0.0 || ^7.0.0`). The lower bound is unchanged.

## 5.1.0

### Minor Changes

- 4b570f7: Report requests to the asena console when it is attached.

### Patch Changes

- f22db64: Accept @asenajs/asena 0.13 as a peer.
- 3dbd5a5: A thrown value the error log cannot serialise as JSON - a `bigint`, an object with a cycle - is answered with the 500 envelope and logged like any other failure. `throw undefined` is logged with the message `undefined`.

## 5.0.3

### Patch Changes

- 1775a9a: Code a middleware runs after `await next()` now runs. `next()` resolves once the rest of the chain has answered instead of
  throwing the downstream `Response` past the caller, so a header set on `context.res` after `next()` reaches the response, an
  error thrown after `next()` goes to `onError`, and `context.res.status` read after `next()` is the status that was produced,
  on matched and unmatched routes alike.

  Behaviour that changes with it: when a route has middlewares, an error thrown by the handler or by request validation is
  answered through `onError` before `next()` resolves, so a middleware's `try/catch` around `next()` no longer sees it and reads
  the error response's status instead. A middleware that returns a `Response` or `false` without calling `next()` still ends the
  chain as before.

- bbbd491: A route registered with a `contextContract` that has no `contextClass`, or that does not match its `contextClass`, is now
  rejected by core's shared route-contract check, so the error reads `<METHOD> <path>: contextContract must match contextClass`,
  the same message the Hono adapter gives. Registration is still rejected in both cases; only the message text changed.
- 4ef04f0: A static request whose path decodes to a NUL byte (for example `/static/a%00.txt`) now ends as a static miss - the route's
  `onNotFound` hook, then the application's `onNotFound` or the default 404 - instead of a 500 from `onError`.
- a3d22cc: A route registered at top-level `/*` (for example `@Controller('/')` with `@Get('/*')`, or the single-page-app static route
  from the static files guide) now answers its requests. Previously the adapter's own unmatched handler replaced it and every
  such request ended in a 404. Methods the `/*` route does not register still go through the usual not-found handling - global
  middlewares, CORS preflight and `onNotFound` - and a `HEAD` request is answered by the route's `GET`. Global middlewares
  scoped with `include` / `exclude` are matched against the request path on a top-level `/*` route, so a middleware included
  for `/api/*` runs for `GET /api/private` served by that route.

## 5.0.2

### Patch Changes

- 361022f: `deleteCookie` now sends the cookie's attributes (`secure`, `httpOnly`, `sameSite`, `partitioned`, `path`, `domain`) with `Max-Age=0`, so browsers remove `__Host-`/`__Secure-` cookies. Calling it without options no longer throws.

## 5.0.1

### Patch Changes

- 41ef48b: `setValue` now rejects a wrong value for a key declared on `AsenaVariables` (including the built-in `authSession`). The untyped fallback overload no longer matches known keys, matching the core `AsenaContext` contract.

## 5.0.0

### Major Changes

- 88c329d: **Breaking:** `RateLimiterMiddleware` identifies the client by the connecting peer address (`context.getRequestIp()`) instead of `X-Forwarded-For` / `CF-Connecting-IP`, which any client could set to get a fresh bucket per request. Behind a reverse proxy set the new `trustProxy` option (`true` for one proxy layer or a unix-socket listener, `string[]` of proxy addresses, or a predicate); the client is the rightmost `X-Forwarded-For` entry not written by a trusted proxy, so a forged left entry is never used. `CF-Connecting-IP` is no longer consulted (Cloudflare also appends to `X-Forwarded-For`; use a `keyGenerator` if you need it). Headers over 1024 characters are ignored. New `maxBuckets` (default 10000) bounds memory: the least recently seen client is evicted and starts with a full bucket.

  Two `trustProxy` misconfigurations put every client in one bucket: `true` behind two or more proxy layers (the outer proxy becomes the key; list every proxy instead), and a trusted peer that sends no usable `X-Forwarded-For` (the peer becomes the key; a warning is logged once).

- 5508080: Add Standard Schema route context subclasses with validated, typed request input. The adapter validates body, form, query, params, and headers after middleware and preserves transformed outputs in each request's context. Legacy validator schemas are prepared once per route by default; set `validatorCache: false` on a route that needs its schema factory to run for every request. Require `@asenajs/asena` ^0.12.0 for the shared route contract API.

### Minor Changes

- ae1e76f: `@asenajs/asena` 0.12.x is now an accepted peer. No behaviour change.
- c151569: Adds `WebSocketOriginMiddleware`: rejects a WebSocket handshake with 403 unless the `Origin` header is in `allowedOrigins` (list or predicate). Handshakes without an `Origin` are rejected too unless `allowMissingOrigin: true`. `CorsMiddleware` is not an origin policy — a disallowed origin still upgrades — so cookie-authenticated WebSockets need this middleware in front of their auth.

### Patch Changes

- 4c01402: Faster request handling: routes without middleware skip the middleware chain, synchronous handlers answer without an extra promise, query parsing is memoized, and static files are served through a bounded table of open file descriptors with a fresh stat on every request.

## 4.0.0

### Major Changes

- 993f4ce: Breaking: `getQuery` returns `undefined` (not `''`) for an absent parameter, aligning the adapter with the core `AsenaContext` contract; a parameter that is present but empty (`?name=`) still returns `''`. Code that relied on the old `''` fallback should use `?? default` instead of `|| default` where the empty string is meaningful. New `appendResponseHeader` appends to a response header, keeping existing values (comma-joined) - the semantics multi-valued headers such as `Vary` and `Link` need; `setResponseHeader` still replaces, and `Set-Cookie` is not supported by `appendResponseHeader` (cookies go through `setCookie`). `writeSSE` now accepts a `comment` field, emitted as `: <line>` lines before any `event:`/`data:` lines, for keep-alive pings that must not look like an event; a message with neither `data` nor `comment` throws.

  Requires `@asenajs/asena` `^0.11.0` as the peer dependency and Bun 1.4. Core 0.10.x is outside the peer range.

## 3.2.1

### Patch Changes

- a72145f: Static serve: confine paths to the root directory properly, and answer 400 for an undecodable path

  **A sibling directory whose name began with the root's was served.** The traversal guard was
  `resolvedFilePath.startsWith(resolvedRoot)`, a string-prefix test on paths — so a root of
  `/srv/assets` accepted `/srv/assets-private/credentials.txt`, and a request for
  `/assets/..%2Fassets-private%2Fcredentials.txt` returned it with a 200. The existing traversal
  tests could not see it: their fixtures were `static-secure` and `outside`, which share no prefix,
  so every `../` they tried did land outside and was refused. The guard now compares against the
  root _with its separator_, which makes it a containment test rather than a prefix one, and treats
  a request that resolves to the root itself as inside it — `GET /assets/` rewrites to `/` and joins
  back to the root, and still reaches the application's 404 rather than a 403. A file inside the
  root whose own name starts with `..` is still served.

  **A malformed percent-escape produced a 500.** `decodeURIComponent` throws a `URIError` on `%zz` or
  a lone `%`, and that travelled to `respondToError` as an unbranded error: status 500, an
  error-level log line with a stack, and the application's `onError` invoked for a request the
  client had simply written wrong. It is now an `HttpException(400)`, which `onError` still sees and
  which logs at the level 4xx uses.

  Neither fix costs the request path anything measurable: the separator-aware comparison runs in
  ~7ns against the 674ns `Bun.file().exists()` syscall next to it, and the root prefix is computed
  once at route-build time rather than per request.

## 3.2.0

### Minor Changes

- 2ebc9d9: Fix the body representations fighting over a single-shot request stream, and hand handlers the validated form data.

  The request body is now read once and replayed to every representation, so a middleware reading raw bytes, a `form` validator, and a handler asking for JSON no longer exclude each other. Previously whichever ran second failed - a middleware touching the body made a valid multipart request answer 400 "Malformed form data", and a handler calling `getBody()` after form validation got a misleading 400 "Invalid JSON". A failed form parse no longer consumes the body either, so a second read reports the same 400 instead of a stream error.

  `getParseBody()` now returns the schema's output when the route declares a `form` validator, matching what `getBody()` already does for `json`. The form validator collapses repeated keys into arrays and applies coercions, while the raw parse is last-value-wins, so the handler used to read a shape the schema had already replaced. Routes without a form validator keep the raw shape.

  Two smaller consequences of routing `getParseBody()`'s non-form branch through `getBody()`: an empty body now yields `{}` instead of throwing, and invalid JSON now throws `HttpException(400)` instead of a bare `SyntaxError`.

  Also fixes `getBlob()` and `getFormData()` losing the content-type of an in-process `Request` whose body Bun derived it from - the header is now read before the body is consumed.

### Patch Changes

- 2ebc9d9: Fix form() validators validating an empty object: extractValidationData now parses multipart/urlencoded bodies with hono-parity semantics (content-type gate, repeated keys collapse to arrays), and FormData is cached so handlers can re-read it after validation.

## 3.1.0

### Minor Changes

- 974efef: `getBody()` returns validated data; CORS sets `Vary: Origin` and stops answering 403

  Three independent fixes, mirroring the Hono adapter — the CORS middleware was the same code in both
  packages, and the body problem was worse here.

  **`getBody()` now returns the validator's output.** `validateRequest()` ran `schema.safeParse()`,
  threw on failure, and discarded `result.data` on success, so `getBody()` kept returning the raw
  `JSON.parse` output from its body cache. Since `z.object()` strips unknown keys rather than
  rejecting them, a route could declare a strict schema, pass validation, and still hand the handler
  every extra key the client attached — making

  ```ts
  await this.repository.updateById(id, await context.getBody());
  ```

  a mass-assignment sink on every validated route. Unlike the Hono adapter there was not even a raw
  accessor to reach the parsed value; it was computed and thrown away.

  The validator now writes its output back through `setValidatedBody()`, which swaps the already-warm
  body cache — no second read of the request stream. Routes without a validator are unaffected. Only
  the body is swapped; `query`, `param` and `header` schemas still validate but their coerced output
  is not written back, since those accessors read the request directly and have no cache to swap.

  **`CorsMiddleware` sets `Vary: Origin`.** For any `origin` config other than the literal `'*'` the
  allowed-origin header is computed from the request's own `Origin`, and nothing said so. A CDN or
  shared proxy in front of the API could hand one origin's `Access-Control-Allow-Origin` to a request
  from a different origin. Because `setResponseHeader` writes into a Map here, an existing `Vary` is
  merged rather than overwritten — a plain set would have dropped an upstream `Vary: Accept-Encoding`.

  **A disallowed origin is served without CORS headers instead of `403`.** CORS is a policy the
  browser enforces on the user's behalf; the denial the spec describes is a response the browser
  refuses to expose, not a server-side rejection. The 403 additionally turned away non-browser callers
  that merely send an `Origin` header. If you relied on it as access control, it was never one.

  **Preflight responses keep headers set upstream.** The 204 was built from a fresh headers object, so
  anything an earlier middleware wrote through `setResponseHeader` was dropped from preflights alone.

  **Middleware headers now reach every response, not just the ones `ctx.send()` built.** Headers staged
  with `setResponseHeader` were merged inside `send()`/`html()`/`stream()`. A handler that returned a
  plain object, returned a raw `Response`, or threw produced a response that never passed through the
  wrapper, so it carried no `Access-Control-Allow-Origin` and no `Vary` at all — CORS was not merely
  uncached on those routes, it was absent, and a browser could not read the error response either. The
  Hono adapter never had this gap because Hono merges headers itself, so the same application code
  behaved differently on the two adapters. The route handler now applies staged headers at its single
  exit; headers the response already carries win, matching how `send()` lets its own arguments override.

  **The default `BunLocalTransport` is written back to the adapter's field.** It was assigned to a
  local variable, so sockets — which are built from the field — got `undefined` while
  `AsenaWebSocketServer` got the default, and the framework's two broadcast paths disagreed about the
  sender in the default configuration. The shutdown path reads the same field, so the default was also
  never torn down.

  This half pairs with `@asenajs/asena` 0.10.1, which adds `publishRemote()` and makes
  `socket.publish()` exclude the sender whatever transport is configured. **The peer range moves to
  `^0.10.1`.** Writing the default transport back to the field is what makes the older core reachable:
  on 0.10.0 `AsenaSocket.publish()` has no `publishRemote` branch, so a set transport sends it down
  `transport.publish()` → `server.publish()` and the sender receives its own message — in the default
  configuration, not just for applications that configured a transport. The range is the only thing
  that can rule that combination out, so the adapter no longer claims to support it. The startup
  warning naming `publishRemote` stays for transports that are simply older than the contract.

## 3.0.0

### Major Changes

- `zod` is now a peer dependency - this package has no runtime dependencies at all

  `ValidationSchema` is `z.ZodType`, exported from this package's public types, and the schema you
  return from `json()` is constructed with _your_ `z`. That makes zod part of the contract rather than
  an implementation detail, and a contract type must not come from a copy the caller cannot see. The
  adapter defines how validation is wired; it does not get to pick which zod your application runs.

  It also removes the last entry from `dependencies`. Ergenecore is now genuinely zero-dependency,
  which is what its documentation has claimed all along.

  ## Migration

  ```bash
  bun add zod
  ```

  | Package manager      | What you need to do                                                                                 |
  | :------------------- | :-------------------------------------------------------------------------------------------------- |
  | bun, npm 7+, pnpm 8+ | Peers auto-install, but declare it anyway - an undeclared peer disappears on the next clean install |
  | yarn 1               | **Required.** yarn 1 does not install peers                                                         |

  Requires **zod ^4.3.6**. `flattenError`, used to build the validation-failure envelope, is a
  zod-v4 top-level export and is called at runtime, so zod 3 will not work.

  Also hardened in this release: `respondToError` called `getResponse()` on anything carrying the
  `HTTP_EXCEPTION` brand, but the brand only guarantees `status`. A foreign exception implementing the
  contract without that method threw a `TypeError` from inside the error path, where nothing can catch
  it - `Bun.serve` is configured with no `error` hook, so the request fell through to Bun's own 500
  page and the original failure was never logged.

- `stop()` now releases the WebSocket layer, and the core peer moves to `^0.10.0`

  `Ergenecore.stop()` stopped the Bun server and nothing else. It never called
  `websocketAdapter.shutdown()`, so the heartbeat `setInterval` behind every open socket survived
  the shutdown — and `shutdown()` itself never called `transport.destroy?.()`, which the core
  documents as "called during server shutdown" and which had **zero call sites anywhere in the
  framework**. In a multi-pod setup that meant `RedisTransport` leaked a subscriber connection with
  a live channel subscription, plus a publisher, on every stop.

  The socket closes first and the WebSocket teardown runs in a `finally` with its own guard, so a
  failure on either side cannot strand the other — and `AsenaServer` awaits `adapter.stop()`
  without a guard of its own, so an error escaping here would take the component stop hooks and the
  microservice transports down with it.

  `RateLimiterMiddleware.destroy()` now carries `@OnStop`, so `server.stop()` clears its cleanup
  interval and bucket map. The interval was `unref()`'d and never held the process open, but it
  survived a stop/start cycle _inside_ one process — twenty of them is an ordinary test suite.

  Requires `@asenajs/asena@^0.10.0`, which is where `@OnStop` comes from.

### Minor Changes

- `HttpException` moves to core; this package re-exports it

  `HttpException` and `HttpExceptionInit` are now declared in `@asenajs/asena/adapter` so the hono
  adapter can offer the _same class_ rather than a look-alike with a different constructor. Requires
  `@asenajs/asena` `>=0.9.2`; the peer range moves to `^0.10.0` with the entry above.

  `import { HttpException } from '@asenajs/ergenecore'` keeps working and is a re-export, not a
  subclass or a copy - the class object is the one core exports, so `instanceof` holds across both
  import paths and `ValidationError extends HttpException` is unchanged. Nothing an application
  wrote needs to change. Prefer `@asenajs/asena/adapter` in new code, since that is the import that
  is identical on both adapters.

  Also hardened: `respondToError` called `getResponse()` on anything carrying the brand. The brand
  only ever guaranteed `status` - `getResponse` is optional on `HttpExceptionLike` - so a foreign
  exception implementing the contract threw a `TypeError` from inside the error path. There is no
  handler above that point and `Bun.serve` is configured without an `error` hook, so the request
  fell through to Bun's own 500 page and the original failure was never logged. It now checks for
  the method and otherwise answers from `status` alone, withholding the body.

## 2.0.0

### Major Changes

- A dedicated `onNotFound` hook, and every thrown error now reaches `onError` first

  **Breaking: `onError` no longer sees unmatched routes.** They used to arrive as a synthetic
  error, so an application handler had to ask "was this actually an error?" on every call. Routing
  has its own hook now:

  ```typescript
  @Config()
  export class AppConfig extends ConfigService {
    public onNotFound(context: Context, request: NotFoundRequest) {
      return context.send({ title: 'Not Found', status: 404, instance: request.path }, 404);
    }
  }
  ```

  `request.path` is the path only — no origin, no query string — and matches what the hono adapter
  reports for the same request, so the same handler body works on either adapter. With no hook
  declared the adapter answers `{"error":"Not Found"}` with a 404, unchanged. `NotFoundError` is
  removed.

  **Breaking: `HttpException` is now offered to `onError` before it answers itself.** Five catch
  sites answered an `HttpException` straight from `getResponse()` and only consulted the
  application handler for everything else, so an app could reshape its own 4xx envelopes on the
  hono adapter but not here. All five now go through the handler first, falling back to
  `getResponse()` (or a 500) when there is no handler, when it returns nothing, or when it throws.

  Only one of those five carried the `!isValidationError` exemption, so a `ValidationError` thrown
  on the fast path never reached `onError` at all — the exact opposite of why `ValidationError`
  exists. The same change fixes that.

  **Breaking: a validation failure now travels one path, whoever answers it.** The validator used to
  answer its own `{"error":"Validation failed","details":…}` when the application had no `onError`,
  and throw a `ValidationError` otherwise. So the same failing request was a logged 400 or an
  invisible one depending on an unrelated hook, and the body differed too — an `onError` that
  declined got `HttpException`'s bare `Validation failed` text instead of the envelope. The branch is
  gone: the error is always thrown, and the envelope moved onto `ValidationError.getResponse()`, so
  every route that does not answer it itself gets the same body. That body now also carries `target`
  (`json`, `query`, `param`, `header`), which the hono adapter has always reported.

  **A global middleware that throws on an unmatched path no longer escapes.** The catch-all was the
  one request path with no `try`/`catch` around it, so an auth middleware raising `HttpException(401)`
  on `/missing` — or `getBody()` rejecting a malformed payload — bypassed `onError`, wrote nothing,
  and let Bun answer its own 500 page.

  **A failed static file read no longer leaks its message.** `serveStaticFile` answered its own catch
  with `{"error": error.message}`, and a message thrown out of `path.resolve` or `Bun.file` is
  specifically a deployment path. It also never reached `onError`. It now goes through the same
  handler as everything else.

  **Breaking: the framework's default log now fires exactly when its default response fires.**

  One rule, both adapters:

  |          | the hook answered | no hook, or it declined or threw                         |
  | -------- | ----------------- | -------------------------------------------------------- |
  | response | yours             | the framework's                                          |
  | log      | none              | 5xx `error` + stack · 4xx `debug` (→`info`) · 404 `info` |

  Three things change. An application with **no** `onError` used to get a 500 that answered the
  client and wrote nothing to stdout, stack included — it is logged now. An `onError` that returns
  nothing, or throws, used to lose the original error entirely while the framework answered its
  default — it is logged now. And an `onError` that **does** answer no longer produces a framework
  line: your handler owns the response, so it owns the record, with whatever correlation id you
  attach. There is no switch to force that line back on; `createErgenecoreAdapter({ logErrors: false })`
  only silences further.

  **An unmatched route is logged too**, at `info` — `Route not found:` with `{ path, method, status }`.
  It produced no output at any level before, which is the one class of traffic (bots, probes, a typo
  in a deployed client) an operator most needs to count. `info` rather than `warn` so a scanner
  walking `/wp-admin`, `/.env` and `/phpmyadmin` cannot fill the warning stream, and rather than
  `debug` because a 404 nobody can see is how a mistyped route survives to production. An
  application that declared `onNotFound` and answered from it gets no line, same rule. `logErrors:
false` silences this as well.

  **A missing static file now reaches `onNotFound` too.** `@StaticServe` answered a hard-coded
  `text/plain` 404 and never consulted the config hook, while the hono adapter's `serveStatic`
  falls through to it — so the same application produced a different 404 body per adapter. Both
  now answer the same envelope. The per-route `StaticServeService.onNotFound` still runs first.

  **Breaking: the default 500 no longer echoes the thrown message.** With no `onError` registered
  the body was `{"error": "<error.message>"}`, so an unhandled exception returned its internal text
  to the caller — routinely a connection string, a file path or a driver's raw complaint — while the
  hono adapter answered a generic body for the same application. It is now
  `{"error": "Internal Server Error"}`. Nothing is lost: the message and stack are written to the log
  by the change above, and an application that wants to say more declares `onError`.

  **An unmatched route now records its status on the context.** `respondToUnmatched` returned a
  `Response` without writing the status back, and an unmatched request never reaches a route handler,
  so nothing else wrote it either. `@asenajs/asena-otel` reads `context.res.status` to attribute both
  the span and the request metrics, so **every 404 was recorded with no `http.response.status_code`** —
  precisely the traffic (bots, probes, mistyped paths) an operator most wants to count. The hono
  adapter was already correct here.

  **`HttpException` carries the `HTTP_EXCEPTION` brand** and is detectable with
  `isHttpException()` from `@asenajs/asena/adapter`. `instanceof` answers false across two resolved
  copies of a package, which turns every deliberate 401/403/404 into a generic 500 without a trace.
  The brand is an instance field under a registered symbol, so unlike the hono adapter's
  prototype-level brand it does survive across two copies of this package. Error _logging_ now uses
  the same check: `logHandledError` still used `instanceof` while `respondToError` used the brand, so
  a cross-copy 401 answered the client correctly while being logged at `error` level with a full
  stack — the exact log flooding the 5xx/4xx split exists to prevent.

  **Removed dead route-grouping code.** `extractCommonMiddlewares`, `groupRoutesByBasePath` and
  `extractBasePath` computed a "common middleware" set that `createRouteHandler` discarded. The
  comparison behind it was broken in the same way as the hono adapter's live copy — it compared
  `mw.constructor.name`, and by the time a middleware reaches an adapter it is a plain object
  literal, so every name was `"Object"`. Removed rather than repaired.

  `MiddlewareService.handle` was typed to return `Promise<any>`. The adapter awaits the result and
  stops the chain on a literal `false`, so a synchronous guard (`if (!token) return false;`) is a
  supported shape that did not type-check. The return type now mirrors Asena's
  `AsenaMiddlewareService`.

  `ConfigService` declares its hooks (`onError`, `onNotFound`, `serveOptions`, `globalMiddlewares`,
  `transport`) through declaration merging. They stay optional, but an override with the wrong
  signature is now a compile error instead of a hook the framework silently never calls.

  Requires `@asenajs/asena` 0.9.0 or later.

## 1.5.0

### Minor Changes

- 8641bea: Validation failures now reach `ConfigService.onError`

  `validateRequest` answered a failed validation by returning a 400 `Response` directly, so
  the surrounding `catch` that dispatches to the configured error handler was never entered.
  An application could not give validation errors the same response envelope as the rest of
  its API - the same defect the Hono adapter had.

  The adapter now throws `ValidationError` (exported from `@asenajs/ergenecore`), which
  extends `HttpException` with status **400** and carries `issues`, `target` and the original
  `ZodError` as `cause`. Match it with `isValidationError()` from `@asenajs/asena/adapter`.

  Because it extends `HttpException`, an existing handler that branches on
  `instanceof HttpException` and replies with `error.status` keeps answering 400 - adopting
  this does not turn validation failures into 500s. Note that validation errors are
  deliberately routed to the error handler rather than answered from `getResponse()`, which
  is what the generic `HttpException` branch does.

  Applications that define no error handler are unaffected: the previous
  `{ error, details }` envelope remains as the fallback.

  Deprecated `ZodError.flatten()` replaced with `z.flattenError()`.

## 1.4.0

### Minor Changes

- eba8d40: Support `AsenaStartOptions` in `Ergenecore.start()`.

  `start()` now accepts `number | AsenaStartOptions`. A bare port keeps the original signature working exactly as before; when Asena 0.8 passes start options with `unix` set, the server binds to a **unix domain socket** instead of a TCP port. Bun rejects `hostname` and `unix` together, so both `hostname` and `port` are dropped from the serve config in that mode, and the startup log reports `unix:<path>` rather than an unreachable `http://host:port` URL.

  This is what makes `createTestApp({ dispatch: 'socket' })` from `@asenajs/asena/test` work: parallel test suites each get their own socket and can no longer collide on a random port.

  Requires `@asenajs/asena` ≥ 0.8.0 (the `AsenaStartOptions` type).

## 1.3.1

### Patch Changes

- ### Features
  - **FrontendController Logging**: FrontendController routes are now logged in the controller summary with route counts, grouped by controller name and base path.
  - **Route Pattern**: `routePattern` is now set on the context object for all route types (GET, POST, PUT, DELETE, WebSocket), providing matched route patterns for OpenTelemetry and middleware.
  - **Status Code Tracking**: Response methods (send, redirect, html, stream, sse, file) now track the HTTP status code on the response object.

  ### Tests
  - Added HTML route registration tests (duplicate detection, trailing slash variant).
  - Added FrontendController summary logging tests.

## 1.3.0

### Minor Changes

- ### Streaming Support
  - Add `StreamWriter` and `SSEStreamWriter` for generic binary/text and Server-Sent Events streaming
  - Add `stream()`, `streamSSE()`, and `streamText()` methods to `ErgenecoreContextWrapper`
  - Automatic abort handling when client disconnects

  ### FrontendController & HTML Routes
  - Add `registerHTMLRoute()` for serving Bun HTML imports directly via `Bun.serve()` routes
  - HTML routes bypass middleware chain for maximum performance
  - Trailing slash normalization for consistent routing

  ### Middleware Chain Improvements
  - Unify global + route middlewares into a single execution chain with `onComplete` callback
  - Auto-continue middleware chain when `next()` is not explicitly called
  - Catch-all `/*` handler now runs global middlewares (CORS, rate limiting work on unmatched routes)

  ### Context Enhancements
  - Add `getRequestIp()` using Bun's native `server.requestIP()` (lazy evaluated, cached)
  - Add `getAllQueries()` for retrieving all query parameters as key-value object
  - Type-safe `getValue()`/`setValue()` with `AsenaVariables` augmentation support

  ### WebSocket Transport Layer
  - Integrate `BunLocalTransport` for WebSocket server communication
  - Add `SendPingStrategy` support (`'adapter'` vs `'native'`) for heartbeat control
  - Remove local heartbeat management in favor of base class implementation

  ### Trailing Slash Normalization
  - Both `/path` and `/path/` now resolve to the same handler
  - Applied to HTTP routes, HTML routes, and catch-all handler

  ### Error Handling
  - `HttpException` now accepts `HttpStatusCode` enum values
  - Add `HttpExceptionInit` with `cause` support for error chaining
  - Export `HttpExceptionInit` type

  ### Validation
  - `ValidationSchemaWithHook` is now generic with proper Zod type inference
  - Hook callback receives typed `ZodSafeParseResult`

  ### Exports & API Surface
  - Export `CorsMiddleware`, `RateLimiterMiddleware` and their option types from main index
  - Export `StreamWriter`, `SSEStreamWriter` from main index
  - Add `globalMiddlewares()` and `serveOptions()` abstract methods to `ConfigService`

  ### Miscellaneous
  - Fix import path: `@asenajs/asena/utlis` -> `@asenajs/asena/utils`
  - Update decorator import paths in JSDoc examples (`/server` -> `/decorators`)
  - Update `@asenajs/asena` peer dependency to `^0.7.0`
  - Update `zod` to `^4.3.6`
  - RateLimiterMiddleware now uses `context.getRequestIp()` as fallback key

## 1.2.0

### Minor Changes

- Refactored WebSocket adapter to use a single shared AsenaWebSocketServer instance instead of creating separate instances per namespace. Removed namespace parameter from AsenaWebSocketServer constructor for improved efficiency and alignment with @asenajs/asena v0.6.0 architecture.

## 1.1.0

### Minor Changes

- fix(lib): New AsenaWebSocketServer implemented
