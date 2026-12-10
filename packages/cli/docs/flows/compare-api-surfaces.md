# Compare API surfaces

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer compares the API surface of every app with its state at a git ref, and sees which changes break callers.

<!-- src: packages/cli/src/commands/surface/diff.ts:1-57, packages/cli/src/commands/surface/compare-with-base.ts:1-75, packages/cli/src/commands/surface/git-show.ts:1-26 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs surface diff"])
  S1{"Base ref is a commit?"}
  S2["Compare each app with the base"]
  S3{"Any breaking change or failure?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  E3(["E3: failed exit 1"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1,E3 err
```

## Endings

| End | Result        | When                                     | The caller receives                                                                      | Proved by                                                                                                                                                                                                                                                                                                                                         |
| --- | ------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The base ref is not a commit.            | Exit 2 and the message that the ref is not a commit.                                     | [generate-producers.test.ts](../../test/generate-producers.test.ts): "a ref that is no commit is a usage mistake"                                                                                                                                                                                                                                 |
| E2  | `ok`          | No breaking change and no failure.       | Exit 0; the changes and notes are listed, or printed as data with another output format. | [generate-producers.test.ts](../../test/generate-producers.test.ts): "against the commit the working tree sits on nothing is breaking"                                                                                                                                                                                                            |
| E3  | `failed`      | A breaking change or a failure is found. | Exit 1; one line per change, "<class> <app> <version> <ref>: <message>".                 | [generate-check.test.ts](../../test/generate-check.test.ts): "a moved part file changes its reference, and surface diff against the committed base reports it breaking"; [surface-diff-removed-action.test.ts](../../test/surface-diff-removed-action.test.ts): "the removal is breaking in the version that lists it, whatever the message says" |

<!-- src: packages/cli/src/commands/surface/diff.ts:1-57, packages/cli/src/commands/surface/compare-with-base.ts:1-75, packages/cli/src/commands/surface/git-show.ts:1-26, packages/cli/test/generate-producers.test.ts:1-245, packages/cli/test/generate-check.test.ts:1-173, packages/cli/test/surface-diff-removed-action.test.ts:1-108 -->

## Steps

- **S1** The base is `--base` or `origin/main`; the check is `git rev-parse --verify --quiet <ref>^{commit}`.
- **S2** Each version of each app is compared with the base. A version gone from the head is breaking, unless the floor passed it. A changed released ledger entry fails.
- **S3** A breaking change is a failure; a dangerous change is a note.

<!-- src: packages/cli/src/commands/surface/diff.ts:1-57, packages/cli/src/commands/surface/compare-with-base.ts:1-75, packages/cli/src/commands/surface/git-show.ts:1-26 -->

## Settings and limits

- `--base`: flag, a git ref, default `origin/main`.
- `--app`: flag, limits the comparison to one app.

<!-- src: packages/cli/src/commands/surface/diff.ts:1-57, packages/cli/src/commands/surface/compare-with-base.ts:1-75, packages/cli/src/commands/surface/git-show.ts:1-26 -->

## Where to go next

- [Cut an API version](cut-an-api-version.md): adds a version to the ledger.
- [Build the project](build-the-project.md): runs this comparison as its last step.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
