# Write and read the ledger file

<!-- page: template=flow-page/1 head=a1eff492 -->

The file sink appends erasure and key records as one canonical JSON line each, synced to disk, and reads back the records this release knows. Past an opt-in size it continues in numbered generations, and a read follows them and refuses a ledger with a gap or a broken line.

<!-- src: packages/core/src/ledger/ledger-file.ts:75-81, packages/core/src/ledger/ledger-file.ts:53-73, packages/core/src/ledger/read-ledger.ts:55-65 -->

Reached from: [Manage keys and the ledger](manage-keys-and-the-ledger.md), [Shred the keys of a subject](shred-the-keys-of-a-subject.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller uses the ledger file"])
  S1{"Append or read?"}
  S2{"Batch holds records?"}
  S3{"Every record fits in one write?"}
  S4{"Newest generation at or past maxBytes?"}
  S5{"Next generation publishes?"}
  S6{"File opens, writes and syncs?"}
  S7{"Every file of the listing opens?"}
  S8{"Each generation links to the one before?"}
  S9["Parse each line and skip the unknown and the torn"]
  S10{"Broken line that is not the torn end of a write?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: passed through"])
  E6(["E6: ok"])
  E7(["E7: failed"])
  E8(["E8: failed"])
  E9(["E9: failed"])
  START --> S1
  S1 -->|"append"| S2
  S1 -->|"read"| S7
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E9
  S3 -->|"yes"| S4
  S4 -->|"no"| S6
  S4 -->|"yes"| S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 -->|"no"| E2
  S6 -->|"yes"| E3
  S7 -->|"no file and no generation"| E4
  S7 -->|"a file is missing, a later generation exists"| E7
  S7 -->|"other open error"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"yes"| E8
  S10 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3,E4,E6 ok
  class E2,E5,E7,E8,E9 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The batch holds no record. | No HTTP answer. The promise resolves and nothing is written. | `packages/core/src/ledger/ledger-file.ts:127` |
| E2 | `passed through` | The open, write, sync or directory sync fails, such as a directory that does not exist, or the next generation cannot be published: its temporary file cannot be written or linked, or a published generation is gone. | No HTTP answer. The promise rejects with the file error and `refusedAppends` counts one more; the count and the sink's `id` stay the same across a roll. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a missing directory is an error, not a silent no-op"; "counts the appends it refused"; "refusedAppends keeps counting across a roll, and the sink keeps its id"; "a published generation that is gone refuses the append and is not made again" |
| E3 | `ok` | The lines are appended and synced; a newest generation at or past `maxBytes` rolls to a new one first. | No HTTP answer. The promise resolves after the sync; the records of one sink stay in append order, across generations too, while `maxBytes` stays set. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "appends batches in order, one line per record, and never rewrites"; "concurrent appends of one sink do not interleave"; "a file at its size limit gets a new generation that starts with a link line"; "concurrent appends across generations neither interleave, lose nor repeat a record"; [ledger-file-writers.test.ts](../../packages/core/src/ledger/ledger-file-writers.test.ts): "two writers rolling one file at once neither lose nor repeat a record" |
| E4 | `ok` | Neither the file nor a numbered generation exists. | No HTTP answer. The read yields no record. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a file that does not exist holds no records"; [read-ledger.test.ts](../../packages/core/src/ledger/read-ledger.test.ts): "a file that does not exist holds nothing" |
| E5 | `passed through` | The open fails for any reason other than a missing file. | No HTTP answer. The read rejects with that error. | [read-ledger.test.ts](../../packages/core/src/ledger/read-ledger.test.ts): "a file that cannot be opened for another reason than its absence rejects the read" |
| E6 | `ok` | The file and every generation open and link. | No HTTP answer. Every record this release knows, the file first and then each generation in order; a line cut off by a failed write, a last line without a line feed and a line of an unknown type are skipped. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a line parses back to the record; unknown types and unusable lines are skipped"; [read-ledger.test.ts](../../packages/core/src/ledger/read-ledger.test.ts): "reads the file and then each generation in order"; "a torn last line in a generation is skipped and the next generation is read"; "a broken last line without a line feed is a torn end and is skipped" |
| E7 | `failed` | A generation below the newest is missing, or the file is missing while a generation exists, or a generation does not start with a link line naming the one before it, or a link line names a file that is not `<file>.<n>`. | No HTTP answer. The read rejects with `core.internal`: a reader does not judge from part of the ledger. | [read-ledger.test.ts](../../packages/core/src/ledger/read-ledger.test.ts): "a missing generation refuses"; "a generation without the file refuses"; "a generation that does not link to the one before refuses"; "a link to the name %s refuses" |
| E8 | `failed` | From a file's first write mark on, a line cannot be a record and is not the torn end of a write: not JSON, JSON that is not an object, or a known type with a member missing or of another form, and followed by another line or by a line feed. | No HTTP answer. The read rejects with `core.internal`, naming the file and the line. | [read-ledger.test.ts](../../packages/core/src/ledger/read-ledger.test.ts): "a broken line inside a marked file refuses the read, naming the file and the line"; "a broken last line with a line feed refuses"; "a known type with a member missing refuses in a marked file"; "a broken line in a generation refuses"; "a broken line refuses even when the last line is a torn end without a line feed"; [ledger-line-of.test.ts](../../packages/core/src/ledger/ledger-line-of.test.ts): "the line %j is broken"; [ledger-records.test.ts](../../packages/core/src/ledger/ledger-records.test.ts): "a member of the wrong form parses to undefined" |
| E9 | `failed` | A record is larger than one write holds, or the file takes fewer bytes than were written. | No HTTP answer. The promise rejects with `core.internal`, `refusedAppends` counts one more. | [ledger-file.test.ts](../../packages/core/src/ledger/ledger-file.test.ts): "a record larger than one write refuses the append" |

