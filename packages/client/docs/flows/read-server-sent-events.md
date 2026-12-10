# Read server-sent events

<!-- page: template=flow-page/1 head=a1eff492 -->

The body of an open event stream is cut into events; each known event becomes a frame, an error or an end for the subscription.

<!-- src: packages/client/src/sse/live-leg-events-of.ts:5-34, packages/client/src/sse/live-leg-event-of.ts:29-92 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md), [Subscribe over server-sent events](subscribe-over-server-sent-events.md).

## Diagram

```mermaid
flowchart TD
  START(["An event stream is open"])
  S1["Read the next event"]
  S2{"Body fails while read?"}
  S3{"Body has ended?"}
  S4{"Event is a notice?"}
  S5{"Event name is known?"}
  S6{"Data is JSON?"}
  S7{"Data has the shape of its name?"}
  S8["Hand the event to the subscription"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: ended"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| S1
  S4 -->|"no"| S5
  S5 -->|"no"| S1
  S5 -->|"yes"| S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E2,E5 neutral
  class E1,E3,E4 err
```

## Endings

| End | Result             | When                                                                                        | The caller receives                                                                               | Proved by                                                                                                                                                                     |
| --- | ------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The body breaks while it is read and the caller did not abort.                              | 503: "The connection to the server broke."; the subscription reopens from its last token.         | `packages/client/src/sse/open-sse-leg.ts:35-37`                                                                                                                               |
| E2  | `ended`            | The body ends.                                                                              | The events end; the subscription reopens unless it saw an `end` event with the reason `complete`. | [remote-subscribe.test.ts](../../test/live/remote-subscribe.test.ts): "resumes after a body cut in the middle of the stream: no loan is lost"                                 |
| E3  | `core.internal`    | The data of a `data`, `head`, `reset`, `gap`, `error` or `end` event is not JSON.           | 500: "The <name> event of the stream is not JSON."; the subscription ends.                        | [committed-wait-failures.test.ts](../../test/live/committed-wait-failures.test.ts): "a malformed event after a frame ends the subscription with core.internal after one open" |
| E4  | `core.internal`    | The data is JSON but lacks the members its event name needs.                                | 500: "The" event name "event of the stream is malformed."; the subscription ends.                 | `packages/client/src/sse/live-leg-event-of.ts:25-27`, `packages/client/src/sse/live-leg-event-of.ts:48`                                                                       |
| E5  | `continues`        | The event is a `data`, `head`, `reset`, `gap`, `error` or `end` event with the right shape. | No answer is sent; the subscription reads it as a frame, an error or an end.                      | [remote-subscribe.test.ts](../../test/live/remote-subscribe.test.ts): "yields head, then the loan that is created"                                                            |

<!-- src: packages/client/src/sse/open-sse-leg.ts:18-42, packages/client/src/sse/parse-event-stream.ts:71-93, packages/client/src/sse/live-leg-event-of.ts:15-27, packages/client/src/sse/live-leg-event-of.ts:36-88, packages/client/test/live/remote-subscribe.test.ts:108, packages/client/test/live/committed-wait-failures.test.ts:141, packages/client/test/live/remote-subscribe.test.ts:72 -->

## Steps

- **S1** The body is read as UTF-8 text. Line ends are LF, CR or CRLF; a leading byte order mark, comments, `retry` lines and blocks without data are skipped.
- **S2** A caller's own abort stays what it is; any other failure of the body is `core.unavailable`.
- **S3** A block the body ended in the middle of is dropped.
- **S4** The data text of a `notice` event goes to the notice callback and is not an event.
- **S5** The names `data`, `head`, `reset`, `gap`, `error` and `end` are known; `welcome` and any other name are skipped.
- **S6** Each event's data is parsed as JSON.
- **S7** `head` needs a `state`; `reset` a reason of `overflow`, `expired` or `resync`; `error` a `code` and a `kind`; `end` a reason of `complete`, `going_away`, `max_duration` or `version_retired`.
- **S8** The id of a `data` event becomes the state token of its frame, when it is not empty.

<!-- src: packages/client/src/sse/parse-event-stream.ts:18-93, packages/client/src/sse/open-sse-leg.ts:18-22, packages/client/src/sse/parse-event-stream.ts:89, packages/client/src/sse/live-leg-events-of.ts:20-23, packages/client/src/sse/live-leg-event-of.ts:7-13, packages/client/src/sse/live-leg-event-of.ts:36-88 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/client/src/sse/live-leg-events-of.ts:10-34 -->

## Where to go next

- [Subscribe to a stream](subscribe-to-a-stream.md): what the subscription does with frames, errors and ends.
- [Subscribe over server-sent events](subscribe-over-server-sent-events.md): how the connection opens.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
