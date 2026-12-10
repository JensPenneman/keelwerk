# Record last use and re-pin

<!-- page: template=flow-page/1 head=a1eff492 -->

Two internal timers started by the key resolver write a key's last use and move its API version pin.

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:65-86, packages/module-api-keys/src/actions/record-use.ts:5-9 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Present a key](present-a-key.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller runs a timer command"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Caller is a job?"}
  S4{"Which timer?"}
  S5{"Row present, unrevoked and last use due?"}
  S6{"Row present and pin differs?"}
  E1(["E1: shared"])
  E2(["E2: core.not_implemented 501"])
  E3(["E3: succeeded"])
  E4(["E4: no write"])
  E5(["E5: succeeded"])
  E6(["E6: no write"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"recordUse"| S5
  S4 -->|"repinKey"| S6
  S5 -->|"yes"| E3
  S5 -->|"no"| E4
  S6 -->|"yes"| E5
  S6 -->|"no"| E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E4,E6 neutral
  class E3,E5 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                                | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                              |
| --- | ---------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.          | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                   |
| E2  | `core.not_implemented` | A person or a key, not a timer job, calls either action once the common steps pass. | 501 with the message `"<ref>" is not an action of this app.`                                                                      | [timers.test.ts](../../test/timers.test.ts): "the timer commands answer an outside caller like an unknown action, a person or a key"                                                                                   |
| E3  | `succeeded`            | The row is live and due, so `recordUse` writes `lastUsedAt` as the current time.    | No HTTP answer; the job stores `lastUsedAt`.                                                                                      | [timers.test.ts](../../test/timers.test.ts): "lastUsedAt moves at most once an hour"; [timers.test.ts](../../test/timers.test.ts): "the last use of a read-only key is recorded"                                       |
| E4  | `no write`             | The row is missing or revoked, or its last use is under an hour old.                | No HTTP answer; the job stores nothing.                                                                                           | none                                                                                                                                                                                                                   |
| E5  | `succeeded`            | The row exists and its pin differs from the target; `repinKey` writes `apiVersion`. | No HTTP answer; the job stores the target `apiVersion`.                                                                           | [timers.test.ts](../../test/timers.test.ts): "a key pinned to a retired version is re-pinned and still works"; [timers.test.ts](../../test/timers.test.ts): "a read-only key pinned to a retired version is re-pinned" |
| E6  | `no write`             | The row is missing, or its pin already equals the target.                           | No HTTP answer; the job stores nothing.                                                                                           | none                                                                                                                                                                                                                   |

<!-- src: packages/module-api-keys/src/actions/record-use.ts:18-25, packages/module-api-keys/src/actions/repin-key.ts:18-20, packages/core/src/invoker/stages/locate-visible.ts:20-22, packages/core/src/invoker/stages/unknown-action.ts:4-9, packages/module-api-keys/src/lib/last-use-due.ts:4-12, packages/module-api-keys/test/timers.test.ts:20-37, packages/module-api-keys/test/timers.test.ts:39-63, packages/module-api-keys/test/timers.test.ts:65-71, packages/module-api-keys/test/timers.test.ts:73-99 -->

## Steps

- **S1** An outside caller first passes the session open, routing and credentials of the common steps; a bad tenant or credential answers 404 or 401.
- **S2** A refusal in the common steps is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** Only a job runs an internal command; locate refuses any other caller before its input or rights are checked. Both timer commands run as the module's service principal.
- **S4** The resolver sets these jobs: `recordUse` with `keyId` when the last use is due, and `repinKey` with the target when the pin is retired. Other modules cannot cancel them.
- **S5** Due when `lastUsedAt` is unset or one hour or more old (`useIntervalHours` is `1`). Scopes and `expiresAt` are not read, so read-only and expired keys are written.
- **S6** A pin is the API version a key is served at. `repinKey` writes the input when the row exists and its pin differs. It does not check `revokedAt`.

<!-- src: packages/core/src/invoker/create-invoker.ts:57-95, packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/stages/locate-visible.ts:20-23, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:65-86, packages/module-api-keys/src/actions/record-use.ts:15-26, packages/module-api-keys/src/actions/repin-key.ts:17-21, packages/module-api-keys/src/lib/last-use-due.ts:4-12, packages/core/src/invoker/edge/perform-resolver-effects.ts:107-112, packages/core/src/reactions/module-service-principal.ts:15-31, packages/core/src/effects/run-timer-effects.ts:24-25, packages/module-api-keys/test/timer-owners.test.ts:65-113 -->

## Settings and limits

- At most one `lastUsedAt` write each hour per key; `useIntervalHours` is the fixed value `1`.

<!-- src: packages/module-api-keys/src/lib/last-use-due.ts:1, packages/module-api-keys/src/lib/last-use-due.ts:4-12 -->

## Where to go next

- [Present a key](present-a-key.md): the resolver that sets both jobs on a request.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
