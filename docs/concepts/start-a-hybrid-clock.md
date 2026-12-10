# Start a hybrid clock

<!-- page: template=flow-page/1 head=a1eff492 -->

A process draws its node id from random bytes and creates the clock that stamps every event it writes.

<!-- src: packages/core/src/clock/server-node-id.ts:7-17, packages/core/src/clock/hybrid-clock.ts:20-26, packages/core/src/runtime/connect-phase.ts:117-118 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Start and stop the runtime](start-and-stop-the-runtime.md).

## Diagram

```mermaid
flowchart TD
  START(["A process makes its clock"])
  S1{"At least 7 random bytes?"}
  S2["Draw the node id from 50 bits"]
  S3{"The node id is not empty?"}
  S4["Create the clock with no reading"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | Fewer than 7 random bytes are given. | A `RangeError`: "A server node id needs at least 7 random bytes." | [server-node-id.test.ts](../../packages/core/src/clock/server-node-id.test.ts): "ignores bits beyond the 50th and needs 7 bytes" |
| E2 | `refused at set-up` | A clock is made with an empty node id. | A `RangeError`: "A clock needs a node id." | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "refuses malformed input" |
| E3 | `continues` | The node id is not empty. | No answer is sent; the clock holds the node id, and its first tick gives counter 0. | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "formats 12 hex digits of milliseconds, 4 of counter, a hyphen and the node id" |

<!-- src: packages/core/src/clock/server-node-id.ts:8, packages/core/src/clock/server-node-id.test.ts:13, packages/core/src/clock/hybrid-clock.ts:21-23, packages/core/src/clock/hybrid-clock.test.ts:46, packages/core/src/clock/hybrid-clock.ts:24-27, packages/core/src/clock/hybrid-clock.test.ts:9 -->

## Steps

- **S1** The runtime draws 8 random bytes for each process. Only the first 7 bytes are read.
- **S2** The node id is `s` and ten lower-case Crockford base32 characters, one for each 5 of the first 50 bits.
- **S3** The clock needs a node id that is not empty.
- **S4** The clock starts with milliseconds 0 and a counter below 0, so the first tick gives counter 0.

<!-- src: packages/core/src/runtime/connect-phase.ts:117-118, packages/core/src/clock/server-node-id.ts:3-17, packages/core/src/clock/hybrid-clock.ts:21-27 -->

## Settings and limits

- A node id needs at least `7` random bytes; the node id has `11` characters.

<!-- src: packages/core/src/clock/server-node-id.ts:8-16 -->

## Where to go next

- [Tick the hybrid clock](tick-the-hybrid-clock.md): the reading for each write.
- [Receive a clock value](receive-a-clock-value.md): the clock moves past a value it reads.
- [Start and stop the runtime](start-and-stop-the-runtime.md): the start that makes the clock.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
