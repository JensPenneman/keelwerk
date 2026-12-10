# Write and read the ledger file

<!-- page: template=flow-page/1 head=a1eff492 -->

The file sink appends erasure and key records as one canonical JSON line each, synced to disk, and reads back the records this release knows.

<!-- src: packages/core/src/ledger/ledger-file.ts:22-29, packages/core/src/ledger/read-ledger.ts:5-22 -->

Reached from: [Manage keys and the ledger](manage-keys-and-the-ledger.md), [Shred the keys of a subject](shred-the-keys-of-a-subject.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller uses the ledger file"])
  S1{"Append or read?"}
  S2{"Batch holds records?"}
  S3{"File opens, writes and syncs?"}
  S4{"File exists?"}
  S5["Parse each line and skip the unknown"]
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: passed through"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"append"| S2
  S1 -->|"read"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  S4 -->|"no such file"| E4
  S4 -->|"other open error"| E5
  S4 -->|"yes"| S5
  S5 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3,E4,E6 ok
  class E2,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The batch holds no record. | No HTTP answer. The promise resolves and nothing is written. | `packages/core/src/ledger/ledger-file.ts:58` |
| E2 | `passed through` | The open, write, sync or directory sync fails, such as a directory that does not exist. | No HTTP answer. The promise rejects with the file error and `refusedAppends` counts one more. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a missing directory is an error, not a silent no-op"; "counts the appends it refused" |
| E3 | `ok` | The lines are appended and synced. | No HTTP answer. The promise resolves after the sync; records stay in append order. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "appends batches in order, one line per record, and never rewrites"; "concurrent appends of one sink do not interleave" |
| E4 | `ok` | The file does not exist. | No HTTP answer. The read yields no record. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a file that does not exist holds no records" |
| E5 | `passed through` | The open fails for any reason other than a missing file. | No HTTP answer. The read rejects with that error. | `packages/core/src/ledger/read-ledger.ts:11-13` |
| E6 | `ok` | The file opens. | No HTTP answer. Every record this release knows, in append order; a torn or unknown line is skipped. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a line parses back to the record; unknown types and unusable lines are skipped"; "a torn last line is skipped and the next batch starts on a line of its own" |

<!-- src: packages/core/src/ledger/ledger-file.ts:57-66, packages/core/src/ledger/ledger-file.ts:33-54, packages/core/src/ledger/ledger-file.ts:67-68, packages/core/src/ledger/read-ledger.ts:6-22, packages/core/src/ledger/parse-ledger-line.ts:125-138, packages/core/src/ledger/ledger-file.test.ts:125, packages/core/src/ledger/ledger-file.test.ts:130, packages/core/src/ledger/ledger-file.test.ts:60, packages/core/src/ledger/ledger-file.test.ts:77, packages/core/src/ledger/ledger-file.test.ts:56, packages/core/src/ledger/ledger-file.test.ts:45, packages/core/src/ledger/ledger-file.test.ts:93, packages/core/src/ledger/ledger-file.ts:58, packages/core/src/ledger/read-ledger.ts:11-13 -->

## Steps

- **S1** `ledgerFile({ path })` returns a sink with `append`, `refusedAppends` and `read`. The directory of `path` must exist.
- **S2** Each record becomes one RFC 8785 canonical JSON line. Appends of one sink run in order, one after the other.
- **S3** The file opens once in append mode. A file that does not end with a line feed, left by a torn write, gets one first. The batch is written and synced, and the directory is synced when the file was new.
- **S4** A missing file is not an error for the reader.
- **S5** The known types are `anchor`, `erasure`, `erasureCompleted` and `keyTombstone`. A line that is not JSON, of another type or short of a member is skipped; a `reason` the reader does not know reads as `operator`.

<!-- src: packages/core/src/ledger/ledger-file.ts:16-20, packages/core/src/ledger/ledger-file.ts:55-69, packages/core/src/ledger/encode-ledger-record.ts:8-10, packages/core/src/ledger/ledger-file.ts:33-54, packages/core/src/ledger/read-ledger.ts:9-13, packages/core/src/ledger/parse-ledger-line.ts:125-138, packages/core/src/ledger/ledger-records.test.ts:135 -->

## Settings and limits

- `path`: option of `ledgerFile`; the file lives on a volume the placement's backups do not reach, and its directory must exist.

<!-- src: packages/core/src/ledger/ledger-file.ts:17-19 -->

## Where to go next

- [Shred the keys of a subject](shred-the-keys-of-a-subject.md): the tombstones recorded here.
- [Hold and record the replay ledger](hold-and-record-the-replay-ledger.md): the sinks copied into the control ledger.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key service as a whole.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
