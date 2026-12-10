# Run a schedule pass

<!-- page: template=flow-page/1 head=a1eff492 -->

For one namespace, a pass seeds rows, reads the schedule rows that are due, and hands them to their backends in bounded, rotating turns.

<!-- src: packages/core/src/schedules/run-schedule-pass.ts:62-220 -->

Reached from: [Fire a schedule](fire-a-schedule.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The ticker runs a pass for a namespace"])
  S1[["Seed schedule rows"]]
  S2{"Due read succeeds?"}
  S3{"Schedule is known to this build?"}
  S4{"Scope read ends without abort?"}
  S5{"Scope is gone or elsewhere?"}
  S6{"Scope is active?"}
  S7["Group ticks by free backend and rotate"]
  S8[["Enqueue a schedule tick"]]
  S9["Defer, remove or hold rows"]
  S10{"Work left over?"}
  E1(["E1: passed through"])
  E2(["E2: passed through"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| S9
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"yes"| S9
  S5 -->|"no"| S6
  S6 -->|"no"| S9
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 -->|"no"| E3
  S10 -->|"yes"| E4
  click S1 href "seed-schedule-rows.md"
  click S8 href "enqueue-a-schedule-tick.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4 neutral
  class E1,E2 err
  class S1,S8 link
```

Links in the diagram: [Seed schedule rows](seed-schedule-rows.md), [Enqueue a schedule tick](enqueue-a-schedule-tick.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The read of the due rows fails. | No HTTP answer. The pass rejects; the ticker logs it and pauses the namespace. | `packages/core/src/schedules/run-schedule-pass.ts:93` |
| E2 | `passed through` | The stop cuts a scope read short. | No HTTP answer. The pass rejects with the abort reason and logs no unreadable scope. | [run-schedule-pass-abandon.test.ts](../../packages/core/src/schedules/run-schedule-pass-abandon.test.ts): "a pass whose directory read is cut by the stop rejects and logs no unreadable scope" |
| E3 | `continues` | Every due row was dispatched or deferred. | No HTTP answer. The pass ends with no work left. | [run-schedule-pass.test.ts](../../packages/core/src/schedules/run-schedule-pass.test.ts): "the pass reports remaining work until every due row was dispatched, also after a short read past the cursor" |
| E4 | `continues` | A bound cut the pass: the due window, `perBackend`, a free slot, the seed bound or a backend budget. | No HTTP answer. The pass reports remaining work, so the ticker runs another pass. | [run-schedule-pass.test.ts](../../packages/core/src/schedules/run-schedule-pass.test.ts): "the pass reports remaining work until every due row was dispatched, also after a short read past the cursor" |

<!-- src: packages/core/src/schedules/run-schedule-pass.ts:78-89, packages/core/src/schedules/schedule-ticker.ts:107-113, packages/core/src/schedules/run-schedule-pass.ts:125-137, packages/core/src/schedules/run-schedule-pass.ts:166-219, packages/core/src/schedules/run-schedule-pass-abandon.test.ts:16, packages/core/src/schedules/run-schedule-pass.test.ts:36, packages/core/src/schedules/run-schedule-pass.ts:93 -->

## Steps

- **S1** Seeding opens a bounded number of scopes and runs first in every pass.
- **S2** The due read takes `dueLimit` plus the held rows, in the namespace's own read-only unit, cut by the abort signal. A short read past the cursor is read once more from the start.
- **S3** A row whose schedule this build does not know is claimed `staleMs` ahead with no job and logged. A row held in memory is skipped until its hold ends.
- **S4** A scope read that fails for another reason is logged and the row stays due.
- **S5** A scope that is gone is removed. A scope that belongs to another level, app or namespace is claimed `staleMs` ahead.
- **S6** A suspended backend or tenant is deferred to the next grid tick after the clock reading.
- **S7** Due ticks group by backend; a backend that is busy is skipped. Backends rotate from an offset so each gets a turn, and each takes at most `perBackend` ticks and a free slot.
- **S8** Each backend task runs its ticks; a failing backend does not delay another.
- **S9** The deferrals and removals are written in one namespace unit. A failure holds those rows in memory for `retryMs` and logs it; a removed row is seeded again if its scope exists.
- **S10** Work is left over when any bound cut the pass.

<!-- src: packages/core/src/schedules/run-schedule-pass.ts:76, packages/core/src/schedules/run-schedule-pass.ts:77-102, packages/core/src/schedules/run-schedule-pass.ts:106-123, packages/core/src/schedules/run-schedule-pass.ts:125-137, packages/core/src/schedules/run-schedule-pass.ts:138-156, packages/core/src/schedules/run-schedule-pass.ts:157-160, packages/core/src/schedules/run-schedule-pass.ts:161-204, packages/core/src/schedules/defer-schedule-rows.ts:26-70, packages/core/src/schedules/run-schedule-pass.ts:219 -->

## Settings and limits

- `dueLimit`: ticker limit, default `500`; due rows read per namespace and pass.
- `perBackend`: ticker limit, default `100`; ticks one backend gets per pass.
- `concurrency`: ticker limit, default `8`; backends ticking at once per namespace.
- `staleMs`: ticker limit, default `3600000`; a stale row is looked at again after this.
- `retryMs`: ticker limit, default `60000`; a held or failed row is tried again after this.

<!-- src: packages/core/src/schedules/default-schedule-limits.ts:6-8, packages/core/src/schedules/default-schedule-limits.ts:11-12 -->

## Where to go next

- [Seed schedule rows](seed-schedule-rows.md): how the rows come to exist.
- [Enqueue a schedule tick](enqueue-a-schedule-tick.md): what one backend does with its ticks.
- [Fire a schedule](fire-a-schedule.md): how passes start.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
