# Seed schedule rows

<!-- page: template=flow-page/1 head=a1eff492 -->

Each pass opens a bounded number of scopes and writes a first schedule row for every scope that lacks one, so each scope ticks from the next grid point.

<!-- src: packages/core/src/schedules/seed-schedules.ts:30-82, packages/core/src/schedules/fan-out-tenants.ts:44-52 -->

Reached from: [Run a schedule pass](run-a-schedule-pass.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A pass starts with seeding"])
  S1{"A fan-out is in progress?"}
  S2{"Reseed time reached?"}
  S3["Start the fan-out over every schedule"]
  S4{"Seed bound reached for this pass?"}
  S5{"Fan-out gives a scope?"}
  S6{"Row is already seeded?"}
  S7{"Row written without a stop?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: passed through"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"no more"| E3
  S5 -->|"aborted by the stop"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| S4
  S6 -->|"no"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
  class E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | No fan-out runs and the reseed time has not come. | No HTTP answer. Seeding does nothing; the pass goes on to the due read. | `packages/core/src/schedules/seed-schedules.ts:40` |
| E2 | `continues` | The pass opened `seedPerPass` scopes, or examined ten times that. | No HTTP answer. The pass marks work left over, and the next pass resumes the fan-out. | [run-schedule-pass.test.ts](../../packages/core/src/schedules/run-schedule-pass.test.ts): "seeding stops at seedPerPass and resumes" |
| E3 | `continues` | The fan-out has no scope left. | No HTTP answer. The fan-out ends and the next one starts after `reseedMs`. | `packages/core/src/schedules/seed-schedules.ts:55-59` |
| E4 | `passed through` | The stop abandons a fan-out read or a row write. | No HTTP answer. The pass rejects with the abort reason and logs no failed fan-out or seed. | [run-schedule-pass-abandon.test.ts](../../packages/core/src/schedules/run-schedule-pass-abandon.test.ts): "a seeding cut by the stop rejects and logs neither a failed fan-out nor a failed seed"; "a seed whose unit is cut by the stop rejects and logs no failed seed" |

<!-- src: packages/core/src/schedules/seed-schedules.ts:38-44, packages/core/src/schedules/seed-schedules.ts:43-45, packages/core/src/schedules/seed-schedules.ts:55-59, packages/core/src/schedules/seed-schedules.ts:47-54, packages/core/src/schedules/seed-schedules.ts:72-74, packages/core/src/schedules/seed-schedules.ts:81, packages/core/src/schedules/run-schedule-pass.test.ts:161, packages/core/src/schedules/run-schedule-pass-abandon.test.ts:36, packages/core/src/schedules/run-schedule-pass-abandon.test.ts:52, packages/core/src/schedules/seed-schedules.ts:40 -->

## Steps

- **S1** The fan-out is a generator over every schedule of the registry and the scopes each one ticks in.
- **S2** After a fan-out ends, the next one waits `reseedMs` of the runtime clock.
- **S3** An entry with scope `backend` yields its backends. An entry with scope `each-tenant` yields the tenants of each backend, read page by page, and the backends of a page take turns so a large backend does not come first.
- **S4** At most `seedPerPass` rows are opened in a pass, and at most ten times that many scopes are examined.
- **S5** A fan-out that fails for another reason is logged and starts again only after `reseedMs`, not in the next pass.
- **S6** A scope already seeded in this process is skipped and not counted.
- **S7** The unit upserts the row with the first grid point after the clock reading. A row that cannot be written is logged and the next fan-out tries again.

<!-- src: packages/core/src/schedules/seed-schedules.ts:10-28, packages/core/src/schedules/seed-schedules.ts:55-59, packages/core/src/schedules/fan-out-tenants.ts:44-52, packages/core/src/schedules/fan-out-tenants.ts:75-110, packages/core/src/schedules/seed-schedules.ts:43-45, packages/core/src/schedules/seed-schedules.ts:47-54, packages/core/src/schedules/seed-schedules.ts:61-62, packages/core/src/schedules/seed-schedules.ts:64-78 -->

## Settings and limits

- `seedPerPass`: ticker limit, default `200`; scope units the seeding opens per pass.
- `reseedMs`: ticker limit, default `60000`; runtime-clock time between full fan-outs.
- `pageSize`: ticker limit, default `100`; control rows per page in the fan-out.

<!-- src: packages/core/src/schedules/default-schedule-limits.ts:9-10, packages/core/src/schedules/default-schedule-limits.ts:13 -->

## Where to go next

- [Run a schedule pass](run-a-schedule-pass.md): the pass that seeds first.
- [Enqueue a schedule tick](enqueue-a-schedule-tick.md): what a seeded row leads to.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
