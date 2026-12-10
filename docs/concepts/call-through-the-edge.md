# Call through the edge

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker judges a call under one transport, and a status watch gets its own authority, before either reaches the rules.

<!-- src: packages/core/src/invoker/gate-transport-of.ts:3-10, packages/core/src/invoker/effect-status-authority.ts:5-27, packages/core/src/invoker/complete-live-plan.ts:9-35 -->

Reached from: [Create an invoker](create-an-invoker.md), [Set up a subscribe](set-up-a-subscribe.md), [Keep a live connection](keep-a-live-connection.md).

## Diagram

```mermaid
flowchart TD
  START(["A call or a subscribe is set up"])
  S1{"Carrier is a job's?"}
  S2["Take the transport it came in on"]
  S3{"Job carrier keeps a transport?"}
  S4["Take the job's transport"]
  S5["Judge under no transport"]
  S6{"Plan is a status watch?"}
  S7["Restrict the plan to its submitter"]
  S8["Make the status authority"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S2 --> S6
  S4 --> S6
  S5 --> S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The plan is no status watch. | The gate transport: a string, or `null` for a job whose receipt records none. | [gate-transport-of.test.ts](../../packages/core/src/invoker/gate-transport-of.test.ts): "a call is judged under the transport it came in on"; [gate-transport-of.test.ts](../../packages/core/src/invoker/gate-transport-of.test.ts): "a job is judged under the transport its carrier keeps, never 'job'" |
| E2 | `ok` | The plan is a status watch. | The gate transport, and an authority: entity, the rule `core.effectStatus`, the status members and the submitter's `where`. | [effect-status-watch.test.ts](../../packages/testing/test/kernel/effect-status-watch.test.ts): "a token of one submitter shows nothing of it to another" |

<!-- src: packages/core/src/invoker/gate-transport-of.ts:3-10, packages/core/src/invoker/complete-live-plan.ts:18-35, packages/core/src/invoker/effect-status-authority.ts:5-27, packages/core/src/invoker/gate-transport-of.test.ts:10, packages/core/src/invoker/gate-transport-of.test.ts:14, packages/testing/test/kernel/effect-status-watch.test.ts:165 -->

## Steps

- **S1** A worker's job runs the call with a job carrier instead of credentials.
- **S2** Any other call is judged under the transport it came in on.
- **S3** The job carrier keeps the transport its accepted receipt records, or `null`.
- **S4** A job is never judged under its own transport `job`.
- **S5** With `null`, every deny rule that lists transports applies.
- **S6** A status watch reads `core.effect` through the kernel's own view.
- **S7** The plan shows only the rows the caller requested: `submitterCondition` of the principal binds the stream token to the submitter.
- **S8** The authority holds the rule `core.effectStatus` (allow `watch` on every `core.effect` row), the members `id`, `type`, `status`, `createdAt`, `runAt`, `deadline`, `settledAt`, `error`, `principalResolver`, `principalId`, and the plan's `where`.

<!-- src: packages/core/src/invoker/gate-transport-of.ts:3-10, packages/core/src/invoker/job-carrier.ts:6-20, packages/core/src/invoker/complete-live-plan.ts:9-35, packages/core/src/invoker/effect-status-authority.ts:5-27, packages/core/src/live/effect-status-rule.ts:5-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/gate-transport-of.ts:3-10 -->

## Where to go next

- [Keep a live connection](keep-a-live-connection.md): the kernel authority of a source plan.
- [Life of an action call](life-of-an-action-call.md): the stage that judges a call under its transport.
- [Watch an action for a result](watch-an-action-for-a-result.md): the `watch` action of an entity.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
