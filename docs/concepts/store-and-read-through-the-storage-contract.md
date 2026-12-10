# Store and read through the storage contract

<!-- page: template=flow-page/1 head=a1eff492 -->

All reads and writes of keelwerk go through one seam: a unit, one transaction on one namespace for one scope, opened on a data adapter.

<!-- src: packages/core/src/storage/data-adapter.ts:9-34, packages/core/src/storage/unit.ts:24-27 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md), [Open sealed rows and events](open-sealed-rows-and-events.md).

A data adapter (`DataAdapter`) is the only coupling between app code and a datastore. Its `unit` method runs a callback with a `Unit`, which holds the stores: `rows`, `events`, `receipts`, `jobs`, `consumers`, `usage`, `buckets`, `keys`, `serials` and `streams`. Some stores exist on units of one level only. Adapters in other packages implement the contract; the core holds the interfaces and `guardUnits`.

<!-- src: packages/core/src/storage/data-adapter.ts:9-22, packages/core/src/storage/unit.ts:27-76 -->

## Diagram

```mermaid
flowchart TD
  START(["A caller opens a unit"])
  S1{"Signal is already aborted?"}
  S2["Run the callback with the unit"]
  S3{"The guard gives up first?"}
  S4{"Callback opens a savepoint?"}
  S5{"Savepoint names a scope other than the backend?"}
  S6{"Callback throws?"}
  S7{"Error is a retry signal?"}
  S8{"Repeats are left?"}
  S9["Commit and run the afterCommit hooks"]
  E1(["E1: passed through"])
  E2(["E2: passed through"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: passed through"])
  E5(["E5: core.unavailable 503"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S9
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 -->|"yes"| S2
  S8 -->|"no"| E5
  S9 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4 neutral
  class E6 ok
  class E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The unit's signal is aborted before it starts. | The abort reason, unchanged. The callback does not run. | [unit-cases.ts](../../packages/testing/src/conformance/adapter/unit-cases.ts): "an aborted signal refuses a unit before it starts, and a unit that ends aborted rolls back" |
| E2 | `passed through` | A guard from `guardUnits` rejects while the callback works. | The guard's rejection, unchanged. The unit rolls back, and statements the abandoned callback still sends are refused. | none |
| E3 | `core.forbidden` | A savepoint of a tenant unit names any scope other than its own backend, or the backend without `readOnly`. | 403 with code `core.forbidden`. | [unit-cases.ts](../../packages/testing/src/conformance/adapter/unit-cases.ts): "is refused with core.forbidden: as %s" |
| E4 | `passed through` | The callback throws and the error is no retry signal. | The error, unchanged. The unit rolls back and leaves nothing behind. | [unit-cases.ts](../../packages/testing/src/conformance/adapter/unit-cases.ts): "a unit commits what it wrote, and a thrown error leaves nothing behind" |
| E5 | `core.unavailable` | A command's unit fails with a retry signal after the third repeat. | 503: "The command could not be committed after repeated attempts." | none |
| E6 | `ok` | The callback returns. | The callback's result, after the commit. | [unit-cases.ts](../../packages/testing/src/conformance/adapter/unit-cases.ts): "a unit commits what it wrote, and a thrown error leaves nothing behind" |

<!-- src: packages/core/src/storage/unit-options.ts:2-8, packages/testing/src/conformance/adapter/unit-cases.ts:240, packages/core/src/storage/guard-units.ts:3-25, packages/core/src/storage/nested-unit-options.ts:3-12, packages/testing/src/conformance/adapter/unit-cases.ts:214, packages/testing/src/conformance/adapter/unit-cases.ts:25, packages/core/src/write-path/retry-unit.ts:22-56, packages/core/src/storage/retryable-unit-error.ts:1-16 -->

## Steps

- **S1** `UnitOptions` holds `readOnly`, `isolation`, `timeoutMs` and `signal`.
- **S2** The callback gets a `Unit` for the namespace and the scope. It sees its own writes before the commit.
- **S3** `guardUnits` wraps every unit of an adapter so its callback runs through a guard, so work given up at a stop deadline writes nothing.
- **S4** `Unit.nested` opens a savepoint. It rolls back to the savepoint when its callback throws, and rethrows; the unit goes on. A read-only savepoint refuses writes, and never widens a read-only unit.
- **S5** A tenant unit may pass `{ as: <backend scope>, readOnly: true }` to read backend data. A backend unit, the deployment unit or another tenant may not name another scope.
- **S6** A write in a read-only unit throws `core.internal`. A thrown error rolls the unit back.
- **S7** `retryUnit` treats a `RetryableUnitError` (a serialization failure or a deadlock), and a version conflict the command did not ask for, as a retry signal.
- **S8** A command's unit is repeated up to 3 times, waiting up to 2, 4 and 8 ms. After the last repeat a `RetryableUnitError` becomes `core.unavailable`.
- **S9** `afterCommit` hooks run once after the commit, never for a rolled-back unit or savepoint.

<!-- src: packages/core/src/storage/unit-options.ts:2-8, packages/core/src/storage/data-adapter.ts:16-22, packages/core/src/storage/guard-units.ts:6-12, packages/core/src/storage/nested-unit-options.ts:3-12, packages/testing/src/conformance/adapter/unit-cases.ts:47, packages/testing/src/conformance/adapter/unit-cases.ts:123, packages/testing/src/conformance/adapter/unit-cases.ts:98, packages/core/src/write-path/retry-unit.ts:7, packages/core/src/write-path/retry-unit.ts:22-26, packages/core/src/write-path/retry-unit.ts:42-54, packages/core/src/write-path/is-retryable-unit-error.ts:5-12, packages/core/src/storage/unit.ts:73-76 -->

## Settings and limits

- At most 3 repeats of a command's unit after the first run, with a random wait of up to 2, 4 and 8 ms.
- A broadcast notification (channel, newline and base64 payload) is refused with `core.payload_too_large` from 8000 bytes; a broadcast channel is 1 to 200 UTF-16 units.

<!-- src: packages/core/src/write-path/retry-unit.ts:7, packages/core/src/write-path/retry-unit.ts:22-26, packages/core/src/storage/broadcast-notification.ts:16-28, packages/core/src/storage/check-broadcast-channel.ts:8-17 -->

## Where to go next

- [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md): how rows on a sealing unit are queried.
- [Open sealed rows and events](open-sealed-rows-and-events.md): how reads on a sealing unit open their data.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
