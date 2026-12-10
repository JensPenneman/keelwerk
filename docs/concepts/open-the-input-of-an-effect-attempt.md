# Open the input of an effect attempt

<!-- page: template=flow-page/1 head=a1eff492 -->

The begin unit opens the sealed members of the effect's stored input, checks the lease and writes the start record of the attempt.

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:113-175, packages/core/src/effects/open-effect-input.ts:21-52 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Begin an effect attempt](begin-an-effect-attempt.md).

This part follows [Begin an effect attempt](begin-an-effect-attempt.md). The executor runs on [Perform an effect executor](perform-an-effect-executor.md).

## Diagram

```mermaid
flowchart TD
  START(["An attempt passed the row checks"])
  S1["Open the personal members of the input"]
  S2{"A member sealed for another effect?"}
  S3{"A member's key destroyed?"}
  S4{"Opened input fits the effect fields?"}
  S5{"Job lease still held?"}
  S6["Write the start record"]
  E1(["E1: failed"])
  E2(["E2: failed"])
  E3(["E3: failed"])
  E4(["E4: core.job_lease_lost 503"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `failed` | A personal member is sealed for another effect. | No HTTP answer. The effect settles `failed` with `core.forbidden`. The failure is no erasure: no log line, no count. | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "an envelope sealed for another effect fails core.forbidden and is no erasure: no line, no count" |
| E2 | `failed` | The key of a personal member is destroyed. | No HTTP answer. The effect settles `failed` with `core.key_destroyed`. After the commit, one info line and one count for the queue. | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "a destroyed key settles core.key_destroyed, with one info line and one count for the queue"; "a destroyed key ends the effect before its input is decoded: key_destroyed, not internal" |
| E3 | `failed` | The opened input does not fit the fields of the effect. | No HTTP answer. The effect settles `failed` with `core.internal`, with no info line. | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "an input that does not fit its fields ends failed with the internal error: no line, no count" |
| E4 | `core.job_lease_lost` | No live lease remains for the job's attempt. | No HTTP answer. The begin rejects with 503 `core.job_lease_lost`, and the unit rolls back. | none |
| E5 | `continues` | Every member opens and fits, and the lease is live. | No HTTP answer. The input is handed to [Perform an effect executor](perform-an-effect-executor.md). | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "an input that fits its fields runs the executor with the decoded members" |

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:113-175, packages/core/src/effects/open-effect-input.ts:21-52, packages/core/src/errors/core-error-codes.ts:101, packages/core/src/errors/core-error-codes.ts:148-151, packages/core/src/executors/begin-effect-attempt.test.ts:145, packages/core/src/executors/begin-effect-attempt.test.ts:170, packages/core/src/executors/begin-effect-attempt.test.ts:184, packages/core/src/executors/begin-effect-attempt.test.ts:198, packages/core/src/executors/begin-effect-attempt.test.ts:208 -->

## Steps

- **S1** A member of the input that the effect marks personal is stored as a sealed envelope under its data subject's key. Secret members come back as references, not as plain text.
- **S2** The envelope is bound to the effect id and the member name. An envelope that does not open under that binding is an integrity failure, not an erasure.
- **S3** A destroyed key means the data subject was erased. The effect ends `failed` and never stays `requested`.
- **S4** The input is decoded against the fields of the effect.
- **S5** The lease is renewed for three times the heartbeat of the job, 10 seconds by default. A renewal that finds no live lease stops the begin.
- **S6** The start record carries only the worker, the build, the attempt number and the start time. The attempt number that began is the highest one seen. An earlier record marks nothing in it and only sets the attempt's earlier flag used by the outcome judgement.

<!-- src: packages/core/src/effects/open-effect-input.ts:21-52, packages/core/src/executors/begin-effect-attempt.ts:122-175, packages/core/src/worker/default-heartbeat-seconds.ts:2 -->

## Settings and limits

- The lease is renewed for 3 times the heartbeat of the job; the heartbeat is `heartbeatSeconds` of the job, default `10` seconds.

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:149-151, packages/core/src/worker/default-heartbeat-seconds.ts:2 -->

## Where to go next

- [Perform an effect executor](perform-an-effect-executor.md): the executor call.
- [Seal effect input and output](seal-effect-input-and-output.md): how the input was sealed.
- [Settle an effect](settle-an-effect.md): how a failed begin settles the effect.
- [Begin an effect attempt](begin-an-effect-attempt.md): the checks before the input.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
