# Check the project

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer checks the environment, the project layout and the deployment, and sees each finding with its fix.

<!-- src: packages/cli/src/commands/doctor/doctor.ts:1-78, packages/cli/src/doctor/run-doctor.ts:1-24 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs doctor"])
  S1["Find the workspace root"]
  S2["Load the deployment file"]
  S3["Run the checks"]
  S4["Add notes and hide passwords"]
  S5{"Any error finding?"}
  S6{"Strict and a not-checked finding?"}
  E1(["E1: failed exit 1"])
  E2(["E2: ok exit 0"])
  E3(["E3: failed exit 1"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| S6
  S5 -->|"yes"| E1
  S6 -->|"no"| E2
  S6 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1,E3 err
```

## Endings

| End | Result   | When                                                           | The caller receives                                                         | Proved by                                                                                                                                                                   |
| --- | -------- | -------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `failed` | At least one finding has the severity error.                   | Exit 1 and the findings, each with its fix.                                 | [doctor-command-result.test.ts](../../test/doctor-command-result.test.ts): "an error fails, with and without --strict; a warning, a note and a check that did not run pass" |
| E2  | `ok`     | No error finding, and no not-checked finding under `--strict`. | Exit 0 and the findings, or a summary line with the count of each severity. | [doctor-command-result.test.ts](../../test/doctor-command-result.test.ts): "warnings and notes never change the exit code, strict or not"                                   |
| E3  | `failed` | `--strict` is given and a check did not run.                   | Exit 1 and the findings.                                                    | [doctor-command-result.test.ts](../../test/doctor-command-result.test.ts): "with --strict a check that did not run fails"                                                   |

<!-- src: packages/cli/src/commands/doctor/doctor.ts:1-78, packages/cli/src/commands/doctor/doctor-fails.ts:1-12, packages/cli/src/commands/doctor/load-deployment-input.ts:1-102, packages/cli/src/commands/doctor/ignored-flag-notes.ts:1-22, packages/cli/src/doctor/run-doctor.ts:1-24, packages/cli/test/doctor-command-result.test.ts:1-198, packages/cli/src/commands/doctor/doctor-fails.ts:9-11, packages/cli/src/commands/doctor/doctor.ts:73, packages/cli/src/commands/doctor/doctor-fails.ts:10 -->

## Steps

- **S1** The workspace root is the nearest folder, from the working directory up, that holds `pnpm-workspace.yaml`; else the working directory.
- **S2** Skipped with `--layout`. Without a deployment file one finding says the deployment checks did not run; a file that cannot be loaded is an error finding.
- **S3** Checks cover tool versions, tsconfig options, project references, package exports, generated files, named types, declaration sizes, the layout pass and the deployment.
- **S4** Each of `--profile`, `--backend`, `--tenant` and `--socket` that is given adds a note that it has no effect. Passwords in URLs and connection strings are hidden in every finding.
- **S5** Findings have the severities error, warning, note and not-checked.
- **S6** A not-checked finding is a check that doctor has and did not run; `--strict` makes it fail.

<!-- src: packages/cli/src/commands/doctor/doctor.ts:1-78, packages/cli/src/commands/doctor/load-deployment-input.ts:1-102, packages/cli/src/doctor/run-doctor.ts:1-24, packages/cli/src/doctor/project-checks.ts:1-37, packages/cli/src/doctor/check-environment.ts:1-100, packages/cli/src/doctor/hide-finding-passwords.ts:1-56 -->

## Settings and limits

- `--layout`: flag, default off; only the layout pass runs.
- `--strict`: flag, default off; a not-checked finding exits 1.
- The Node major version must be at least 26; the check of `pnpm --version` ends after 15000 ms.

<!-- src: packages/cli/src/doctor/check-environment.ts:14, packages/cli/src/doctor/run-pnpm-version.ts:4, packages/cli/src/commands/doctor/doctor.ts:1-78, packages/cli/src/commands/doctor/load-deployment-input.ts:1-102, packages/cli/src/doctor/run-doctor.ts:1-24, packages/cli/src/doctor/project-checks.ts:1-37, packages/cli/src/doctor/check-environment.ts:1-100, packages/cli/src/doctor/hide-finding-passwords.ts:1-56 -->

## Where to go next

- [Build the project](build-the-project.md): runs the layout pass as one step.
- [Run the layout pass](run-the-layout-pass.md): the layout checks of this command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
