# Check source readiness

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a fetcher takes jobs from a namespace, it asks whether the namespace has the framework tables; a source that is behind takes no jobs.

<!-- src: packages/core/src/worker/source-readiness.ts:12-102, packages/core/src/worker/framework-ready.ts:13-20 -->

Reached from: [Take and run a job batch](take-and-run-a-job-batch.md), [Drive the workers with a probe](drive-the-workers-with-a-probe.md).

A source is one namespace with its storage handle and registry. The framework tables come from step `0002` of the migration track `keelwerk.framework`.

## Diagram

```mermaid
flowchart TD
  START(["A fetcher asks if a source is ready"])
  S1{"Source is ready already?"}
  S2{"Check under way, no wake since?"}
  S3["Wait for the check under way"]
  S4{"That check answered ready?"}
  S5{"Last check too recent to repeat?"}
  S6["Read the framework track"]
  S7{"Track could be read?"}
  S8{"No SQL, or step 0002 recorded?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S5
  S3 --> S4
  S4 -->|"yes"| E1
  S4 -->|"no"| E2
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 -->|"yes"| E1
  S8 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The source was ready, or its adapter keeps no SQL framework track, or its history records step `0002`. | The answer is true: the fetcher may take jobs from the source. A ready source stays ready. | [framework-ready.test.ts](../../packages/core/src/worker/framework-ready.test.ts): "step 0002 of the framework track makes a SQL namespace ready"; [framework-ready.test.ts](../../packages/core/src/worker/framework-ready.test.ts): "an adapter without SQL keeps no framework track and is ready" |
| E2 | `continues` | The check under way, which this sweep waited for, did not find the source ready. | The answer is false: the fetcher skips the source in this sweep. | [source-readiness.test.ts](../../packages/core/src/worker/source-readiness.test.ts): "sweeps that ask while the check is under way wait for it and share it" |
| E3 | `continues` | The last check was too recent and no explicit wake came since. | The answer is false and nothing is read: the fetcher skips the source. | none |
| E4 | `continues` | The check cannot read the track, for example when the database is away. | The answer is false. A warning is logged and the next check waits by the background retry policy. | [source-readiness.test.ts](../../packages/core/src/worker/source-readiness.test.ts): "a check that cannot read the track is asked again after the pause of the policy, not after a minute" |
| E5 | `continues` | The track was read and step `0002` of `keelwerk.framework` is missing. | The answer is false. One warning names the namespace and says what waits for `keelwerk db apply`. | [source-readiness.test.ts](../../packages/core/src/worker/source-readiness.test.ts): "a source that is behind is warned about once, naming what waits"; [framework-ready.test.ts](../../packages/core/src/worker/framework-ready.test.ts): "step 0001 only, another track named 0002, or no history is behind" |

<!-- src: packages/core/src/worker/source-readiness.ts:59-102, packages/core/src/worker/framework-ready.ts:13-20, packages/core/src/worker/framework-ready.test.ts:37, packages/core/src/worker/framework-ready.test.ts:48, packages/core/src/worker/framework-ready.test.ts:56, packages/core/src/worker/source-readiness.test.ts:25, packages/core/src/worker/source-readiness.test.ts:34, packages/core/src/worker/source-readiness.test.ts:87 -->

## Steps

- **S1** A source that was found ready stays ready; no check turns it back.
- **S2** Each fetcher sweep asks. A sweep that asks while a check is under way waits for it, unless an explicit wake came after the check began: that sweep checks afresh.
- **S3** Waiting shares one check among the fetchers, so none skips its first sweep on a source that is about to turn out ready.
- **S4** The shared answer is the answer of the check under way, true or false.
- **S5** A source that is behind is checked again at an explicit wake, and otherwise at most once per minute of clock time. After a failed read the pause follows `backgroundRetryMs`.
- **S6** `frameworkReady` asks the adapter for the history of the namespace's migrations.
- **S7** A read that throws counts as a failure and doubles the next pause up to the policy's ceiling. A read that works starts the failures again.
- **S8** An adapter whose SQL capability is `false`, as the in-memory one, is ready. A handle that says nothing about its capabilities is read like a SQL one, so the check fails closed.

<!-- src: packages/core/src/worker/source-readiness.ts:12-102, packages/core/src/worker/framework-ready.ts:13-20, packages/core/src/runtime/background-retry-ms.ts:1-20 -->

## Settings and limits

- A source that is behind is checked at most once per `60` seconds of clock time, unless a wake asks sooner.
- After a failed read the pause starts at about `1` second, doubles with each failure in a row, and stays at or below about `10` seconds, each with a jitter of 20 percent.
- The warning for a source that is behind is logged once.

<!-- src: packages/core/src/worker/source-readiness.ts:7, packages/core/src/runtime/background-retry-ms.ts:1-20, packages/core/src/worker/source-readiness.ts:92-98 -->

## Where to go next

- [Take and run a job batch](take-and-run-a-job-batch.md): the sweep that asks for readiness.
- [Drive the workers with a probe](drive-the-workers-with-a-probe.md): the explicit wake that rechecks every source.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
