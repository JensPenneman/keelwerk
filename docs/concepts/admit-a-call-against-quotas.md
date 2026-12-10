# Admit a call against quotas

<!-- page: template=flow-page/1 head=a1eff492 -->

A call takes its tokens and slot, and a command with a prepare step is checked against the storage limits before it starts; a slot is given back when the call ends.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/quotas/admit-prepare.ts:69-104, packages/core/src/invoker/create-invoker.ts:228-230 -->

Reached from: [Flows](../flows/README.md), [Life of an action call](life-of-an-action-call.md), [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Start a command](start-a-command.md), [@keelwerk/core](../../packages/core/README.md).

This page follows the order a command meets its quotas. The tokens and the slot are taken first; the storage check comes when the command runner starts the command.

## Diagram

```mermaid
flowchart TD
  START(["A call reaches admit"])
  S1[["Charge the request rate and slot"]]
  S2{"Command with a prepare step?"}
  S3{"Storage limits apply?"}
  S4{"Storage limits are counts?"}
  S5["Read the receipt in a read-only unit"]
  S6{"Finished receipt not expired?"}
  S7{"A storage counter above its limit?"}
  S8{"First effect record of the id exists?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: core.internal 500"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  E6(["E6: continues"])
  E7(["E7: core.quota_exceeded 429"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| E7
  click S1 href "charge-the-request-rate-and-slot.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4,E5,E6 neutral
  class E3,E7 err
  class S1 link
```

Links in the diagram: [Charge the request rate and slot](charge-the-request-rate-and-slot.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The command has no `prepare` step. | No answer is sent; the command goes on with no storage check at its admission. | none |
| E2 | `continues` | The action is of the core module, no quotas are set, or the scope is the deployment. | No answer is sent; no unit opens and the command goes on. | [admit-prepare.test.ts](../../packages/core/src/quotas/admit-prepare.test.ts): "a core action is exempt: it is let through above both limits and opens no unit" |
| E3 | `core.internal` | A storage quota, `core.eventBytes` or `core.rows`, is declared as a rate. | 500 with the message `the quota "<ref>" is a rate, not a storage limit`. | none |
| E4 | `continues` | The command id has a finished receipt that has not expired. | No answer is sent; the command goes on as a replay only: its `prepare` answers from the stored effect rows. | none |
| E5 | `continues` | Neither counter is above its limit. | No answer is sent; the command is admitted and goes on to [Start a command](start-a-command.md). | none |
| E6 | `continues` | A counter is above its limit, but the id's first effect record exists. | No answer is sent; the command is resumed and never refused by the admission again. | none |
| E7 | `core.quota_exceeded` | A counter is above its limit and the id has no receipt and no effect record. | 429, not retryable, with "The quota is exhausted." and details for the dimension, limit and value. | [admit-prepare.test.ts](../../packages/core/src/quotas/admit-prepare.test.ts): "another module is refused above its limits, in a read-only unit that never waits for a read-write one" |

<!-- src: packages/core/src/quotas/admit-prepare.ts:71, packages/core/src/quotas/is-exempt-from-admission.ts:8-10, packages/core/src/quotas/storage-limits.ts:26-33, packages/core/src/quotas/admit-prepare.ts:81-84, packages/core/src/quotas/admit-prepare.ts:85-100, packages/core/src/quotas/quota-exceeded.ts:17-22, packages/core/src/errors/core-error-codes.ts:40-44, packages/core/src/quotas/admit-prepare.test.ts:50, packages/core/src/quotas/admit-prepare.test.ts:56 -->

## Steps

- **S1** Before the command runner, the call takes a token of each request-rate bucket and a slot of the concurrency count; the page it links shows their refusals. The slot is given back once when the call ends, and at once when a later admission rule refuses the call.
- **S2** The check belongs to a command with a `prepare` step and runs before `prepare` and its inline effects. A job is no request, so it takes neither token nor slot.
- **S3** The limits are `core.eventBytes` and `core.rows` of the scope. The actions of the core module are exempt, because they set the limits a tenant is brought back under.
- **S4** Both storage limits are read from the quota cache as counts or bytes; a rate there is a declaration error.
- **S5** One read-only unit of the run's scope reads the receipt of the command id, so the check never waits for a unit that writes.
- **S6** A resend of a finished command is never refused by a storage limit and never charged twice.
- **S7** `core.eventBytes` is read first, then `core.rows`. A counter equal to its limit admits the command.
- **S8** An effect record at index 0 means the first attempt was admitted before. The unit of a command with `prepare` declares no storage limit at its commit tail, so its decision is stored.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/create-invoker.ts:228-230, packages/core/src/quotas/admit-prepare.ts:10-68, packages/core/src/quotas/admit-prepare.ts:72, packages/core/src/quotas/is-exempt-from-admission.ts:3-10, packages/core/src/quotas/storage-limits.ts:19-34, packages/core/src/quotas/admit-prepare.ts:77-84, packages/core/src/quotas/admit-prepare.ts:85-99, packages/core/src/quotas/is-unit-exempt-from-tail.ts:9-11, packages/core/src/quotas/is-exempt-from-tail.ts:23-28 -->

## Settings and limits

- `core.eventBytes`: quota, bytes, default `10GiB`; the event bytes a tenant may store.
- `core.rows`: quota, count, default `10000000`; the rows a tenant may store.

<!-- src: packages/core/src/core-module/core-quotas.ts:6-7, packages/core/src/quotas/storage-limits.ts:33 -->

## Where to go next

- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the tokens and the slot that come first.
- [Cache and hold quota tokens](cache-and-hold-quota-tokens.md): how the tokens are held between requests.
- [Start a command](start-a-command.md): the command runner that calls this check.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