<!-- src: packages/core/src/ledger/ledger-file.ts:126-135, packages/core/src/ledger/ledger-file.ts:90-123, packages/core/src/ledger/publish-ledger-generation.ts:13-37, packages/core/src/ledger/ledger-file.ts:17-51, packages/core/src/ledger/read-ledger.ts:65-88, packages/core/src/ledger/read-ledger.ts:21-53, packages/core/src/ledger/previous-ledger-file.ts:13-50, packages/core/src/ledger/ledger-line-of.ts:19-37, packages/core/src/ledger/ledger-file.test.ts:155, packages/core/src/ledger/ledger-file.test.ts:160, packages/core/src/ledger/ledger-file.test.ts:231, packages/core/src/ledger/ledger-file.test.ts:249, packages/core/src/ledger/ledger-file.test.ts:70, packages/core/src/ledger/ledger-file.test.ts:83, packages/core/src/ledger/ledger-file.test.ts:186, packages/core/src/ledger/ledger-file.test.ts:196, packages/core/src/ledger/ledger-file-writers.test.ts:58, packages/core/src/ledger/ledger-file.test.ts:66, packages/core/src/ledger/read-ledger.test.ts:129, packages/core/src/ledger/ledger-file.ts:127, packages/core/src/ledger/read-ledger.ts:12-19, packages/core/src/ledger/read-ledger.test.ts:270, packages/core/src/ledger/ledger-file.test.ts:55, packages/core/src/ledger/read-ledger.test.ts:46, packages/core/src/ledger/read-ledger.test.ts:55, packages/core/src/ledger/read-ledger.test.ts:185, packages/core/src/ledger/read-ledger.test.ts:71, packages/core/src/ledger/read-ledger.test.ts:79, packages/core/src/ledger/read-ledger.test.ts:86, packages/core/src/ledger/read-ledger.test.ts:97, packages/core/src/ledger/read-ledger.test.ts:164, packages/core/src/ledger/read-ledger.test.ts:190, packages/core/src/ledger/read-ledger.test.ts:195, packages/core/src/ledger/read-ledger.test.ts:220, packages/core/src/ledger/read-ledger.test.ts:250, packages/core/src/ledger/ledger-line-of.test.ts:37, packages/core/src/ledger/ledger-records.test.ts:106, packages/core/src/ledger/ledger-file.test.ts:146 -->

## Steps

- **S1** `ledgerFile({ path, maxBytes })` returns a sink with `append`, `refusedAppends` and `read`. The directory of `path` must exist. `maxBytes` is left out or a positive integer; any other value refuses at construction with `core.internal`.
- **S2** Each record becomes one RFC 8785 canonical JSON line. Appends of one sink run in order, one after the other.
- **S3** Every write is the write mark (a tab and `{"type":"write"}`), a line feed and whole lines, at most 524,288 bytes: a larger batch is split at record boundaries, and a line cut off by a write that failed is ended by the next write's mark. Each write is one `write` call, never repeated after a short write, and one sync follows the last.
- **S4** With `maxBytes` the sink lists the numbered files beside `path` once and appends to the newest: `path` itself, or `<path>.<n>`, which is opened without a create flag, so a published generation that is gone refuses the append. Without `maxBytes` the file is `path` and never rolls. When the file is new, the directory is synced after the data.
- **S5** A newest generation that holds `maxBytes` bytes or more, its link line not counted, is followed by the next one: a temporary file with a unique name gets the link line to the file before and a sync, then is linked to `<path>.<n>`. A link that finds the name taken leaves the file of the process that published it first. A temporary name, if made, is removed; the directory is synced in every case; no published name is replaced or removed. The batch goes to the new generation.
- **S6** A read lists the generations, then reads `path` and each `<path>.<n>` in order. Each generation must start with a link line naming the one before it.
- **S7** The known types are `anchor`, `erasure`, `erasureCompleted` and `keyTombstone`. A line of another type, an empty line and a link line are skipped; a `reason` the reader does not know reads as `operator`.
- **S8** Before a file's first write mark a broken line is skipped, as releases before the mark did. From it on, a broken line refuses the read, unless it is a line cut off by a failed write (ended by the next mark) or the last line of the file without a line feed.

