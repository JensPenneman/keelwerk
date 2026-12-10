# Refresh the process state cache

<!-- page: template=flow-page/1 head=a1eff492 -->

A process folds its state from its event stream; a cache record lets the next fold start from the head, not from the first event.

<!-- src: packages/core/src/reactions/fold-process-state.ts:56-139, packages/core/src/reactions/refresh-process-state-cache.ts:16-51 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run a reaction chain](run-a-reaction-chain.md).

A process is a reaction that keeps its own state from the events it sees. Its state is the result of `evolve` applied to each event of its stream in order, from `initial`. The fold runs when the job of an asynchronous process reaction opens.

## Diagram

```mermaid
flowchart TD
  START(["A process reaction job opens"])
  S1{"Process declares evolve?"}
  S2{"Fold has a cache key?"}
  S3{"A cache record fits the stream head?"}
  S4["Fold the events after that point"]
  S5{"Every event declared by the process?"}
  S6{"At least 32 events folded, unit writable?"}
  S7{"State is plain JSON and can be sealed?"}
  S8["Replace the cache record"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4,E5 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The process reaction declares no `evolve`. | 500: the process has no evolve. The job fails. | [fold-process-state.test.ts](../../packages/core/src/reactions/fold-process-state.test.ts): "a process without evolve is internal" |
| E2 | `core.internal` | The stream holds an event that the process does not declare. | 500: the stream of the process holds an event it does not declare. | [fold-process-state.test.ts](../../packages/core/src/reactions/fold-process-state.test.ts): "an event the process does not declare is internal" |
| E3 | `continues` | Fewer than 32 events were folded, or the unit is read-only, or no cache key exists. | The folded process: stream, subject, `state`, `version` and last hash. No cache record is written. | [fold-process-state-cache.test.ts](../../packages/core/src/reactions/fold-process-state-cache.test.ts): "a fold under the refresh writes nothing; one at 32 writes once" |
| E4 | `continues` | 32 or more events were folded, but the state is no plain JSON or the subject's key cannot seal it. | The folded process as in E3. The cache record stays as it was. | [fold-process-state-cache.test.ts](../../packages/core/src/reactions/fold-process-state-cache.test.ts): "a state that is no plain JSON, a fold below 32 new events, a read-only unit and a fold without build write no cache" |
| E5 | `continues` | 32 or more events were folded and the state can be stored. | The folded process as in E3. The cache record holds the state at the head. | [fold-process-state-cache.test.ts](../../packages/core/src/reactions/fold-process-state-cache.test.ts): "an instance of 10,000 events writes its cache at the head, and the next fold reads one record and one page from that version" |

<!-- src: packages/core/src/reactions/fold-process-state.ts:64-139, packages/core/src/reactions/refresh-process-state-cache.ts:32-51, packages/core/src/reactions/fold-process-state.test.ts:75, packages/core/src/reactions/fold-process-state.test.ts:94, packages/core/src/reactions/fold-process-state-cache.test.ts:58, packages/core/src/reactions/fold-process-state-cache.test.ts:195, packages/core/src/reactions/fold-process-state-cache.test.ts:236 -->

## Steps

- **S1** `evolve` and `initial` define the fold. A process that lacks `evolve` cannot fold.
- **S2** The cache key is a SHA-256 digest of the build, the declared events, the text of `evolve`, `initial` and the process id. It is absent when the build is unknown, when `initial` is no plain JSON, or when `evolve` is a bound or native function.
- **S3** Up to 4 records are read and the one with the highest version and the same key is chosen. It is used only when the stream's event at its version has the same hash, and a record of the other form (sealed or plain) is not used. An unusable record folds exactly what no record folds.
- **S4** The events are read in pages of 500, opened and folded in order. A fold of more than 1000 events logs one warning and counts one long fold.
- **S5** The name of each event is checked against the events the process declares.
- **S6** The cache is refreshed after 32 or more folded events, in a unit that can write. Fewer events do not pay for a write.
- **S7** A process with `dataSubject: 'instanceKey'` stores its state sealed under the subject's key, bound to the event at the head. Any other process stores the JSON text.
- **S8** The old record of the instance is purged, then the new one is appended to the kernel's process state stream.

<!-- src: packages/core/src/reactions/fold-process-state.ts:14-21, packages/core/src/reactions/fold-process-state.ts:64-139, packages/core/src/reactions/process-state-from.ts:18-35, packages/core/src/reactions/read-process-state-cache.ts:7-28, packages/core/src/reactions/usable-process-state.ts:17-42, packages/core/src/reactions/refresh-process-state-cache.ts:32-51, packages/core/src/reactions/write-process-state-cache.ts:10-13, packages/core/src/reactions/fold-process-state-cache.test.ts:88, packages/core/src/reactions/fold-process-state-cache.test.ts:139 -->

## Settings and limits

- A cache record is written after at least `32` folded events.
- Events are read in pages of `500`.
- A fold of more than `1000` events logs one warning.
- At most `4` cache records are read for one instance.

<!-- src: packages/core/src/reactions/fold-process-state.ts:14-21, packages/core/src/reactions/read-process-state-cache.ts:7 -->

## Where to go next

- [Run a reaction chain](run-a-reaction-chain.md): reactions that run inside the unit.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
