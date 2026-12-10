# Create the adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A deployment creates the adapter for one placement; no connection opens yet, and, when an owner url is set, a placement url that cannot give an application role is refused.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:65-90, packages/adapter-postgres/src/postgres-adapter.ts:109-152 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment creates the adapter"])
  S1["Resolve the clock and build the feeds"]
  S2{"Owner url set?"}
  S3{"Placement url names a user?"}
  S4{"User is a plain role name?"}
  S5["Build the adapter object"]
  E1(["E1: ok 200"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S5
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3 err
```

## Endings

| End | Result            | When                                                                                | The caller receives                                                                                       | Proved by                                                                                                                                                  |
| --- | ----------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`              | The checks pass, or no owner url is set.                                            | No HTTP answer; the adapter object, not yet connected.                                                    | [postgres-adapter.test.ts](../../src/postgres-adapter.test.ts): "without an owner url the adapter is created whatever the url names"                       |
| E2  | `core.validation` | An owner url is set and the placement url is empty, unparseable or names no user.   | A thrown error: "the placement <id> names no user in its url, so the application role cannot be derived". | [postgres-adapter.test.ts](../../src/postgres-adapter.test.ts): "a placement url without a user is refused when an owner url is set, naming the placement" |
| E3  | `core.validation` | An owner url is set and the user is not lower-case letters, digits and underscores. | A thrown error naming the placement and the user: "which is not a usable role name".                      | none                                                                                                                                                       |

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:83-90, packages/adapter-postgres/src/placement-role.ts:8-24, packages/adapter-postgres/src/postgres-adapter.test.ts:30, packages/adapter-postgres/src/postgres-adapter.test.ts:36 -->

## Steps

- **S1** The clock is the `clock` option, else the runtime's clock, else the system clock. The change feed and the broadcast are built; neither opens a connection until it is used.
- **S2** The owner url is set when `ownerUrl` is a non-empty string; without it no role is derived and nothing is refused here.
- **S3** The role is the user name of the placement url, decoded.
- **S4** A user name that is not a plain role name is refused before any connection opens.
- **S5** The object offers `connect`, `close`, `unit`, `feed`, `broadcast`, `schema` and `health`. Without `ownerUrl`, `schema.apply` and `schema.provision` refuse with `core.unsupported`.

<!-- src: packages/adapter-postgres/src/resolve-postgres-clock.ts:9, packages/adapter-postgres/src/postgres-adapter.ts:66-82, packages/adapter-postgres/src/postgres-adapter.ts:83-90, packages/adapter-postgres/src/placement-role.ts:8-24, packages/adapter-postgres/src/postgres-adapter.ts:22-37, packages/adapter-postgres/src/postgres-adapter.ts:109-152, packages/adapter-postgres/src/postgres-adapter.test.ts:15 -->

## Settings and limits

- `ownerUrl`: setting, string, no default; when set, the placement url must name the application role.
- `applicationName`: setting, string, default `keelwerk`; tags the sessions.

<!-- src: packages/adapter-postgres/src/postgres-adapter-options.ts:7-21, packages/adapter-postgres/src/postgres-adapter.ts:71-79 -->

## Where to go next

- [Connect the adapter](connect-the-adapter.md): the adapter opens its pool.
- [Publish a broadcast](publish-a-broadcast.md): a caller sends on a channel.
- [Subscribe to a broadcast](subscribe-to-a-broadcast.md): a caller listens on a channel.
- [Close the adapter](close-the-adapter.md): a deployment ends the adapter.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
