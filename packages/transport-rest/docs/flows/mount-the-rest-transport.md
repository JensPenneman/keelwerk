# Mount the REST transport

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime mounts the REST module: the mount checks the surface, builds the routes and registers its handlers on the host.

<!-- src: packages/transport-rest/src/mount-surface.ts:20-54, packages/transport-rest/src/per-version-mount.ts:36-57 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime mounts the REST module"])
  S1[["Check a surface for REST"]]
  S2{"The check names no problem?"}
  S3["Build the route table of the head surface"]
  S4{"Every API version passes the check?"}
  S5["Register the handler of the base path"]
  S6["Register a handler for each host-root path"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> E3
  click S1 href "check-a-surface-for-rest.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S1 link
```

Links in the diagram: [Check a surface for REST](check-a-surface-for-rest.md).

## Endings

| End | Result              | When                                                   | The caller receives                                                                             | Proved by                                                                                                                                                                                                                                           |
| --- | ------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The check names a problem for the head surface.        | `TypeError`: The mount fails at start with "<code>: <subject>: <message>" of the first problem. | [check.test.ts](../../test/check.test.ts): "mount refuses exactly what check reports, with the problem code and subject"; [extras-mount.test.ts](../../test/extras-mount.test.ts): "a surface with a route conflict refuses to mount"               |
| E2  | `refused at set-up` | The surface of a declared API version fails the check. | `TypeError`: The mount fails at start with the same message and "(API version <version>)".      | [per-version-mount.test.ts](../../test/per-version-mount.test.ts): "a refused older surface fails at once, not at its first request"                                                                                                                |
| E3  | `ok`                | The checks pass and the handlers are registered.       | A handle whose `close` waits for the requests in flight until its deadline aborts.              | [extras-mount.test.ts](../../test/extras-mount.test.ts): "registers one handler under the base path and honours static options"; [extras-mount.test.ts](../../test/extras-mount.test.ts): "close waits for requests in flight and refuses new ones" |

<!-- src: packages/transport-rest/src/mount-surface.ts:25-28, packages/transport-rest/src/per-version-mount.ts:16-21, packages/transport-rest/src/mount-surface.ts:42-53, packages/transport-rest/src/in-flight-handler.ts:35-46, packages/transport-rest/test/check.test.ts:53, packages/transport-rest/test/extras-mount.test.ts:139, packages/transport-rest/test/per-version-mount.test.ts:17, packages/transport-rest/test/extras-mount.test.ts:92, packages/transport-rest/test/extras-mount.test.ts:149 -->

## Steps

- **S3** The route table of the head surface gives the host-root paths. A `rest.path` hint that starts with `/` never changes per API version.
- **S4** With the surfaces of every declared version, each version's route table, problem pages and OpenAPI documents are built and checked at mount. A context without them serves its one surface at every version, built at the first request.
- **S5** The handler serves each request from the mount of the session's API version. The host removes the prefix it routed on; the handler never removes it.
- **S6** One more handler is registered for each host-root path. The deadline of `close` aborts the wait; a request that arrives after `close` starts is refused.

<!-- src: packages/transport-rest/src/mount-surface.ts:29-53, packages/transport-rest/src/per-version-mount.ts:36-57, packages/transport-rest/test/extras-mount.test.ts:103, packages/transport-rest/test/extras-mount.test.ts:173 -->

## Settings and limits

- Static option `basePath`: default `/api`; the prefix of the base handler.
- Static option `openapi`: `3.1` or `3.2`, default `3.1`; `QUERY` operations need `3.2`.

<!-- src: packages/transport-rest/src/rest-static-options.ts:2-6, packages/transport-rest/src/create-rest-adapter.ts:16 -->

## Where to go next

- [Check a surface for REST](check-a-surface-for-rest.md): the problems that refuse a mount.
- [Serve a request](serve-a-request.md): what the registered handlers do.
- [Emit an OpenAPI document](emit-an-openapi-document.md): the document built for each version.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
