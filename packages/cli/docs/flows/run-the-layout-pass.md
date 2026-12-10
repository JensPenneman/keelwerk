# Run the layout pass

<!-- page: template=flow-page/1 head=a1eff492 -->

The pass reads a workspace's sources, compares them with the layout conventions and the generated manifests, and names a fix per drift; it never edits.

<!-- src: packages/cli/src/layout/layout-pass.ts:5-13, packages/cli/src/layout/layout-pass-over.ts:13-23 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Check the project](check-the-project.md).

## Diagram

```mermaid
flowchart TD
  START(["Doctor runs the layout pass"])
  S1["List the files below the root"]
  S2["Read modules, apps and packages"]
  S3["Check placement"]
  S4["Check names"]
  S5["Check mounts"]
  S6["Check packages"]
  S7["Sort findings by path and message"]
  S8{"The pass found a drift?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S8 -->|"no"| E1
  S8 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                              | The caller receives                                                                    | Proved by                                                                                              |
| --- | ------ | --------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| E1  | `ok`   | No check finds a drift.           | An empty list.                                                                         | [layout-pass.test.ts](../../test/layout-pass.test.ts): "a workspace in the conventions has no finding" |
| E2  | `ok`   | At least one check finds a drift. | A list of findings, each with `kind`, `path`, `message` and `fix`; no file is changed. | [layout-pass.test.ts](../../test/layout-pass.test.ts): "the pass never edits"                          |

<!-- src: packages/cli/src/layout/layout-pass-over.ts:14-23, packages/cli/src/layout/layout-finding.ts:2-9, packages/cli/test/layout-pass.test.ts:59-90, packages/cli/src/layout/layout-pass-over.ts:17-22, packages/cli/src/layout/layout-pass.ts:10-12 -->

## Steps

- **S1** Every file below the root is listed with `/` separators. The folders `node_modules`, `dist`, `.git`, `.keelwerk` and `coverage` are skipped.
- **S2** Each `package.json` is read with its `tsconfig.json`, and so is the root `tsconfig.json`; a file that is absent or unreadable counts as none. Module roots and app roots are read once.
- **S3** Placement: a file outside the directory of its kind, an unknown directory, or a part built for another target than its directory.
- **S4** Names: files named after their exports, assembly and role files named after their directory, error codes, declarations against directories, migration tracks and package names.
- **S5** Mounts: a manifest out of date, a file that stays unmounted, a declaration that `base.ts` does not list, an app-level part that `app.ts` does not mount.
- **S6** Packages: the entry of a module package, missing named types, missing references to modules named in the base, and packages that the root `tsconfig.json` does not reference.
- **S7** Findings are sorted by path, then by message. The kind of a finding is `placement`, `names`, `mounts` or `packages`.

<!-- src: packages/cli/src/layout/load-workspace.ts:9-30, packages/cli/src/layout/list-files.ts:4-27, packages/cli/src/layout/read-json-file.ts:5-15, packages/cli/src/layout/check-placement.ts:97-99, packages/cli/src/layout/check-names.ts:141-142, packages/cli/src/layout/check-mounts.ts:7-8, packages/cli/src/layout/check-packages.ts:8-9, packages/cli/src/layout/layout-pass-over.ts:8-23 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/layout/layout-pass.ts:10-13 -->

## Where to go next

- [Check the project](check-the-project.md): shows each finding as an error named `layout/<kind>`.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
