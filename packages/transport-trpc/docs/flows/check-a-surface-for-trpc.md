# Check a surface for tRPC

<!-- page: template=flow-page/1 head=a1eff492 -->

The check names what the tRPC router cannot carry in an app's surface; the mount runs it for every API version and refuses the first problem.

<!-- src: packages/transport-trpc/src/check/check-trpc-surface.ts:144-171, packages/transport-trpc/src/router/build-trpc-router.ts:49-54 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A surface is checked for tRPC"])
  S1["Keep the exposed actions"]
  S2["Place each action at its path"]
  S3["Collect the problems and sort them"]
  S4{"Which problems were found?"}
  E1(["E1: ok"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"none"| E1
  S4 -->|"shape or path hint"| E2
  S4 -->|"cookie name"| E3
  S4 -->|"reserved name"| E4
  S4 -->|"path collision"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4,E5 err
```

## Endings

| End | Result              | When                                                                                                                                               | The caller receives                                                                                                | Proved by                                                                                                                                                                                                                                  |
| --- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`                | No exposed action has a problem.                                                                                                                   | An empty list; the router builds.                                                                                  | [check.test.ts](../../test/check.test.ts): "the conformance surface checks clean at both versions"; [check.test.ts](../../test/check.test.ts): "a hidden action has no procedure and no problem"                                           |
| E2  | `refused at set-up` | An input is no shape, foreign schema or void; an action sets `hints.trpc.path`; or a resumable subscription has a foreign input that is no object. | The problem `unsupportedShape` on the action naming the fix: declare a shape, remove the hint, or hide the action. | [check.test.ts](../../test/check.test.ts): "a tRPC path hint is refused"; [check.test.ts](../../test/check.test.ts): "a resumable subscription needs an object input when the input is foreign"                                            |
| E3  | `refused at set-up` | The name of a cookie the action sets or clears lacks the `__Host-` prefix.                                                                         | The problem `cookieName` naming the cookie; a name with the prefix is accepted.                                    | [check.test.ts](../../test/check.test.ts): "a set name without the __Host- prefix is refused at check and at mount"; [check.test.ts](../../test/check.test.ts): "a clear name without the __Host- prefix is refused at check and at mount" |
| E4  | `refused at set-up` | A path segment is `then`, `call` or `apply`, or a subscription input has a member named `lastEventId`.                                             | The problem `reservedName` naming the segment or the member.                                                       | [check.test.ts](../../test/check.test.ts): "a reserved word in a path is refused"; [check.test.ts](../../test/check.test.ts): "a subscription input member named 'lastEventId' is refused, a query's is not"                               |
| E5  | `refused at set-up` | Two actions have one path, or the path of one starts the path of another.                                                                          | The problem `nameCollision` naming both actions.                                                                   | [check.test.ts](../../test/check.test.ts): "an action and an entity of one name collide"                                                                                                                                                   |

<!-- src: packages/transport-trpc/src/check/check-trpc-surface.ts:19-40, packages/transport-trpc/src/check/check-trpc-surface.ts:64-75, packages/transport-trpc/src/check/check-trpc-surface.ts:81-94, packages/transport-trpc/src/check/check-trpc-surface.ts:96-116, packages/transport-trpc/src/check/check-trpc-surface.ts:119-142, packages/transport-trpc/test/check.test.ts:13, packages/transport-trpc/test/check.test.ts:33, packages/transport-trpc/test/check.test.ts:63, packages/transport-trpc/test/check.test.ts:120, packages/transport-trpc/test/check.test.ts:146, packages/transport-trpc/test/check.test.ts:158, packages/transport-trpc/test/check.test.ts:74, packages/transport-trpc/test/check.test.ts:83, packages/transport-trpc/test/check.test.ts:197 -->

## Steps

- **S1** An action with `hints.trpc.expose` set to `false` has no procedure and is not checked.
- **S2** Paths follow the action tree: `app.<name>` for an app action, `<module>.<entity>.<name>` for an entity action and `<module>.<name>` for a module action, with the module in lower camel case.
- **S3** Duplicate problems are removed; the rest are sorted by code, subject and message. One surface can hold several problems, and each is listed.
- **S4** `checkTrpcSurface` returns the list. `buildTrpcRouter` throws a `TypeError` with the first problem and the API version, so the mount fails at start.

<!-- src: packages/transport-trpc/src/router/is-trpc-exposed.ts:4-6, packages/transport-trpc/src/router/trpc-path-of.ts:8-19, packages/transport-trpc/src/check/check-trpc-surface.ts:152-171, packages/transport-trpc/src/router/build-trpc-router.ts:49-54, packages/transport-trpc/test/check.test.ts:187 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-trpc/src/check/check-trpc-surface.ts:152-171 -->

## Where to go next

- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
