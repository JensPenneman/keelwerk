# Stream session events

<!-- page: template=flow-page/1 head=a1eff492 -->

With a live provider in the app, a signed-in person receives a stream of changes to their own sessions.

<!-- src: packages/module-auth/src/conditional/when-live/actions/session-events.ts:5-20, packages/module-auth/src/conditional/when-live/condition.ts:3-4 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Resolve a session](resolve-a-session.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.sessionEvents"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller a person?"}
  S4["Follow own sessions"]
  S5{"What kind of change arrived?"}
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"created"| E3
  S5 -->|"changed"| E4
  S5 -->|"removed"| E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E4,E5 neutral
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                         | The caller receives                                                                                                               | Proved by                                                                        |
| --- | ---------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.   | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                             |
| E2  | `core.forbidden` | The caller is an operator or a service, not a person.                        | 403; an anonymous caller is answered 401 by the common steps.                                                                     | none                                                                             |
| E3  | `continues`      | A session of the person is created.                                          | One item with `sessionId` and `kind` set to `created`; the stream stays open.                                                     | `packages/module-auth/src/conditional/when-live/actions/session-events.ts:15-18` |
| E4  | `continues`      | A session of the person changes in any other way, for example by revocation. | One item with `sessionId` and `kind` set to `revoked`; the stream stays open.                                                     | `packages/module-auth/src/conditional/when-live/actions/session-events.ts:15-18` |
| E5  | `continues`      | A session row is removed.                                                    | No item is sent; the stream stays open.                                                                                           | `packages/module-auth/src/conditional/when-live/actions/session-events.ts:16-17` |

<!-- src: packages/module-auth/src/conditional/when-live/actions/session-events.ts:6-20, packages/module-auth/src/conditional/when-live/policies/session-events/signed-in.ts:7-10 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `signedIn` allows a person. The action exists only while a module provides the live contract.
- **S4** The source follows the entity `auth.session` filtered to the caller's `subject`, and resumes after the position the client names.
- **S5** Each change is mapped to one item, or to none for a removal. Other changes count as `revoked`.

<!-- src: packages/module-auth/src/conditional/when-live/actions/session-events.ts:6-20, packages/module-auth/src/conditional/when-live/policies/session-events/signed-in.ts:7-10 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/conditional/when-live/actions/session-events.ts:5-20 -->

## Where to go next

- [Subscribe to an entity](../../../live/docs/flows/subscribe-to-an-entity.md): the stream this action maps.
- [Resolve a session](resolve-a-session.md): a revoked session ends its own stream.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
