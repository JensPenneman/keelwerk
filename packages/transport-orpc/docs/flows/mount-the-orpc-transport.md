# Mount the oRPC transport

<!-- page: template=flow-page/1 head=a1eff492 -->

At start the host mounts the oRPC transport: it checks and builds the router of every API version, then registers its routes, or the start fails.

<!-- src: packages/transport-orpc/src/mount/mount-orpc.ts:19-33, packages/transport-orpc/src/mount/orpc-version-mounts.ts:19-25, packages/transport-orpc/src/mount/orpc-version-mounts.ts:54-68 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The host mounts the oRPC transport"])
  S1["Take the next API version"]
  S2{"Surface has a problem?"}
  S3{"Which problem comes first?"}
  S4["Build the router and handlers"]
  S5{"Another API version left?"}
  S6["Register the routes on the host"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: done"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S4
  S2 -->|"yes"| S3
  S3 -->|"unsupportedShape"| E1
  S3 -->|"unknownError"| E2
  S3 -->|"cookieName"| E3
  S3 -->|"nameCollision"| E4
  S4 --> S5
  S5 -->|"yes"| S1
  S5 -->|"no"| S6
  S6 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 err
  class E5 neutral
```

## Endings

| End | Result              | When                                                                                        | The caller receives                                                                                                  | Proved by                                                                                                                                                                                   |
| --- | ------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The first problem is `unsupportedShape`: a non-shape input, or an entity the surface lacks. | No HTTP answer; the start fails with a `TypeError`: "unsupportedShape: <action>: <message> (API version <version>)". | [check.test.ts](../../test/check.test.ts): "a non-shape custom input is unsupportedShape at check and fails the mount"                                                                      |
| E2  | `refused at set-up` | The first problem is `unknownError`: an action's error code the surface does not list.      | No HTTP answer; the start fails with a `TypeError` that begins "unknownError: <action>: ".                           | [check.test.ts](../../test/check.test.ts): "an entity action of an entity the surface lacks and an unlisted error are named"                                                                |
| E3  | `refused at set-up` | The first problem is `cookieName`: a cookie hint whose name lacks the `__Host-` prefix.     | No HTTP answer; the start fails with a `TypeError` that begins "cookieName: <action>: ".                             | [check.test.ts](../../test/check.test.ts): "a cookie hint without the __Host- prefix is cookieName, as in REST"                                                                             |
| E4  | `refused at set-up` | `nameCollision`: two module ids share a key, or an action has an entity's name.             | No HTTP answer; the start fails with a `TypeError` that begins "nameCollision: <subject>: ".                         | [check.test.ts](../../test/check.test.ts): "two module ids with one camel form collide"; [check.test.ts](../../test/check.test.ts): "an action named like an entity of its module collides" |
| E5  | `done`              | Every declared API version passes the check and is built.                                   | No HTTP answer; the routes are registered and the transport serves requests.                                         | [router.test.ts](../../test/router.test.ts): "an older API version is served with its own surface"                                                                                          |

<!-- src: packages/transport-orpc/src/mount/orpc-version-mounts.ts:19-25, packages/transport-orpc/src/check/check-orpc-surface.ts:22-31, packages/transport-orpc/src/check/check-orpc-surface.ts:32-40, packages/transport-orpc/src/check/check-orpc-surface.ts:41-52, packages/transport-orpc/src/check/check-orpc-surface.ts:53-63, packages/transport-orpc/src/check/check-orpc-surface.ts:78-99, packages/transport-orpc/src/mount/mount-orpc.ts:60-70, packages/transport-orpc/test/check.test.ts:33, packages/transport-orpc/test/check.test.ts:54, packages/transport-orpc/test/check.test.ts:101, packages/transport-orpc/test/check.test.ts:74, packages/transport-orpc/test/check.test.ts:134, packages/transport-orpc/test/router.test.ts:78 -->

## Steps

- **S1** The mount takes each declared API version in turn. A hand-built context without versions serves its one surface at every version.
- **S2** The check reads every action of the surface. Only the first problem it finds is refused; the others are not reported.
- **S3** The thrown message is `<code>: <subject>: <message> (API version <version>)`, so it names the version that failed.
- **S4** The router has one procedure per action. The RPC handler is built for every version, the OpenAPI handler only with the `openapi` option.
- **S5** Every version is built at start, so a later request never meets a surface the check refuses.
- **S6** The RPC route is registered under the path, default `/orpc`; with `openapi`, a second route under its own prefix. Both declare the subscription paths as streams. A `HEAD` to a subscription path under either prefix is answered 405 by the host, and the handler does not run.

<!-- src: packages/transport-orpc/src/mount/orpc-version-mounts.ts:58-68, packages/transport-orpc/src/check/check-orpc-surface.ts:14-100, packages/transport-orpc/src/mount/orpc-version-mounts.ts:19-25, packages/transport-orpc/src/mount/orpc-version-mounts.ts:26-45, packages/transport-orpc/src/mount/mount-orpc.ts:60-70, packages/transport-orpc/src/mount/orpc-streams.ts:21-22, packages/transport-http/src/serve-request.ts:130-132, packages/transport-orpc/test/subscriptions.test.ts:268 -->

## Settings and limits

- `path`: static option, text, default `/orpc`; where the RPC route is mounted.
- `openapi`: static option, text, absent by default; the prefix of the OpenAPI route, mounted only when set.
- `serializer`: static option, `orpc` or `json`, default `orpc`; `json` leaves out the custom serialisers of the RPC handler.

<!-- src: packages/transport-orpc/src/mount/mount-orpc.ts:31, packages/transport-orpc/src/mount/mount-orpc.ts:62-65, packages/transport-orpc/src/mount/orpc-version-mounts.ts:30-32 -->

## Where to go next

- [Answer an oRPC request](answer-an-orpc-request.md): a request reaches the mounted routes.
- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
