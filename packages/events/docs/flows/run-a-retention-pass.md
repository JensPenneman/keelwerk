# Run a retention pass

<!-- page: template=flow-page/1 head=a1eff492 -->

The retention worker takes the retention lease, visits every scope served here and records a run for each scope that removed something or failed.

<!-- src: packages/events/src/retention/create-retention.ts:146-233 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A scheduled pass or pass() starts"])
  S1{"Scheduled and outside the window?"}
  S2{"Worker is stopping?"}
  S3{"Retention lease acquired?"}
  S4{"Another scope to visit?"}
  S5{"Window open and lease held?"}
  S6[["Retain one scope"]]
  S7{"Worker halted?"}
  S8["Log failures and record the run"]
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: left for next run"])
  E4(["E4: stopped at shutdown"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E4
  S2 -->|"no"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 --> S4
  click S6 href "retain-one-scope.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1,E3,E4 neutral
  class S6 link
```

Links in the diagram: [Retain one scope](retain-one-scope.md).

## Endings

| End | Result                | When                                                                                        | The caller receives                                                                                                                           | Proved by                                                                                                                                                                                                                                                                                                  |
| --- | --------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do`       | A scheduled pass starts outside the window, or another process holds the retention lease.   | No HTTP answer. Nothing is removed; for a lease held elsewhere an info line is logged and the run list is empty.                              | [retention-stop.test.ts](../../test/retention/retention-stop.test.ts): "passes outside the window do not run, pass() does"; [retention-pacing.test.ts](../../test/retention/retention-pacing.test.ts): "a process that does not get the lease runs no pass"                                                |
| E2  | `done`                | Every scope is visited.                                                                     | No HTTP answer. `pass()` answers the runs it recorded, an empty list when no scope removed anything; the lease is given back.                 | [retention-pacing.test.ts](../../test/retention/retention-pacing.test.ts): "a pass gives the lease back when it ends"                                                                                                                                                                                      |
| E3  | `left for next run`   | A scheduled pass sees its window close, or the pass loses its lease, before the next scope. | No HTTP answer. The scopes and buffers not reached wait for the next pass.                                                                    | [retention-pacing.test.ts](../../test/retention/retention-pacing.test.ts): "a scheduled pass ends when its window closes and starts no further batch"; [retention-pacing.test.ts](../../test/retention/retention-pacing.test.ts): "a long pass renews the lease between batches, and ends when it is lost" |
| E4  | `stopped at shutdown` | The worker stops or leaves service before or during the pass.                               | No HTTP answer. No unit begins; the lease is not renewed or released and runs out by itself. A scheduled pass logs nothing; `pass()` rejects. | [retention-stop.test.ts](../../test/retention/retention-stop.test.ts): "a worker that is stopping begins no unit, the renewal of its lease included"; [retention-stop.test.ts](../../test/retention/retention-stop.test.ts): "ends a unit held at the abort and visits no further scope"                   |

<!-- src: packages/events/src/retention/create-retention.ts:241-242, packages/events/src/retention/create-retention.ts:175-178, packages/events/src/retention/create-retention.ts:190-192, packages/events/src/retention/create-retention.ts:228-232, packages/events/src/retention/create-retention.ts:174, packages/events/src/retention/create-retention.ts:221, packages/events/src/retention/create-retention.ts:244-247, packages/events/test/retention/retention-stop.test.ts:66, packages/events/test/retention/retention-pacing.test.ts:162, packages/events/test/retention/retention-pacing.test.ts:130, packages/events/test/retention/retention-pacing.test.ts:176, packages/events/test/retention/retention-pacing.test.ts:185, packages/events/test/retention/retention-stop.test.ts:27, packages/events/test/retention/retention-stop.test.ts:102 -->

## Steps

- **S1** A scheduled pass runs inside the window, in UTC. Without a `window` every time is inside. `pass()` ignores the window.
- **S2** Once the worker stops, no unit begins, the renewal of the lease included.
- **S3** The pass runs on the lease `events.retention` in the control store, so one process runs a pass at a time.
- **S4** The scopes are the deployment, then each backend and each tenant of every other namespace, archived ones included.
- **S5** Before each scope, the pass checks the window (scheduled passes only) and renews the lease when it falls due.
- **S6** Each scope runs on its own page of the retention steps.
- **S7** A failed scope is logged as "the retention of a scope failed; the pass goes on", and the pass goes on to the next scope.
- **S8** Each failed buffer is logged first, then the run is recorded in the control store. A scope that failed outright records none.

<!-- src: packages/events/src/retention/create-retention.ts:137-144, packages/events/src/retention/create-retention.ts:174, packages/events/src/retention/create-retention.ts:162-178, packages/events/src/retention/retention-scopes.ts:14-50, packages/events/src/retention/create-retention.ts:180-188, packages/events/src/retention/create-retention.ts:195-205, packages/events/src/retention/create-retention.ts:206-226 -->

## Settings and limits

- `intervalMs`: setting, integer `1` to `9007199254740991`, default `3600000`; the time between two scheduled passes.
- `window`: setting, `start` and `end` as `HH:MM`, default none; scheduled passes run only inside it.
- `pageSize`: setting, integer `1` to `100000`, default `100`; the backends and tenants read per page.
- The lease lasts `300000` milliseconds and is renewed between batches.

<!-- src: packages/events/src/retention/create-retention.ts:18, packages/events/src/retention/create-retention.ts:78-91, packages/events/src/retention/create-retention.ts:101-110, packages/events/src/retention/create-retention.ts:23, packages/events/src/retention/retention-options.ts:3-21 -->

## Where to go next

- [Retain one scope](retain-one-scope.md): the buffers one scope purges.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
