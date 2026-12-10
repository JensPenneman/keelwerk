# Run a unit of work

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller runs a unit of work (one transaction) on a PGlite adapter; its writes commit together, or a failure rolls them all back.

<!-- src: packages/data/src/pglite/pglite-adapter.ts:104-108, packages/data/src/pglite/pglite-adapter.ts:209-262 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Run a memory unit](run-a-memory-unit.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller runs a unit on a PGlite adapter"])
  S1{"Adapter connected and not closed?"}
  S2{"Called from inside a unit of this adapter?"}
  S3{"Turn still waiting after timeoutMs?"}
  S4{"Signal aborted before begin?"}
  S5["Begin the transaction and set its options"]
  S6{"Callback, signal or commit fails?"}
  S7["Run before-commit work and commit"]
  E1(["E1: thrown"])
  E2(["E2: thrown"])
  E3(["E3: core.timeout 503"])
  E4(["E4: passed through"])
  E5(["E5: passed through"])
  E6(["E6: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 err
```

## Endings

| End | Result           | When                                                                                                                     | The caller receives                                                                                            | Proved by                                                                                                     |
| --- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| E1  | `thrown`         | The adapter is not connected, or it is closed.                                                                           | A plain `Error` with the message "the PGlite adapter is not connected" or "the PGlite adapter is closed".      | [pglite-restart.test.ts](../../test/pglite-restart.test.ts): "makes later units fail"                         |
| E2  | `thrown`         | The call comes from inside a unit or `asOwner` of the same adapter.                                                      | A `PgliteReentrantUnitError`, whose message says to use `Unit.nested` or to run the work after the outer unit. | [pglite-units.test.ts](../../test/pglite-units.test.ts): "a unit requested from inside a unit is refused"     |
| E3  | `core.timeout`   | `timeoutMs` is given and the turn has not started when it ends.                                                          | 503, a `KeelwerkError` of kind `unavailable`: "The unit waited too long for its turn." The work never starts.  | none                                                                                                          |
| E4  | `passed through` | The abort signal is aborted when the unit's turn starts, before the transaction begins.                                  | The signal's reason, thrown as it is.                                                                          | [pglite-units.test.ts](../../test/pglite-units.test.ts): "an aborted signal stops a unit before it begins"    |
| E5  | `passed through` | The callback throws, a statement fails, the signal aborts after the callback, or before-commit work or the commit fails. | The thrown error, after a rollback; a SQL error is mapped first, and nothing is written.                       | [pglite-units.test.ts](../../test/pglite-units.test.ts): "commit keeps the writes and rollback discards them" |
| E6  | `ok`             | The callback returns and the commit succeeds.                                                                            | The callback's value; the after-commit callbacks have run first.                                               | [pglite-units.test.ts](../../test/pglite-units.test.ts): "commit keeps the writes and rollback discards them" |

<!-- src: packages/data/src/pglite/pglite-adapter.ts:104-108, packages/data/src/pglite/pglite-adapter.ts:114, packages/data/src/pglite/pglite-adapter.ts:123-136, packages/data/src/pglite/pglite-adapter.ts:204-287, packages/data/src/pglite/pglite-reentrant-unit-error.ts:5-12, packages/data/src/sql/map-sql-error.ts:26-49, packages/data/test/pglite-units.test.ts:35, packages/data/test/pglite-units.test.ts:98, packages/data/test/pglite-units.test.ts:185, packages/data/test/pglite-restart.test.ts:51 -->

## Steps

- **S1** An adapter that is not connected, or is closed, throws an `Error` at once.
- **S2** A unit requested from inside a unit or `asOwner` of this adapter throws `PgliteReentrantUnitError`.
- **S3** Units run one at a time per adapter; a unit that has not started by `timeoutMs` fails with `core.timeout` and never starts.
- **S4** An aborted signal stops the unit before the transaction begins.
- **S5** The transaction begins, then the unit's statements run: the role, the scope and, with `timeoutMs`, the statement timeout.
- **S6** The callback gets the unit. When it throws, a statement fails, the signal aborts after it or the commit fails, the transaction rolls back and the error is mapped as SQL errors are.
- **S7** Before-commit work runs and the transaction commits. A unit that is not read-only then announces its scope to the change feed. After-commit callbacks run; an error in one is reported and the unit still resolves.

<!-- src: packages/data/src/pglite/pglite-adapter.ts:204-287, packages/data/src/pglite/pglite-adapter.ts:266-285, packages/data/test/pglite-restart.test.ts:58 -->

## Settings and limits

- `timeoutMs`: unit option, a positive whole number of milliseconds, none by default; the longest wait for the adapter's turn, and the statement timeout of the unit.
- `readOnly`: unit option, `false` by default; a read-only unit refuses writes.
- `role`: adapter option, `kw_app` by default; the database role the transaction runs as.

<!-- src: packages/data/src/pglite/pglite-adapter.ts:97, packages/data/src/pglite/pglite-adapter.ts:211, packages/data/src/sql/postgres/begin-unit-statements.ts:56-61, packages/data/test/pglite-units.test.ts:49 -->

## Where to go next

- [Run a memory unit](run-a-memory-unit.md): the same flow on the in-memory adapter.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
