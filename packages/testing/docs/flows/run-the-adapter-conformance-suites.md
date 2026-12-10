# Run the adapter conformance suites

<!-- page: template=flow-page/1 head=a1eff492 -->

A test file registers the shared suites for one data adapter; each case runs against that adapter and fails when it breaks the contract.

<!-- src: packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:53-59, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:120-163 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test file calls describeAdapterConformance"])
  S1["Register the hooks and the case groups"]
  S2{"Do factory and connect succeed?"}
  S3{"Do reset and connect succeed?"}
  S4{"Is the target set for the case?"}
  S5{"Is the adapter connected?"}
  S6{"Is endConnections there when used?"}
  S7{"Does the case assertion hold?"}
  S8{"Does close succeed?"}
  E1(["E1: passed through"])
  E2(["E2: passed through"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: refused at set-up"])
  E7(["E7: passed through"])
  E8(["E8: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result              | When                                                                                         | The caller receives                                                                             | Proved by                                                                                              |
| --- | ------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| E1  | `passed through`    | The factory or the first `connect` rejects, in the hook that runs once before the cases.     | The rejection, unchanged: the hook fails and so do the cases of the suite.                      | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:67-71`                       |
| E2  | `passed through`    | `reset` or a `connect` of a changed adapter rejects, in the hook that runs before each case. | The rejection, unchanged: the hook fails and its case does not run.                             | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:72-79`                       |
| E3  | `refused at set-up` | A case reads the target while none is open.                                                  | An `Error`: "the conformance target is used outside a case".                                    | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:63-66`                       |
| E4  | `refused at set-up` | A case reads the capabilities before the adapter connected.                                  | An `Error`: "the adapter is not connected".                                                     | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:105-108`                     |
| E5  | `refused at set-up` | A case ends connections and the target gives no `endConnections`.                            | An `Error`: "a networked conformance target provides endConnections".                           | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:109-115`                     |
| E6  | `refused at set-up` | An assertion of a case fails: the adapter breaks the contract that the case states.          | The assertion error of the case, with the case in its group `describe` named after the adapter. | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:120-163`                     |
| E7  | `passed through`    | `close` of the target rejects, in the hook that runs once after the cases.                   | The rejection, unchanged: the hook fails.                                                       | `packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:80-82`                       |
| E8  | `ok`                | Every hook and every case passes.                                                            | The suite reports every case passed under `adapter conformance:` and the adapter name.          | `packages/data/test/pglite-conformance.test.ts:18`; `packages/data/test/memory-conformance.test.ts:25` |

<!-- src: packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:63-66, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:67-82, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:105-115, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:120-163, packages/data/test/pglite-conformance.test.ts:18, packages/data/test/memory-conformance.test.ts:25 -->

## Steps

- **S1** The call opens one `describe` named `adapter conformance: <name>` with a hook that runs once before the cases, one before each case and one after all of them. It then registers the case groups: codecs, rows, units, stores, events, jobs, schedules, ledger, quotas, encrypted queries, leases and more.
- **S2** The factory receives the conformance entity descriptors and returns the target; the hook then connects its adapter. The hook may take 180000 milliseconds.
- **S3** Before each case `reset` empties the tables that the suites write to. When `reset` changed the adapter, the new one connects. The hook may take 60000 milliseconds.
- **S4** A case gets the target through an accessor that refuses use outside the hooks.
- **S5** The capabilities are the ones the first `connect` returned.
- **S6** Only a case for a networked target ends the connections of the adapter on the server; it needs `endConnections`.
- **S7** The groups that need real connections run only when `networked` is set. The last group ends connections and shows that the next unit commits. `apiUsageCases` takes the table option for the memory adapter only.
- **S8** `close` of the target runs once after all cases; the hook may take 60000 milliseconds.
  The case groups `apiUsageCases`, `consumerCases`, `jobStoreCases`, `queueScenarioCases`, `receiptStoreCases`, `scheduleCases` and `streamRecordCases` are also exported, so one suite can run on its own.

<!-- src: packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:58-59, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:67-82, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:84-118, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:120-163, packages/testing/src/index.ts:1-17 -->

## Settings and limits

- `networked`: option, true or false, no default; the cases that need real connections run only when it is true.
- The hook before the cases takes at most `180000` milliseconds; the hooks before each case and after all cases at most `60000` milliseconds each.

<!-- src: packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:14-15, packages/testing/src/conformance/adapter/adapter-conformance-options.ts:14-15, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:71, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:79, packages/testing/src/conformance/adapter/describe-adapter-conformance.ts:82 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
