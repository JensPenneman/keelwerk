# Run an action in memory

<!-- page: template=flow-page/1 head=a1eff492 -->

A test runs one command on the in-memory adapter, from rows that it gives, and reads back the outcome and the events.

<!-- src: packages/testing/src/drive/run-in-memory.ts:17-85 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls runInMemory"])
  S1[["Start a test runtime"]]
  S2{"Did every step before the outcome pass?"}
  S3{"Are rows given?"}
  S4["Seed the given rows"]
  S5["Invoke the command"]
  S6["Read the events"]
  S7{"Outcome ok?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 -->|"no"| E2
  S7 -->|"yes"| E1
  click S1 href "start-a-test-runtime.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3 err
  class S1 link
```

Links in the diagram: [Start a test runtime](start-a-test-runtime.md).

## Endings

| End | Result           | When                                                                                                         | The caller receives                                                                                              | Proved by                                           |
| --- | ---------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| E1  | `ok`             | The outcome of the command is ok.                                                                            | The run: `runtime`, `tenant`, `commandId`, `outcome` holding the value, the `events`, `rows(entity)` and `stop`. | `packages/testing/src/drive/run-in-memory.ts:68-81` |
| E2  | `passed through` | The pipeline fails the command.                                                                              | The same run, with `outcome` holding the error as data; the events are still read.                               | `packages/testing/src/drive/run-in-memory.ts:72`    |
| E3  | `passed through` | A step before the outcome throws, such as an unknown tenant, an unknown entity in `rows`, or a failed start. | The thrown error, after the runtime is stopped.                                                                  | `packages/testing/src/drive/run-in-memory.ts:83-84` |

<!-- src: packages/testing/src/drive/run-in-memory.ts:22-25, packages/testing/src/drive/run-in-memory.ts:46-57, packages/testing/src/drive/run-in-memory.ts:58-81, packages/testing/src/drive/run-in-memory.ts:82-85, packages/testing/test/drive.test.ts:222, packages/testing/test/drive.test.ts:276 -->

## Steps

- **S1** The test runtime starts with the `config` option, and no other option, as `startTestRuntime` does.
- **S2** A throw in any step before the outcome stops the runtime and rethrows the error; a run that returns keeps the runtime open until `stop` is called.
- **S3** Rows given in the options, by entity reference, are written as the events and state a command would have left, in the tenant's unit; the tenant is the one named in `tenant`, or the first.
- **S4** The rows are seeded before the command runs; an entity that the app does not have throws.
- **S5** The command runs for the default principal `tester`, with the `commandId` option or a random id.
- **S6** The events are read, including transient ones, 500 at a time, until a read has no next page or returns none.
- **S7** The outcome is returned as data, ok or failed, next to the events.

<!-- src: packages/testing/src/drive/run-in-memory.ts:22-25, packages/testing/src/drive/run-in-memory.ts:26-45, packages/testing/src/drive/run-in-memory.ts:46-57, packages/testing/src/drive/run-in-memory.ts:58-67, packages/testing/src/drive/run-in-memory.ts:68-81, packages/testing/src/drive/run-in-memory.ts:82-85 -->

## Settings and limits

- At most `500` events per read page; the reads go on until one returns none; in the run's own read of its events.

<!-- src: packages/testing/src/drive/run-in-memory.ts:58-67 -->

## Where to go next

- [Start a test runtime](start-a-test-runtime.md): the runtime that this flow starts.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
