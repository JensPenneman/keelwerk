# Build the pokes view of a session

<!-- page: template=flow-page/1 head=a1eff492 -->

A pokes subscription gets a view that names the entity types its principal may watch in the session's scope, and the tokens that follow them.

<!-- src: packages/core/src/invoker/create-live-pokes-view.ts:26-40, packages/core/src/invoker/register-pokes-view.ts:10-15 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Set up a subscribe](set-up-a-subscribe.md).

## Diagram

```mermaid
flowchart TD
  START(["A pokes subscribe registers its view"])
  S1{"Same app and scope as the bound session?"}
  S2{"Scope below the deployment?"}
  S3["Take the flag snapshot and token context"]
  S4{"Snapshot and key read?"}
  S5["Plan each watchable entity for the principal"]
  S6[["Decide whether a change concerns a principal"]]
  S7["Hash the checks into the view key"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: passed through"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> S7
  S7 --> E4
  click S6 href "decide-whether-a-change-concerns-a-principal.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4 neutral
  class E1,E2 err
  class S6 link
```

Links in the diagram: [Decide whether a change concerns a principal](decide-whether-a-change-concerns-a-principal.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The session asked for is not a session the invoker opened, or has another app or scope than the bound session. | 500: "The session is not one this subscription may use." | [create-live-pokes-view.ts](../../packages/core/src/invoker/create-live-pokes-view.ts):41-44 |
| E2 | `core.unsupported` | The scope is the deployment. | 422: "The pokes of a deployment-level scope cannot be followed." | [create-live-pokes-view.ts](../../packages/core/src/invoker/create-live-pokes-view.ts):48-50 |
| E3 | `passed through` | The flag snapshot or the scope's token key cannot be read. | The error, unchanged; at set-up this refuses the subscribe. | [create-live-pokes-view.ts](../../packages/core/src/invoker/create-live-pokes-view.ts):57-69 |
| E4 | `continues` | The view is built. | No answer is sent here; the subscription goes on with the view. | [create-live-pokes-view.test.ts](../../packages/core/src/invoker/create-live-pokes-view.test.ts): "names the entity a deny bound to X would hide, over Y but not without a transport" |

<!-- src: packages/core/src/invoker/create-live-pokes-view.ts:41-44, packages/core/src/invoker/create-live-pokes-view.ts:48-50, packages/core/src/invoker/create-live-pokes-view.ts:57-69, packages/core/src/invoker/create-live-pokes-view.ts:103-124, packages/core/src/invoker/create-live-pokes-view.test.ts:7 -->

## Steps

- **S1** The session must be one the invoker opened, with the same app and scope as the session the subscription is bound to. A renewed session passes. The first view is built when the subscription is set up, so a refusal refuses the set-up, and it is handed to the bound session once. Every other session, a renewal, gets a view built anew.
- **S2** A backend or tenant scope is followed. A tenant session follows tenant entities; a backend session follows backend entities.
- **S3** One flag snapshot is taken for the `live.pokes` action and the principal, and the scope's seal key and epoch become the token context.
- **S4** An error of the snapshot or of the key reaches the caller.
- **S5** Entity types are visited in order of their ids. An entity enters the view when it has a `watch` action and the principal's plan for that action is not `never`. Its token check is stored.
- **S6** A plan that selects rows with a `where` and no relation quantifier gets a concern test; every other plan counts every change as concerning the principal.
- **S7** The key is a SHA-256 hash over the sorted pairs of entity and token check, so equal keys poke alike. The view also offers `stateToken(entity, position)`, which refuses an entity outside the view, and `token(position)`; the check of a pokes token is the first 8 characters of a hash of the key and the API version.

<!-- src: packages/core/src/invoker/create-live-pokes-view.ts:41-44, packages/core/src/invoker/register-pokes-view.ts:23-39, packages/core/src/invoker/create-live-pokes-view.ts:48-50, packages/core/src/invoker/create-live-pokes-view.ts:57-69, packages/core/src/invoker/create-live-pokes-view.ts:70-88, packages/core/src/invoker/create-live-pokes-view.ts:90-95, packages/core/src/invoker/create-live-pokes-view.ts:97-101, packages/core/src/invoker/create-live-pokes-view.ts:108-116, packages/core/src/live/live-pokes-view.ts:9-14 -->

## Settings and limits

- Entities of an `invocation` kind, such as command receipts and effects, are never in the view. The submitter follows its own with the generated `watch` and `ids`.

<!-- src: packages/core/src/live/live-pokes-view.ts:9-14, packages/core/src/invoker/create-live-pokes-view.ts:74-87 -->

## Where to go next

- [Judge a pokes token](judge-a-pokes-token.md): the resume token of a pokes view.
- [Decide whether a change concerns a principal](decide-whether-a-change-concerns-a-principal.md): the concern test of a view.
- [Set up a subscribe](set-up-a-subscribe.md): the set-up that registers the view.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
