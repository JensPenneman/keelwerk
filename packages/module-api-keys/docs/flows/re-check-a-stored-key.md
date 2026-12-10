# Re-check a stored key

<!-- page: template=flow-page/1 head=a1eff492 -->

A queued job, a redeemed stream ticket or an open stream's re-check re-resolves a stored key; a revoked, expired or transport-refused key stops it.

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:33-37, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-114 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A job, ticket or stream check"])
  S1["Load the key row by id"]
  S2{"Key row present, unrevoked and unexpired?"}
  S3{"Which check?"}
  S4{"Key names transports this call lacks?"}
  S5{"Which check?"}
  S6["Answer the owner as the principal"]
  E1(["E1: failed"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.ticket_invalid 401"])
  E4(["E4: failed"])
  E5(["E5: core.unauthenticated 401"])
  E6(["E6: core.ticket_invalid 401"])
  E7(["E7: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S3
  S2 -->|"yes"| S4
  S3 -->|"job"| E1
  S3 -->|"stream check"| E2
  S3 -->|"ticket"| E3
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"job"| E4
  S5 -->|"stream check"| E5
  S5 -->|"ticket"| E6
  S6 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result                 | When                                                                                                           | The caller receives                                                                                                                 | Proved by                                                                                                                                                                                                                                                                              |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `failed`               | A queued job runs on a key whose row is gone, revoked or expired, or whose owner's profile is deactivated.     | No HTTP answer: the attempt fails with `core.unauthenticated`, "The principal of this job no longer resolves.", and is not retried. | [erasure.test.ts](../../test/erasure.test.ts): "a key of an erased owner stops resolving at a request, and its queued work never runs"; [erasure.test.ts](../../test/erasure.test.ts): "a job of an erased owner that a worker still held at the erasure fails when it is taken again" |
| E2  | `core.unauthenticated` | An open stream's re-check finds the key row gone, revoked or expired, or its owner's profile deactivated.      | 401: the stream ends with "The principal of this session no longer resolves."                                                       | [alone.test.ts](../../test/alone.test.ts): "a revoked or expired key ends an open session at its next revalidation"                                                                                                                                                                    |
| E3  | `core.ticket_invalid`  | A ticket is redeemed for a key whose row is gone, revoked or expired, or whose owner's profile is deactivated. | 401: "The stream ticket is not valid." No session opens; the ticket is spent.                                                       | none                                                                                                                                                                                                                                                                                   |
| E4  | `failed`               | The key names transports, and the job's transport is `null` or not among them.                                 | No HTTP answer: the attempt fails with `core.unauthenticated`, "The principal of this job no longer resolves.", and is not retried. | [transport-binding.test.ts](../../test/transport-binding.test.ts): "work a cli-bound key queued through an enqueue effect fails unauthenticated"                                                                                                                                       |
| E5  | `core.unauthenticated` | An open stream runs on a transport the key does not name.                                                      | 401: the stream ends with "The principal of this session no longer resolves."                                                       | none                                                                                                                                                                                                                                                                                   |
| E6  | `core.ticket_invalid`  | A ticket is redeemed on a transport the key does not name.                                                     | 401: "The stream ticket is not valid." No session opens; the ticket is spent.                                                       | [transport-binding.test.ts](../../test/transport-binding.test.ts): "a ticket redeemed on a transport the key does not name does not resolve"; [streams.test.ts](../../test/streams.test.ts): "a ticket a cli-bound write key issued on cli is refused over http"                       |
| E7  | `ok`                   | The key row is live, and its transports allow the call.                                                        | Queued work runs as the owner; a ticket opens the stream with 200; a stream re-check passes.                                        | [alone.test.ts](../../test/alone.test.ts): "queued work of a live key runs as its owner"; [key-resolver.test.ts](../../test/key-resolver.test.ts): "fromRef answers null for a revoked or expired key and the principal for a live one"                                                |

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-114, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:5-10, packages/core/src/worker/resolve-principal-ref.ts:176, packages/core/src/worker/resolve-principal-ref.ts:29-31, packages/core/src/worker/resolve-principal-ref.ts:157-158, packages/core/src/errors/core-error-codes.ts:147, packages/core/src/http/status-of-error.ts:17-18, packages/core/src/invoker/edge/keeps-ticket-error.ts:9, packages/core/src/invoker/stages/resolve-principal.ts:52-61, packages/core/src/invoker/stages/resolve-principal.ts:128-143, packages/core/src/invoker/open-session.ts:63-69, packages/core/src/worker/job-outcome-of-error.ts:11-21, packages/core/src/worker/job-outcome-of-error.ts:53-55, packages/transport-http/src/keep-stream-session.ts:124-127, packages/module-api-keys/test/erasure.test.ts:14, packages/module-api-keys/test/erasure.test.ts:53, packages/module-api-keys/test/alone.test.ts:184, packages/module-api-keys/test/alone.test.ts:196, packages/module-api-keys/test/transport-binding.test.ts:36, packages/module-api-keys/test/transport-binding.test.ts:74, packages/module-api-keys/test/streams.test.ts:135, packages/module-api-keys/test/key-resolver.test.ts:292 -->

## Steps

- **S1** The key row is loaded by the id in the stored reference.
- **S2** A key is revoked when `revokedAt` is set, expired when `expiresAt` is at or before now, or refused when its owner's profile is deactivated (Accounts module).
- **S3** The carrier of the stored reference decides the answer: a queued job, a redeemed ticket, or an open stream's periodic re-check. A ticket is spent first.
- **S4** A key that names `transport:<id>` scopes fails on a transport that is `null` or not among them. A key that names none works on any transport.
- **S5** A job's transport is `null` without a command id. It is also `null` when a worker's run or a tenant hook wrote the receipt, or none is found.
- **S6** The owner, as a person (kind `user`), becomes the principal with the key's `apiVersion`; no effects run.

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-114, packages/core/src/worker/resolve-principal-ref.ts:157-158, packages/core/src/invoker/stages/resolve-principal.ts:52-61, packages/core/src/invoker/stages/resolve-principal.ts:128-143, packages/core/src/invoker/open-session.ts:85-86, packages/core/src/worker/prepare-action-job.ts:72, packages/core/src/worker/prepare-action-job.ts:105, packages/core/src/invoker/receipt-gate-transport.ts:8-10, packages/module-api-keys/src/lib/key-principal.ts:30-48 -->

## Settings and limits

- `revalidateMs`: option of the HTTP host's `liveSocket` options, in milliseconds, default `60000`; the interval between the re-checks of an open stream.
- At least `1000` ms between the starts of two re-checks of one stream.

<!-- src: packages/transport-http/src/create-http-host.ts:86, packages/transport-http/src/live-socket-host-options.ts:23-24, packages/transport-http/src/serve-sse-stream.ts:77, packages/transport-http/src/keep-stream-session.ts:16, packages/transport-http/src/keep-stream-session.ts:97-103 -->

## Where to go next

- [Present a key](present-a-key.md): where a key on a request is resolved to its owner.
- [Revoke a key](revoke-a-key.md): the action that makes a key stop at its next re-check.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
