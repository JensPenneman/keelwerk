# Manage keys and the ledger

<!-- page: template=flow-page/1 head=a1eff492 -->

The key service holds one random key for the deployment, each backend and each tenant, wrapped under the master key, and a file ledger keeps the erasure records.

<!-- src: packages/core/src/keys/create-key-service.ts:190-199, packages/core/src/ledger/ledger-file.ts:75-81 -->

Reached from: [Hold and record the replay ledger](hold-and-record-the-replay-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller needs a key or a ledger entry"])
  S1{"What does the caller need?"}
  S2[["Issue and verify a token"]]
  S3[["Reveal a secret"]]
  S4[["Shred the keys of a subject"]]
  S5[["Write and read the ledger file"]]
  E1(["E1: ok"])
  START --> S1
  S1 -->|"a token"| S2
  S1 -->|"a secret"| S3
  S1 -->|"an erasure"| S4
  S1 -->|"a ledger entry"| S5
  S2 --> E1
  S3 --> E1
  S4 --> E1
  S5 --> E1
  click S2 href "issue-and-verify-a-token.md"
  click S3 href "reveal-a-secret.md"
  click S4 href "shred-the-keys-of-a-subject.md"
  click S5 href "write-and-read-the-ledger-file.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S2,S3,S4,S5 link
```

Links in the diagram: [Issue and verify a token](issue-and-verify-a-token.md), [Reveal a secret](reveal-a-secret.md), [Shred the keys of a subject](shred-the-keys-of-a-subject.md), [Write and read the ledger file](write-and-read-the-ledger-file.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The part page of the chosen need ends. | No HTTP answer. The endings of each need are on its page. | none |

<!-- src: packages/core/src/keys/create-key-service.ts:156-187, packages/core/src/keys/shred-subject.ts:16-39, packages/core/src/ledger/ledger-file.ts:82-139 -->

## Steps

- **S1** A key service is made once per runtime with `createKeyService`. Its calls are `issue`, `verify`, `verifyOutcome`, `reveal`, `derive` and `invalidate`.
- **S2** A scope key is 32 random bytes, wrapped under the master key and stored once per scope. The unwrapped key is cached; `derive` gives purpose-bound keys from it.
- **S3** `reveal` opens a configuration text or a sealed value and logs the reason, never the value.
- **S4** Shredding destroys a subject's data keys and answers one `keyTombstone` record for each.
- **S5** The ledger file keeps `anchor`, `erasure`, `erasureCompleted` and `keyTombstone` records as canonical JSON lines, only appended.

<!-- src: packages/core/src/keys/create-key-service.ts:196-199, packages/core/src/keys/create-key-service.ts:156-187, packages/core/src/keys/create-key-service.ts:132-141, packages/core/src/keys/create-key-service.ts:169-181, packages/core/src/keys/shred-subject.ts:30-38, packages/core/src/ledger/parse-ledger-line.ts:125-138 -->

## Settings and limits

- `cache.maxEntries`: option of the key service, default `1024`; the oldest key goes first.
- `cache.ttlMs`: option of the key service, default `60000`; the life of an unwrapped key in the cache.
- Key sizes: AES-256 key `32` bytes, GCM nonce `12` bytes, tag `16` bytes.

<!-- src: packages/core/src/keys/key-cache.ts:16-18, packages/core/src/keys/open-aes-gcm.ts:10, packages/core/src/keys/seal-aes-gcm.ts:18-20 -->

## Where to go next

- [Issue and verify a token](issue-and-verify-a-token.md): tokens under a scope key.
- [Reveal a secret](reveal-a-secret.md): configuration secrets and sealed values.
- [Shred the keys of a subject](shred-the-keys-of-a-subject.md): the erasure step on keys.
- [Write and read the ledger file](write-and-read-the-ledger-file.md): the file sink.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
