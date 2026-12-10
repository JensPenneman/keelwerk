# Start a test runtime

<!-- page: template=flow-page/1 head=a1eff492 -->

A test starts an app in one process, with its backend, its tenants and a client-ready runtime; the app then answers calls with no server.

<!-- src: packages/testing/src/harness/start-test-runtime.ts:50-66, packages/testing/src/harness/start-test-runtime.ts:136-192, packages/testing/src/harness/start-test-runtime.ts:253-309 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Run an action in memory](run-an-action-in-memory.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls startTestRuntime"])
  S1{"Does the app compose without errors?"}
  S2{"Is join given without external?"}
  S3["Start the runtime on the adapter"]
  S4{"Does the runtime give apiUsage?"}
  S5{"Is the host there when asked for?"}
  S6{"Does join name every tenant id?"}
  S7{"Did the placement open?"}
  S8{"Did the control store open?"}
  S9["Build the keys"]
  E1(["E1: core.internal 500"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: refused at set-up"])
  E7(["E7: refused at set-up"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S9
  S9 --> E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result              | When                                                                           | The caller receives                                                                                                    | Proved by                                                |
| --- | ------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| E1  | `core.internal`     | The app's registry has a problem with severity error.                          | 500: "The app does not compose: " followed by the problems, joined with `; `.                                          | `packages/testing/src/harness/start-test-runtime.ts:58`  |
| E2  | `refused at set-up` | `join` is set and `external` is not.                                           | An `Error`: "join attaches to a database another runtime created: it needs external".                                  | `packages/testing/src/harness/start-test-runtime.ts:62`  |
| E3  | `refused at set-up` | The started runtime gives no `control.apiUsage`; the runtime is stopped first. | An `Error`: "The runtime gives no `control.apiUsage`: the test runtime cannot flush its request counts."               | `packages/testing/src/harness/start-test-runtime.ts:196` |
| E4  | `refused at set-up` | `host` is set and the runtime has no HTTP host.                                | An `Error`: "The runtime has no HTTP host: pass the `httpHost()` entry as `host`."                                     | `packages/testing/src/harness/start-test-runtime.ts:201` |
| E5  | `refused at set-up` | `join` is set and gives no id for one of the tenant names.                     | An `Error`: "join names no id for the tenant " followed by the name in quotes.                                         | `packages/testing/src/harness/start-test-runtime.ts:217` |
| E6  | `refused at set-up` | The runtime did not open the placement of the app.                             | An `Error`: "the test runtime did not open its placement".                                                             | `packages/testing/src/harness/start-test-runtime.ts:236` |
| E7  | `refused at set-up` | The runtime did not open the control store.                                    | An `Error`: "the test runtime did not open its control store".                                                         | `packages/testing/src/harness/start-test-runtime.ts:239` |
| E8  | `ok`                | Every step passes.                                                             | The `TestRuntime` value, with its tenants, invoker, `fetch`, `drainJobs`, `advanceTo`, `rebuild`, `revoke` and `stop`. | `packages/testing/src/harness/start-test-runtime.ts:253` |

<!-- src: packages/testing/src/harness/start-test-runtime.ts:54-61, packages/testing/src/harness/start-test-runtime.ts:62-64, packages/testing/src/harness/start-test-runtime.ts:193-199, packages/testing/src/harness/start-test-runtime.ts:200-203, packages/testing/src/harness/start-test-runtime.ts:215-219, packages/testing/src/harness/start-test-runtime.ts:234-240, packages/testing/src/harness/start-test-runtime.ts:253-309, packages/testing/test/slice-1.test.ts:53 -->

## Steps

- **S1** The check reads the registry problems of the app; any with severity error refuses the start.
- **S2** `join` attaches to a database that another runtime created, so it needs `external`.
- **S3** The runtime starts on an external factory when `external` is set, a PGlite adapter for `adapter: 'pglite'`, or the in-memory adapter; a given adapter object is used as it is.
- **S4** The runtime must give `control.apiUsage`, which the test runtime flushes to count requests.
- **S5** When `host` is set, the runtime must have an HTTP host.
- **S6** The backend is created, or joined when `join` is set. Each tenant is created, or joined with the id `join` names, and pinned when `tenantApiVersions` names it.
- **S7** The harness checks that the placement of the app opened.
- **S8** The harness checks that the control store opened.
- **S9** The key service is built over the scope keys of the control store. A control store with no scope keys throws an `Error` "the control store has no scope keys" when a key is first needed, not at the start.

<!-- src: packages/testing/src/harness/start-test-runtime.ts:54-61, packages/testing/src/harness/start-test-runtime.ts:62-64, packages/testing/src/harness/start-test-runtime.ts:98-134, packages/testing/src/harness/start-test-runtime.ts:193-203, packages/testing/src/harness/start-test-runtime.ts:205-231, packages/testing/src/harness/start-test-runtime.ts:234-252 -->

## Settings and limits

- `tenants`: setting, list of names, default `['acme', 'globex']`; the tenants the runtime creates.
- `adapter`: setting, `memory`, `pglite` or an adapter object, default `memory`; where the app's rows are kept.
- `clock`: setting, default the system clock; the time source of the runtime.

<!-- src: packages/testing/src/harness/test-runtime-options.ts:15-93, packages/testing/src/harness/start-test-runtime.ts:65-66, packages/testing/src/harness/start-test-runtime.ts:99 -->

## Where to go next

- [Create a local client](create-a-local-client.md): a client for the started runtime, as one tenant and one principal.
- [Resolve a test secret](resolve-a-test-secret.md): the master key the runtime asks for.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
