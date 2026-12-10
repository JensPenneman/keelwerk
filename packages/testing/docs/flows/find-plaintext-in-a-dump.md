# Find plaintext in a dump

<!-- page: template=flow-page/1 head=a1eff492 -->

A test searches a database dump for markers that must not appear in plain form; an empty answer is the pass.

<!-- src: packages/testing/src/dump/find-plaintext.ts:16-34 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Dump a database](dump-a-database.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls findPlaintext"])
  S1[["Dump a database"]]
  S2["Read hex and base64 runs as bytes"]
  S3{"Does any marker occur?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| E1
  S3 -->|"no"| E2
  click S1 href "dump-a-database.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class S1 link
```

Links in the diagram: [Dump a database](dump-a-database.md).

## Endings

| End | Result | When                                                                           | The caller receives                              | Proved by                                        |
| --- | ------ | ------------------------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------ |
| E1  | `ok`   | At least one marker occurs in the dump or in a decoded run, whatever its case. | The markers found, as written in the list given. | `packages/testing/src/dump/find-plaintext.ts:33` |
| E2  | `ok`   | No marker occurs, as with a sealed value.                                      | An empty list.                                   | `packages/testing/src/dump/find-plaintext.ts:33` |

<!-- src: packages/testing/src/dump/find-plaintext.ts:22-33, packages/testing/test/find-plaintext.test.ts:7, packages/testing/test/find-plaintext.test.ts:13, packages/testing/test/find-plaintext.test.ts:24 -->

## Steps

- **S1** The dump is the text that `dumpDatabase` returns; the search takes any text.
- **S2** Each `\x` hex string of 8 or more digits and each base64 or base64url run of 16 or more characters is read as bytes, as Latin-1, UTF-8 and UTF-16 in both byte orders, so a value kept in a bytea column or in encoded form is found.
- **S3** The search ignores case. A sealed value (AES-GCM) shows none of the markers.

<!-- src: packages/testing/src/dump/find-plaintext.ts:1-2, packages/testing/src/dump/find-plaintext.ts:4-14, packages/testing/src/dump/find-plaintext.ts:22-33 -->

## Settings and limits

- A hex run needs at least `8` digits; a base64 run at least `16` characters.

<!-- src: packages/testing/src/dump/find-plaintext.ts:1-2 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
