# Add a mount

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport registers a route prefix for an app on the host; the host refuses a prefix that clashes and keeps the others.

<!-- src: packages/transport-http/src/create-http-host.ts:178-185, packages/transport-http/src/create-mount-table.ts:29-66 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A transport calls host.route"])
  S1{"Prefix starts with a slash?"}
  S2{"Prefix is under /_keelwerk?"}
  S3{"Prefix equals or nests with another?"}
  S4["Store the mount"]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: core.internal"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result          | When                                                                    | The caller receives                                                                                                          | Proved by                                                                                                                         |
| --- | --------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The prefix does not start with `/`.                                     | No HTTP answer; `route()` throws an error with the detail code `routeConflict`: "the prefix '<prefix>' must start with '/'." | [mounts.test.ts](../../test/mounts.test.ts): "refuses overlapping prefixes of one app and the reserved prefix as a routeConflict" |
| E2  | `core.internal` | The prefix is `/_keelwerk` or lies under it.                            | No HTTP answer; `route()` throws `routeConflict`: the prefix "is under the reserved prefix '/_keelwerk'".                    | [mounts.test.ts](../../test/mounts.test.ts): "refuses overlapping prefixes of one app and the reserved prefix as a routeConflict" |
| E3  | `core.internal` | The prefix equals, or nests with, a prefix the app has, other than `/`. | No HTTP answer; `route()` throws `routeConflict`: the prefix "overlaps" the other one.                                       | [mounts.test.ts](../../test/mounts.test.ts): "refuses overlapping prefixes of one app and the reserved prefix as a routeConflict" |
| E4  | `ok`            | No check refuses the prefix.                                            | No HTTP answer; the mount is stored and the longest matching prefix serves a path.                                           | [mounts.test.ts](../../test/mounts.test.ts): "matches the longest prefix and keeps / as the fallback"                             |

<!-- src: packages/transport-http/src/create-mount-table.ts:4-23, packages/transport-http/src/create-mount-table.ts:39-45, packages/transport-http/src/create-mount-table.ts:46-59, packages/transport-http/src/create-mount-table.ts:60-65, packages/transport-http/test/mounts.test.ts:11, packages/transport-http/test/mounts.test.ts:23 -->

## Steps

- **S1** The host keeps one mount table for each app. A prefix is stored without trailing slashes; `/` stays `/`.
- **S2** `/_keelwerk` and every path under it belong to the framework.
- **S3** The prefix `/` may serve a user interface beside every other prefix. Two prefixes of one app may not be equal or contain one another.
- **S4** A request path goes to the mount with the longest prefix that covers it; `/` covers every path. The host strips the prefix before it calls the handler.

<!-- src: packages/transport-http/src/create-http-host.ts:178-185, packages/transport-http/src/create-mount-table.ts:22, packages/transport-http/src/create-mount-table.ts:25-27, packages/transport-http/src/create-mount-table.ts:29-33, packages/transport-http/src/create-mount-table.ts:67-78, packages/transport-http/src/serve-request.ts:106-110 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/create-mount-table.ts:34-80 -->

## Where to go next

- [Route the request](../../../../docs/concepts/route-the-request.md): a request meets the mounts.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
