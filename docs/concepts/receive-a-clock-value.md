# Receive a clock value

<!-- page: template=flow-page/1 head=a1eff492 -->

The clock moves past a clock value read from a stored row, so the next reading is greater than it.

<!-- src: packages/core/src/clock/hybrid-clock.ts:15-16, packages/core/src/clock/hybrid-clock.ts:47-61, packages/core/src/write-path/drafts-to-events.ts:187-189 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Tick the hybrid clock](tick-the-hybrid-clock.md).

## Diagram

```mermaid
flowchart TD
  START(["A write reads the last clock value"])
  S1{"The value fits the clock pattern?"}
  S2{"The value is ahead of the clock?"}
  S3["Take its milliseconds and counter"]
  E1(["E1: refused at set-up"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| E3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | The value is not 12 hex digits, 4 hex digits, a hyphen and a node id. | A `RangeError`: `"<value>" is not a hybrid logical clock value.` | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "refuses malformed input" |
| E2 | `continues` | The value has more milliseconds, or equal milliseconds and a higher counter. | No answer is sent; the clock takes the value, and the next tick is greater than it. | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "applies the receive rule: the next reading exceeds every clock seen" |
| E3 | `continues` | The value is not ahead of the clock. | No answer is sent; the clock is unchanged. | [hybrid-clock.test.ts](../../packages/core/src/clock/hybrid-clock.test.ts): "applies the receive rule: the next reading exceeds every clock seen" |

<!-- src: packages/core/src/clock/hybrid-clock.ts:5, packages/core/src/clock/hybrid-clock.ts:48-51, packages/core/src/clock/hybrid-clock.test.ts:46, packages/core/src/clock/hybrid-clock.ts:52-60, packages/core/src/clock/hybrid-clock.test.ts:34 -->

## Steps

- **S1** The pattern is 12 lower-case hex digits, 4 lower-case hex digits, a hyphen and a node id of one character or more.
- **S2** Only the milliseconds and the counter are compared; the node id of the value is not kept.
- **S3** The clock adopts the milliseconds and the counter of the value.

<!-- src: packages/core/src/clock/hybrid-clock.ts:5, packages/core/src/clock/hybrid-clock.ts:52-59 -->

The write path calls this for the `kwLastHlc` of a stored row before it ticks for an update.

<!-- src: packages/core/src/write-path/drafts-to-events.ts:187-189 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/clock/hybrid-clock.ts:47-61 -->

## Where to go next

- [Tick the hybrid clock](tick-the-hybrid-clock.md): the reading that follows.
- [Start a hybrid clock](start-a-hybrid-clock.md): the node id and the first reading.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): the writes that read a clock value.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
