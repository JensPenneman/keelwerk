# Reach auth data for an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

When a person is erased, auth names their credential addresses, the addresses others also hold, and the rate-limit buckets that name them.

<!-- src: packages/module-auth/src/contributions/to-core/fills/erasure-reach.ts:7-43 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An erasure asks auth for data"])
  S1["Read every credential of the subject"]
  S2["Collect the identifiers"]
  S3["Find live credentials of other subjects"]
  S4["Name the failure buckets"]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
```

## Endings

| End | Result      | When                                                     | The caller receives                                                                                                                              | Proved by                                                                                                                                                                           |
| --- | ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `continues` | The erasure step `reach` asks the fill `auth.addresses`. | The addresses of the subject, the addresses a live credential of another subject holds, and the bucket names of the subject and of each address. | [erase-buckets.test.ts](../../test/erase-buckets.test.ts): "after a person is erased no bucket of auth is named by their subject or their address, and another person keeps theirs" |

<!-- src: packages/module-auth/src/contributions/to-core/fills/erasure-reach.ts:16-42, packages/module-auth/test/erase-buckets.test.ts:108 -->

## Steps

- **S1** Every credential of the subject answers, revoked ones included: the identifier stays in the row until the erasure.
- **S2** The addresses are opened under the person's key, so the erasure finds the pending invitations that still name them.
- **S3** For each address, live credentials are read. An address a live credential of another subject holds is `heldByOthers`; the kernel drops it for every use.
- **S4** The names are those of the admission rule: `subjectBucket` for the subject and `identifierBucket` for each address. An address another person holds keeps its lock.

<!-- src: packages/module-auth/src/contributions/to-core/fills/erasure-reach.ts:7-42 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/contributions/to-core/fills/erasure-reach.ts:16-43 -->

## Where to go next

- [Limit attempts](limit-attempts.md): the rule that makes the buckets.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
