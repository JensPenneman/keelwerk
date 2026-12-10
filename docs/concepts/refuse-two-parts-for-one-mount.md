# Refuse two parts for one mount

<!-- page: template=flow-page/1 head=a1eff492 -->

The scan keeps the first file that takes a mount and returns a later file for the same mount, or for a clashing policy target, as unplaced.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:150-172 -->

Reached from: [Place the files of a module](place-the-files-of-a-module.md), [Build the manifest](build-the-manifest.md).

## Diagram

```mermaid
flowchart TD
  START(["A placed part reaches the second check"])
  S1{"Its mount is already taken?"}
  S2{"A policy of the other form on its target?"}
  S3["Record the mount and keep the part"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | Another file already mounts at the same scope, section, owner and key. | The later file is returned as unplaced: `it would be mounted where <path> already is`. | none |
| E2 | `ok` | A policy file and a policy directory name the same target. | The later file is returned as unplaced: `a policy target and a rule share the name <target>`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "refuses a rule that shares its name with a policy target" |
| E3 | `ok` | The mount is free and no policy clashes. | The part is returned in `parts`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "places an action, an entity action and a rule by their paths" |

<!-- src: packages/core/src/manifest/scan-module-directory.ts:152-160, packages/core/src/manifest/scan-module-directory.ts:161-166, packages/core/src/manifest/scan-module-directory.ts:169-172, packages/core/src/manifest/scan-module-directory.test.ts:5, packages/core/src/manifest/scan-module-directory.test.ts:73 -->

## Steps

- **S1** The mount is the scope, section, owner and key together. Files are read in sorted order, so the first file wins.
- **S2** A policy file directly in `policies/` is a flat policy for the target of its name; a file in `policies/<target>/` is a rule for that target. A target cannot be both in one scope.
- **S3** The mount and, for a policy, the form of its target are recorded.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:89-92, packages/core/src/manifest/scan-module-directory.ts:145, packages/core/src/manifest/scan-module-directory.ts:153-170 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:140-173 -->

## Where to go next

- [Place the files of a module](place-the-files-of-a-module.md): the checks before this one.
- [Render the manifest text](render-the-manifest-text.md): the text written from the parts.
- [Build the manifest](build-the-manifest.md): the whole build.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
