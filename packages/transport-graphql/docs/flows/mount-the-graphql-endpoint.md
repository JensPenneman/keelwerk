# Mount the GraphQL endpoint

<!-- page: template=flow-page/1 head=a1eff492 -->

The host mounts the transport at start: it builds and checks the schema of every API version, then registers the HTTP route and the WebSocket upgrade.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:18-34, packages/transport-graphql/src/mount/graphql-version-mounts.ts:54-76 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The host mounts the transport"])
  S1[["Check a surface for GraphQL"]]
  S2{"Does a version have a problem?"}
  S3{"Did the build give a schema?"}
  S4{"Is the built schema valid?"}
  S5["Register the route and the upgrade"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  click S1 href "check-a-surface-for-graphql.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S1 link
```

Links in the diagram: [Check a surface for GraphQL](check-a-surface-for-graphql.md).

## Endings

| End | Result              | When                                                                 | The caller receives                                                                             | Proved by                                                                                                                                                         |
| --- | ------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The check finds a problem in the surface of any API version.         | The start fails with the first problem: `<code>: <subject>: <message> (API version <version>)`. | [check.test.ts](../../test/check.test.ts): "an older version the check refuses fails the mount"                                                                   |
| E2  | `refused at set-up` | The check finds no problem and no schema comes out of the build.     | The start fails: "The GraphQL schema was not built (API version <version>)."                    | `packages/transport-graphql/src/mount/graphql-version-mounts.ts:32-34`                                                                                            |
| E3  | `refused at set-up` | The built schema fails the schema validation of the GraphQL library. | The start fails: "The GraphQL schema of this surface is invalid: <messages>".                   | `packages/transport-graphql/src/schema/assert-valid-schema.ts:9-14`                                                                                               |
| E4  | `ok`                | Every version passes.                                                | The route and the upgrade are registered on the path; the handle closes the endpoint.           | [graphql-ws-gate.test.ts](../../test/graphql-ws-gate.test.ts): "registers graphql-transport-ws on the path of the route, and refuses a backend without websocket" |

<!-- src: packages/transport-graphql/src/mount/graphql-version-mounts.ts:24-30, packages/transport-graphql/src/mount/graphql-version-mounts.ts:31-34, packages/transport-graphql/src/schema/assert-valid-schema.ts:8-14, packages/transport-graphql/src/mount/mount-graphql.ts:61-66, packages/transport-graphql/test/check.test.ts:176, packages/transport-graphql/test/graphql-ws-gate.test.ts:122 -->

## Steps

- **S1** Each API version has its own surface, and the transport inspects each one the way the check does. With no list of versions, the one surface serves every version.
- **S2** Every declared version is mounted at start, so a surface the check refuses fails the start, not the first request.
- **S3** The inspection returns the schema only when it finds no problem.
- **S4** A schema the library refuses is a defect of the projection and surfaces at mount.
- **S5** The route registers the handler under the mount path. The upgrade registers the `graphql-transport-ws` subprotocol on the same path. `close` makes new requests refused and waits for the requests in flight, until the deadline aborts.

<!-- src: packages/transport-graphql/src/mount/graphql-version-mounts.ts:19-30, packages/transport-graphql/src/mount/graphql-version-mounts.ts:54-76, packages/transport-graphql/src/mount/graphql-version-mounts.ts:31-34, packages/transport-graphql/src/schema/assert-valid-schema.ts:4-7, packages/transport-graphql/src/mount/mount-graphql.ts:18-25, packages/transport-graphql/src/mount/mount-graphql.ts:61-85 -->

## Settings and limits

- `path`: static option of `graphqlTransport`, default `/graphql`; where the route and the upgrade are registered.

<!-- src: packages/transport-graphql/src/graphql-static-options.ts:2-5, packages/transport-graphql/src/mount/mount-graphql.ts:61 -->

## Where to go next

- [Check a surface for GraphQL](check-a-surface-for-graphql.md): the problems the check names.
- [Answer a GraphQL request](answer-a-graphql-request.md): what the registered route does with a request.
- [Open a subscription socket](open-a-subscription-socket.md): what the registered upgrade does.
- [Close the endpoint](close-the-endpoint.md): what the handle does at shutdown.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): how the schema of each version is built.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
