# Redeem a ticket

<!-- page: template=flow-page/1 head=a1eff492 -->

A stream ticket presented with a request opens one stream for the principal the ticket was issued to.

<!-- src: packages/live/src/tickets/ticket-resolver-fill.ts:9-23, packages/live/src/tickets/ticket-resolver-fill.ts:24-30, packages/live/src/tickets/ticket-resolver-fill.ts:62 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A carrier presents a stream ticket"])
  S1{"Ticket given?"}
  S2{"Scope is the deployment?"}
  S3{"Ticket parses with the live prefix?"}
  S4{"A stored ticket has its public id?"}
  S5{"Ticket valid, unspent and bound to this stream?"}
  S6["Redeem the stored principal"]
  E1(["E1: passed on"])
  E2(["E2: core.ticket_invalid 401"])
  E3(["E3: core.ticket_invalid 401"])
  E4(["E4: core.ticket_invalid 401"])
  E5(["E5: core.ticket_invalid 401"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E6 neutral
  class E2,E3,E4,E5 err
```

## Endings

| End | Result                | When                                                                                                      | The caller receives                                                               | Proved by                                                                                                                                                                                                                                                  |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed on`           | The carrier holds no ticket.                                                                              | Nothing from this resolver; the next resolver judges the request.                 | none                                                                                                                                                                                                                                                       |
| E2  | `core.ticket_invalid` | The subscription is at the deployment level.                                                              | 401, with the same answer as every refused ticket.                                | [issue-ticket.test.ts](../../test/tickets/issue-ticket.test.ts): "a ticket presented there is core.ticket_invalid without a read"                                                                                                                          |
| E3  | `core.ticket_invalid` | The ticket does not parse, or its prefix is not `kwst`.                                                   | 401.                                                                              | [ticket-resolver.test.ts](../../test/tickets/ticket-resolver.test.ts): "expired (61 s), forged secret, foreign prefix, other endpoint and other action are core.ticket_invalid"                                                                            |
| E4  | `core.ticket_invalid` | No stored ticket has the public id of the ticket.                                                         | 401.                                                                              | none                                                                                                                                                                                                                                                       |
| E5  | `core.ticket_invalid` | The secret does not verify, the ticket is spent or expired, or it is bound to another endpoint or action. | 401.                                                                              | [ticket-resolver.test.ts](../../test/tickets/ticket-resolver.test.ts): "opens once"; [issue-ticket.test.ts](../../test/tickets/issue-ticket.test.ts): "a ticket 59.999 s old opens and one exactly 60 s old is core.ticket_invalid"                        |
| E6  | `continues`           | Every check passes.                                                                                       | No answer yet: the call goes on as the stored principal, and the ticket is spent. | [ticket-resolver.test.ts](../../test/tickets/ticket-resolver.test.ts): "opens once"; [ticket-resolver.test.ts](../../test/tickets/ticket-resolver.test.ts): "two requests that present one ticket at once open one session and one is core.ticket_invalid" |

<!-- src: packages/live/src/tickets/ticket-resolver-fill.ts:30-46, packages/live/src/tickets/ticket-resolver-fill.ts:62, packages/live/src/tickets/ticket-invalid.ts:6, packages/live/src/tickets/ticket-prefix.ts:2, packages/live/test/tickets/issue-ticket.test.ts:208, packages/live/test/tickets/issue-ticket.test.ts:288, packages/live/test/tickets/ticket-resolver.test.ts:28, packages/live/test/tickets/ticket-resolver.test.ts:46, packages/live/test/tickets/ticket-resolver.test.ts:67 -->

## Steps

- **S1** A carrier with no ticket gives no answer; the next resolver judges the request.
- **S2** A ticket at the deployment level is refused before any read.
- **S3** The ticket must parse, and its prefix must be `kwst`.
- **S4** The row is found by the public id in the ticket; the secret is not looked up by itself.
- **S5** A ticket is refused when its secret does not verify, its `usedAt` is set, its expiry is not after now, or, unless the ticket is spend-only, its endpoint or its action differs from the stored row.
- **S6** The principal is anonymous at the ticket's scope, and the redemption names the stored row and its principal reference; the kernel spends the ticket and resolves the stored reference.

<!-- src: packages/live/src/tickets/ticket-resolver-fill.ts:30-46, packages/live/src/tickets/ticket-resolver-fill.ts:48-62, packages/live/src/tickets/ticket-prefix.ts:2, packages/live/src/tickets/stream-ticket.ts:20 -->

## Settings and limits

- At most `60` seconds of validity, set when the ticket is issued; the flow compares the stored expiry with the clock.

<!-- src: packages/live/src/tickets/ticket-lifetime-seconds.ts:2, packages/live/src/tickets/issue-ticket.ts:30 -->

## Where to go next

- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
