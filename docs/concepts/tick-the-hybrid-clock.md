# Tick the hybrid clock

<!-- page: template=flow-page/1 head=a1eff492 -->

A write asks the process clock for a reading that is greater than every reading the clock produced or received.

<!-- src: packages/core/src/clock/hybrid-clock.ts:10-14, packages/core/src/clock/hybrid-clock.ts:28-46 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Start a hybrid clock](start-a-hybrid-clock.md).

## Diagram

```mermaid
flowchart TD
  START(["A write asks for a reading"])
  S1{"Wall time is an integer below 2 to the 48?"}
  S2{"Wall time is above the last reading?"}
  S3["Take the wall time, counter 0"]
  S4{"The counter is below 65535?"}
  S5["Add 1 to the counter"]
  S6["Move to the next millisecond, counter 0"]
  S7["Write the reading as text"]
  E1(["E1: refused at set-up"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> S7
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | The wall-clock milliseconds are negative, not an integer, or above 2 to the 48 minus 1. | A `RangeError`: "Wall-clock milliseconds must be an integer below 2^48." | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "refuses malformed input" |
| E2 | `continues` | The wall time is valid. | No answer is sent; the caller gets the reading `<12 hex digits><4 hex digits>-<node id>`. | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "formats 12 hex digits of milliseconds, 4 of counter, a hyphen and the node id"; [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "never moves back when the wall clock does" |

<!-- src: packages/core/src/clock/hybrid-clock.ts:29-35, packages/core/src/clock/hybrid-clock.test.ts:46, packages/core/src/clock/hybrid-clock.ts:36-45, packages/core/src/clock/hybrid-clock.test.ts:9, packages/core/src/clock/hybrid-clock.test.ts:16 -->

## Steps

- **S1** The wall time is a safe integer from 0 to 2 to the 48 minus 1.
- **S2** A wall time above the clock's milliseconds starts a new millisecond; one at or below it, such as after the wall clock stepped back, does not.
- **S3** The milliseconds take the wall time and the counter is 0.
- **S4** The counter holds 4 hex digits, so it reaches `65535` at most. A full counter within one millisecond moves to the next one.
- **S5** The counter adds 1 and the milliseconds stay.
- **S6** The milliseconds add 1 and the counter is 0, so the reading is still greater than the last one.
- **S7** The text is 12 hex digits of milliseconds, 4 of counter, a hyphen and the node id.

<!-- src: packages/core/src/clock/hybrid-clock.ts:3-4, packages/core/src/clock/hybrid-clock.ts:29-45, packages/core/src/clock/hybrid-clock.test.ts:16, packages/core/src/clock/hybrid-clock.test.ts:24 -->

## Settings and limits

- Wall time: an integer from `0` to `2^48 - 1` milliseconds.
- Counter: at most `65535` readings in one millisecond before the clock moves to the next.

<!-- src: packages/core/src/clock/hybrid-clock.ts:3-4 -->

## Where to go next

- [Receive a clock value](receive-a-clock-value.md): the clock moves past a value it reads.
- [Start a hybrid clock](start-a-hybrid-clock.md): the node id and the first reading.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): the writes that take a reading.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
