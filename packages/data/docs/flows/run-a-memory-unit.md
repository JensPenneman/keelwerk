# Run a memory unit

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller runs a unit of work on the in-memory adapter; its changes are installed together at the commit, or an error leaves nothing behind.

<!-- src: packages/data/src/memory/memory-unit.ts:33-96 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Append stream records](append-stream-records.md), [Create a memory adapter](create-a-memory-adapter.md), [Take the next serial](take-the-next-serial.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller runs a memory unit"])
  S1{"Adapter is open?"}
  S2{"Signal is not aborted?"}
  S3{"Turn comes in time?"}
  S4["Run the callback on a snapshot"]
  S5{"Callback returns?"}
  S6{"Signal is not aborted?"}
  S7{"Commit tail accepts the unit?"}
  S8["Install the changes and wake readers"]
  S9["Run the after-commit hooks"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: core.timeout 503"])
  E4(["E4: passed through"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"turn"| S4
  S3 -->|"timeout"| E3
  S3 -->|"abort"| E2
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> S9
  S9 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result             | When                                                                                             | The caller receives                                                                    | Proved by                                                                                                                                                                                                                                                           |
| --- | ------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The adapter is closed.                                                                           | 503, a `KeelwerkError` of kind `unavailable`: "the in-memory adapter is closed".       | [memory-unit.test.ts](../../test/memory-unit.test.ts): "the unit tells its scope and read-only flag; an aborted signal and a closed adapter refuse"                                                                                                                 |
| E2  | `passed through`   | The signal is aborted before the unit starts, while it waits for its turn, or before the commit. | The signal's reason, thrown as it is; nothing is installed.                            | [memory-unit.test.ts](../../test/memory-unit.test.ts): "an aborted signal ends the wait for the namespace"                                                                                                                                                          |
| E3  | `core.timeout`     | `timeoutMs` is given and the turn has not come when it ends.                                     | 503, a `KeelwerkError` of kind `unavailable`: "The unit waited too long for its turn." | [memory-unit.test.ts](../../test/memory-unit.test.ts): "a unit nested in a read-write unit of its namespace times out"                                                                                                                                              |
| E4  | `passed through`   | The callback throws, or the commit tail refuses the unit.                                        | The thrown error; the unit's collections are dropped and its wake-ups are taken back.  | [memory-unit.test.ts](../../test/memory-unit.test.ts): "an error leaves nothing of the unit behind, in any store"                                                                                                                                                   |
| E5  | `ok`               | The callback returns and the commit succeeds.                                                    | The callback's value. A hook that throws is logged and does not change it.             | [memory-unit.test.ts](../../test/memory-unit.test.ts): "read-write units of a namespace run one at a time in the order they asked"; [memory-unit.test.ts](../../test/memory-unit.test.ts): "a hook that throws does not fail the committed unit or stop the others" |

<!-- src: packages/data/src/memory/memory-unit.ts:41-95, packages/data/src/memory/memory-acquire-lock.ts:9-47, packages/data/test/memory-unit.test.ts:26, packages/data/test/memory-unit.test.ts:74, packages/data/test/memory-unit.test.ts:174, packages/data/test/memory-unit.test.ts:200, packages/data/test/memory-unit.test.ts:233, packages/data/test/memory-unit.test.ts:243 -->

## Steps

- **S1** A closed adapter refuses every unit.
- **S2** The signal is checked before anything starts.
- **S3** A read-write unit holds the namespace lock from its snapshot to its commit, so such units run in the order they asked. A read-only unit takes no lock and never waits. The wait ends at `timeoutMs` or at the abort. A unit that gives up leaves the queue.
- **S4** The callback gets a copy of the namespace's collections. Nothing is visible to others until the commit.
- **S5** The callback works on the unit; an error ends the unit as in E4.
- **S6** The signal is checked again after the callback; an abort ends the unit as in S2.
- **S7** A read-write unit runs the commit tail, which writes the event, job and counter changes together. When the tail throws, the unit's wake-ups are taken back.
- **S8** The changed collections replace the namespace's collections. A unit that assigned positions wakes the change feed, and a unit that readied queues wakes the job feed; a read-only unit wakes nobody.
- **S9** After-commit hooks run in order; a hook that throws is logged and the others still run. The lock is released last.

<!-- src: packages/data/src/memory/memory-unit.ts:41-95, packages/data/src/memory/memory-acquire-lock.ts:9-47 -->

## Settings and limits

- `timeoutMs`: option of the unit, a wait for the turn of at most that many milliseconds; no limit when absent.
- `signal`: option of the unit, ends the wait or the unit when it aborts.
- `readOnly`: option of the unit; takes no lock and refuses writes.

<!-- src: packages/data/src/memory/memory-unit.ts:42-45, packages/data/src/memory/memory-acquire-lock.ts:15-17 -->

## Where to go next

- [Create a memory adapter](create-a-memory-adapter.md): the adapter that offers this unit.
- [Take the next serial](take-the-next-serial.md): a store call made inside the unit.
- [Run a unit of work](run-a-unit-of-work.md): the same flow on the PGlite adapter.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
