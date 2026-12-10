# Fetch from an executor

<!-- page: template=flow-page/1 head=a1eff492 -->

An executor reaches an outside address through `egress.fetch`; keelwerk checks every address the name resolves to and pins the connection to the first one.

<!-- src: packages/core/src/executors/executor-egress.ts:20-28, packages/core/src/executors/executor-egress.ts:43-98 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform an effect executor](perform-an-effect-executor.md).

## Diagram

```mermaid
flowchart TD
  START(["An executor calls egress.fetch"])
  S1{"The attempt is still running?"}
  S2{"The address is a URL?"}
  S3{"The scheme is http or https?"}
  S4{"The host resolves to an address?"}
  S5{"Any address special and not allowed?"}
  S6["Send to the first checked address"]
  S7{"The request connects and reads?"}
  S8{"The body is within 1 MiB?"}
  E1(["E1: passed through"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: core.unavailable 503"])
  E7(["E7: core.unsupported 422"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E8 neutral
  class E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The attempt has ended, or the job's signal has aborted, before the request starts. | The executor's `fetch` rejects with the signal's reason. No request starts. | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "no request starts once the attempt has ended" |
| E2 | `core.validation` | The address is not a URL. | 422: "The egress address is not a URL." | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "refuses an address that is not http or https, and an address that is no URL" |
| E3 | `core.validation` | The scheme is not `http` or `https`. | 422: "Egress takes http and https addresses only." | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "refuses an address that is not http or https, and an address that is no URL" |
| E4 | `core.unavailable` | The lookup returns no address. | 503: "The host did not resolve." The log holds the warning `egress failed`. | `packages/core/src/executors/executor-egress.ts:62-66` |
| E5 | `core.forbidden` | Any address of the host is special-purpose and outside the allow list. | 403: "The destination is a special-purpose address." No request starts. | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "refuses a name that resolves to a private address, and one with any private address among its records" |
| E6 | `core.unavailable` | The connection or the read of the answer fails. | 503: "The request failed." It carries no part of the URL. | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "a network failure is unavailable and carries no part of the address" |
| E7 | `core.unsupported` | The answer body is larger than 1 MiB. | 422: "The answer is larger than 1 MiB." The connection is destroyed. | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "an answer larger than 1 MiB is unsupported" |
| E8 | `continues` | The answer arrives within the limit. | `{ status, text() }` to the executor; the log line `egress` names the effect, method, host and status. | [executor-egress.test.ts](../../packages/core/src/executors/executor-egress.test.ts): "an allowed block admits a local server; the answer is { status, text() } and the log line names the effect and host, never the path or query" |

<!-- src: packages/core/src/executors/executor-egress.ts:44-66, packages/core/src/executors/executor-egress.ts:75-84, packages/core/src/executors/send-egress-request.ts:16-19, packages/core/src/executors/send-egress-request.ts:85-87, packages/core/src/executors/executor-egress.ts:91-93, packages/core/src/executors/executor-egress.test.ts:214, packages/core/src/executors/executor-egress.test.ts:101, packages/core/src/executors/executor-egress.test.ts:90, packages/core/src/executors/executor-egress.test.ts:150, packages/core/src/executors/executor-egress.test.ts:144, packages/core/src/executors/executor-egress.test.ts:108 -->

## Steps

- **S1** The request is also bound to the attempt's signal. A request that passes no signal of its own is aborted with the attempt; the executor's own signal still aborts it.
- **S4** A host that is an IP address is not looked up. A name is resolved to all its addresses, so a second record cannot rebind it. The host goes on the span.
- **S5** The special-purpose tables of RFC 6890 cover unspecified, loopback, private, shared, link-local, documentation, benchmarking, multicast and reserved ranges. An IPv6 address that embeds IPv4 addresses is judged, and allowed, as each of them.
- **S6** The connection goes to the first checked address whatever the name resolves to afterwards. No environment proxy is used, no redirect is followed and no connection is kept alive.
- **S7** An abort during the request rejects with the abort error. A failure logs `egress failed` with the effect, method and host, never the path or query.

<!-- src: packages/core/src/executors/executor-egress.ts:44-90, packages/core/src/executors/special-purpose-block-list.ts:3-37, packages/core/src/executors/is-special-purpose-address.ts:3-11, packages/core/src/executors/send-egress-request.ts:30-38, packages/core/src/executors/send-egress-request.ts:49-60, packages/core/src/executors/send-egress-request.ts:85-87 -->

## Settings and limits

- `egress.allow`: a list of CIDR blocks or single addresses of the work process; each is exempt from the special-purpose refusal. Absent: every special-purpose address is refused. An entry that is no address or block fails with `core.validation` when the egress is built.
- At most 1 MiB of answer body; an attempt reads no more.

<!-- src: packages/core/src/executors/egress-policy.ts:1-8, packages/core/src/executors/egress-allow-list.ts:10-26, packages/core/src/executors/send-egress-request.ts:7-8 -->

## Where to go next

- [Perform an effect executor](perform-an-effect-executor.md): the context that holds this `egress`.
- [Reveal a secret in an executor](reveal-a-secret-in-an-executor.md): the secret an executor may send.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
