# Check the identifier grammar of an app

<!-- page: template=flow-page/1 head=a1eff492 -->

keelwerk checks that the app id, module ids, flag names, entity names and field names follow the naming grammar, and records a problem for each that does not.

<!-- src: packages/core/src/registry/check-identifier-grammar.ts:17-72 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Check an app before start](check-an-app-before-start.md).

## Diagram

```mermaid
flowchart TD
  START(["buildRegistry runs the grammar check"])
  S1{"App id is words with single hyphens?"}
  S2{"Module ids are words with single hyphens?"}
  S3{"Flag names are plain names?"}
  S4{"Entity names are plain names?"}
  S5{"Field names are plain names?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: continues"])
  START --> S1
  S1 -.->|"no: record a problem"| E1
  S1 -->|"then"| S2
  S2 -.->|"no: record a problem"| E2
  S2 -->|"then"| S3
  S3 -.->|"no: record a problem"| E3
  S3 -->|"then"| S4
  S4 -.->|"no: record a problem"| E4
  S4 -->|"then"| S5
  S5 -.->|"no: record a problem"| E5
  S5 -->|"then, no problem recorded"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
```

## Endings

The check does not stop at the first fault: it records one problem for each bad name. A problem of severity `error` refuses the app when it is composed. `invalidAppId` and `invalidModuleIds` also leave the registry empty.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | The app id does not match `^[a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*$`. | The problem `invalidAppId`: "App id '<id>' does not match" the pattern. | [compose-name-checks.test.ts](../../packages/core/src/registry/compose-name-checks.test.ts): "invalidAppId: a malformed app id" |
| E2 | `refused at set-up` | A module id does not match the same pattern. | The problem `invalidModuleIds` naming the module id. | [compose-name-checks.test.ts](../../packages/core/src/registry/compose-name-checks.test.ts): "invalidModuleIds: a malformed module id" |
| E3 | `refused at set-up` | A flag name does not match `[a-z][a-zA-Z0-9]*`, for example one that holds `@`. | The problem `invalidFlagName` naming `<module>.<flag>`. | [compose-name-checks.test.ts](../../packages/core/src/registry/compose-name-checks.test.ts): "invalidFlagName: a flag name that could make two rows share a slot" |
| E4 | `refused at set-up` | An entity name does not match `[a-z][a-zA-Z0-9]*`. | The problem `invalidEntityName` naming `<module>.<entity>`. | `packages/core/src/registry/check-identifier-grammar.ts:58` |
| E5 | `refused at set-up` | A field name, of an entity or of a contributed entity patch, does not match `[a-z][a-zA-Z0-9]*`. | The problem `invalidFieldName` naming `<module>.<entity>.<field>`. | `packages/core/src/registry/check-identifier-grammar.ts:60`; `packages/core/src/registry/check-identifier-grammar.ts:67` |
| E6 | `continues` | Every name matches. | No answer here; the registry goes on to the next checks. | `packages/core/src/registry/check-identifier-grammar.ts:71` |

<!-- src: packages/core/src/registry/check-identifier-grammar.ts:8, packages/core/src/registry/check-identifier-grammar.ts:23-29, packages/core/src/registry/check-identifier-grammar.ts:41-52, packages/core/src/registry/check-identifier-grammar.ts:53-55, packages/core/src/registry/check-identifier-grammar.ts:56-62, packages/core/src/registry/check-identifier-grammar.ts:64-70, packages/core/src/registry/name-pattern.ts:2, packages/core/src/registry/build-registry.ts:56-65, packages/core/src/registry/build-registry.ts:110, packages/core/src/registry/build-registry.ts:129-131, packages/core/src/registry/compose-name-checks.test.ts:40-44, packages/core/src/registry/compose-name-checks.test.ts:63, packages/core/src/registry/compose-name-checks.test.ts:217 -->

## Steps

- **S1** An app id is words of lower-case letters and digits, each starting with a letter, joined by single hyphens.
- **S2** Module ids follow the same grammar; the check runs on each module once, by id.
- **S3** A flag key is `<module>.<flag>`; the flag name never holds `@`, which the slot of a flag row relies on.
- **S4** Entity names are camelCase and start with a lower-case letter.
- **S5** Field names follow the same pattern. Fields that a contribution adds to another module's entity are checked too, under the target's name.
- Action, relation and event names have checks of their own.

<!-- src: packages/core/src/registry/check-identifier-grammar.ts:8-16, packages/core/src/registry/check-identifier-grammar.ts:40-70 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/registry/check-identifier-grammar.ts:17-72 -->

## Where to go next

- [Check an app before start](check-an-app-before-start.md): the other checks run when the app is defined.
- [Define an app from definers](define-an-app-from-definers.md): the same name rules at the define calls.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
