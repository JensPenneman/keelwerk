# Handle an HTTP exchange

<!-- page: template=flow-page/1 head=a1eff492 -->

The http entry of the core reads a request body within a bound, decodes the action input, picks the call's signal, and maps the outcome to a status, a body and cookies.

<!-- src: packages/core/src/http/index.ts:1-18, packages/core/src/http/read-bounded-body.ts:3-34, packages/core/src/http/decode-action-input.ts:11-44 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Read the invoke request](read-the-invoke-request.md).

The entry is the package path `@keelwerk/core/http`. A transport, which is a module that takes calls from outside, calls these helpers in this order for each request.

## Diagram

```mermaid
flowchart TD
  START(["A transport serves a request"])
  S1{"Declared length over the bound?"}
  S2{"Body grows over the bound?"}
  S3{"Filter is within its bounds?"}
  S4{"Input matches the action's node?"}
  S5["Pick the invocation signal"]
  S6["Invoke the action"]
  S7{"The call failed?"}
  S8{"Failure is a taxonomy error?"}
  S9["Encode the output and apply the cookie hint"]
  E1(["E1: core.payload_too_large 413"])
  E2(["E2: core.payload_too_large 413"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.validation 422"])
  E5(["E5: passed through"])
  E6(["E6: core.internal 500"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> S7
  S7 -->|"yes"| S8
  S7 -->|"no"| S9
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  S9 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E7 ok
  class E1,E2,E3,E4,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.payload_too_large` | The `content-length` header is a finite number above `maxBodyBytes`. | 413: "The request body is larger than" the bound "bytes." No byte is read. | [read-bounded-body.test.ts](../../packages/core/src/http/read-bounded-body.test.ts): "refuses a declared length over the bound before any read" |
| E2 | `core.payload_too_large` | The streamed body passes `maxBodyBytes`. | 413 with the same message. The reader is cancelled at the first byte over. | [read-bounded-body.test.ts](../../packages/core/src/http/read-bounded-body.test.ts): "refuses streamed bytes one over the bound and cancels the reader" |
| E3 | `core.malformed_request` | A `filter` of a generated `query`, `queryChanges` or `watch` has more than 32 levels or more than 10 000 members. | 400 with an issue at the path of the level that went over. | [decode-action-input.test.ts](../../packages/core/src/http/decode-action-input.test.ts): "refuses 10 000 levels as a malformed request with the path of the level that went over"; "takes 32 levels and refuses 33" |
| E4 | `core.validation` | The wire input does not decode over the action's input node, or a filter operand is bad. | 422: "The input does not match the schema of the action.", with every issue at once. | [decode-action-input.test.ts](../../packages/core/src/http/decode-action-input.test.ts): "every bad operand and the issues of the other members come in one validation error" |
| E5 | `passed through` | The invoker reports an error of the taxonomy. | The status of its kind, such as 403 for `forbidden`, with the detail its audience may see. | none |
| E6 | `core.internal` | Any other failure is thrown, or an item of a stream cannot be encoded. | 500: "The request failed." The cause stays in the log. | none |
| E7 | `ok` | The call succeeds. | 200 with the output in its wire form; masked fields stay marked in `$masked`, and the cookie hint adds or clears a cookie. | [apply-cookie-hint.test.ts](../../packages/core/src/http/apply-cookie-hint.test.ts): "counts Max-Age from the given instant, not from the system clock" |

<!-- src: packages/core/src/http/read-bounded-body.ts:17-33, packages/core/src/api-versions/refuse-filter-limit.ts:9-16, packages/core/src/http/input-mismatch-error.ts:10-16, packages/core/src/http/as-keelwerk-error.ts:5-9, packages/core/src/http/apply-cookie-hint.ts:25-59, packages/core/src/http/read-bounded-body.test.ts:36, packages/core/src/http/read-bounded-body.test.ts:44, packages/core/src/http/decode-action-input.test.ts:137, packages/core/src/http/decode-action-input.test.ts:269, packages/core/src/http/decode-action-input.test.ts:276, packages/core/src/http/apply-cookie-hint.test.ts:11 -->

## Steps

- **S1** `readBoundedBody` checks the declared length before it reads. A header that is no number skips this check and the stream is counted instead.
- **S2** The bytes are counted as they arrive. A body of exactly the bound is accepted; a request without a body gives `undefined`.
- **S3** For a generated `query`, `queryChanges` or `watch`, the id operands of the `filter` are decoded. A filter is walked to 32 levels, and a dotted path counts each segment.
- **S4** `decodeActionInput` decodes the input once; a `void` input is returned as given. `isCommandId` tells whether a command id is a UUID of version 4 or 7, or a ULID.
- **S5** `signalOf` carries the action's `timeoutMs`. A command gets only that timeout, so a client that leaves does not stop it. A query gets the client's signal and the timeout, whichever comes first.
- **S6** The transport calls the invoker with the decoded input and the signal.
- **S7** The outcome is read: an error or a value.
- **S8** `asKeelwerkError` keeps an error of the taxonomy as it is and wraps any other failure as `core.internal`. `statusOfError` turns a kind into a status, and `audienceOf` picks `development`, `operator` or `public`.
- **S9** `keepMasked` keeps the `$masked` list beside the wire form. `applyCookieHint` acts only for a browser request under host-based tenant resolution: it sets or clears the session cookie and removes the named fields from the body.

<!-- src: packages/core/src/http/read-bounded-body.ts:9-34, packages/core/src/http/decode-action-input.ts:19-44, packages/core/src/http/decode-filter.ts:14-20, packages/core/src/http/is-command-id.ts:9-11, packages/core/src/http/signal-of.ts:7-14, packages/core/src/http/as-keelwerk-error.ts:5-9, packages/core/src/http/status-of-error.ts:10-40, packages/core/src/http/audience-of.ts:5-8, packages/core/src/http/keep-masked.ts:18-39, packages/core/src/http/apply-cookie-hint.ts:25-59 -->

A subscription answers frames instead of one body. `asksForEventStream` is true when `Accept` names `text/event-stream` with a quality above 0. `encodeFrames` encodes each item as `{ event }` or `{ event, state }` and passes a control frame unchanged. `closeCodeOfError` gives a WebSocket close code for an error kind, such as 4403 for `forbidden` and 1011 for `internal`. A challenge for every 401 is `wwwAuthenticateValue`, the value `Bearer`.

<!-- src: packages/core/src/http/asks-for-event-stream.ts:2-16, packages/core/src/http/encode-frame.ts:12-21, packages/core/src/http/encode-frames.ts:10-15, packages/core/src/http/close-code-of-error.ts:8-31, packages/core/src/http/www-authenticate-value.ts:2 -->

## Settings and limits

- `maxBodyBytes`: the bound the transport passes to `readBoundedBody`; a body over it is refused.
- At most `32` levels and `10 000` members in a decoded filter.

<!-- src: packages/core/src/http/read-bounded-body.ts:9-34, packages/core/src/http/decode-action-input.test.ts:269, packages/core/src/http/decode-action-input.test.ts:276, packages/core/src/http/decode-action-input.test.ts:288 -->

## Where to go next

- [Read the invoke request](read-the-invoke-request.md): the invoke protocol's own request parsing.
- [Shape and send the answer](shape-and-send-the-answer.md): the answer of a call.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