<!-- src: packages/core/src/ledger/ledger-file.ts:82-139, packages/core/src/ledger/encode-ledger-record.ts:8-10, packages/core/src/ledger/ledger-file.ts:17-51, packages/core/src/ledger/ledger-write-mark.ts:6, packages/core/src/ledger/ledger-write-limit.ts:6, packages/core/src/ledger/newest-ledger-generation.ts:9-26, packages/core/src/ledger/ledger-file.ts:90-123, packages/core/src/ledger/publish-ledger-generation.ts:13-37, packages/core/src/ledger/ledger-link-line.ts:6-9, packages/core/src/ledger/read-ledger.ts:65-88, packages/core/src/ledger/previous-ledger-file.ts:13-50, packages/core/src/ledger/read-ledger.ts:21-53, packages/core/src/ledger/ledger-line-of.ts:19-37, packages/core/src/ledger/parse-ledger-line.ts:125-138, packages/core/src/ledger/ledger-records.test.ts:135 -->

## Settings and limits

- `path`: option of `ledgerFile`; the file lives on a volume the placement's backups do not reach, and its directory must exist, on a local file system.
- `maxBytes`: option of `ledgerFile`; left out, the file never rolls. Several processes may share one file on a local file system, because generations are published with an exclusive link; not on a network file system, where the appends of two hosts can overwrite each other. Left out after a roll, the sink appends to `path` again, which a read takes before the generations: no record is lost, but the read no longer follows append order.
- The numbered files are part of the ledger and stay beside `path`: never delete, rotate or move one, and back up the folder whole. The numbering is the reverse of logrotate's: `path` is the oldest file and the highest number the one written to. A reader refuses a ledger with a generation missing below the newest; a missing newest generation, or every numbered file gone, goes unseen, and its records with it, erasure records and tombstones included. A numbered file that does not start with its link line refuses every read, whether or not the sink sets `maxBytes`: one that logrotate or another tool made before the ledger had generations, or one emptied by hand, which a sink with `maxBytes` still appends to when it is the newest. A name beside `path` that is not `<path>.<n>`, n a whole number from 1 without a leading zero (such as logrotate's compressed `<path>.1.gz`, its `<path>.0` or a dated name, or `<path>.01`), is no generation: a read ignores it and its records without a refusal. Temporary files that end in `.tmp` are ignored.
- A release from before generations reads only `path`: once the file has rolled, it misses every record in the generations, so it must not run against that file, neither as a rollback nor beside a newer release. Beside a newer release, even on a file that never rolled, its next write ends a line cut off by a failed write with a bare line feed instead of the write mark, and every read then refuses the ledger when that line lies after the file's first write mark.
- 524,288 bytes: the most one write holds; a record that does not fit with the write mark refuses.

<!-- src: packages/core/src/ledger/ledger-file.ts:53-73, packages/core/src/ledger/ledger-file.ts:84-86, packages/core/src/ledger/ledger-file.ts:90-123, packages/core/src/ledger/ledger-write-limit.ts:6, packages/core/src/ledger/newest-ledger-generation.ts:9-26, packages/core/src/ledger/read-ledger.ts:65-88, packages/core/src/ledger/ledger-link-record.ts:1-12, packages/core/src/ledger/ledger-file-limits.test.ts:103, packages/core/src/ledger/ledger-file-limits.test.ts:111, packages/core/src/ledger/read-ledger.ts:21-53, packages/core/src/ledger/read-ledger.test.ts:86, packages/core/src/ledger/read-ledger.test.ts:260 -->

## Where to go next

- [Shred the keys of a subject](shred-the-keys-of-a-subject.md): the tombstones recorded here.
- [Hold and record the replay ledger](hold-and-record-the-replay-ledger.md): the sinks copied into the control ledger.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key service as a whole.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
