# Check an app before start

<!-- page: template=flow-page/1 head=a1eff492 -->

When an app is defined, keelwerk checks identifier grammar, internal commands, kill switches and flag defaults; any error refuses the app before it starts.

<!-- src: packages/core/src/registry/build-registry.ts:106-168, packages/core/src/registry/m2-compose-checks.ts:32-60 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Compose modules into an app](compose-modules-into-an-app.md).

## Diagram

```mermaid
flowchart TD
  START(["defineApp runs the checks"])
  S1[["Check the identifier grammar"]]
  S2{"Internal option is true or absent?"}
  S3{"Internal action a private command?"}
  S4{"Kill switches boolean, not principal level?"}
  S5{"Json flag defaults pass their shape?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  click S1 href "check-the-identifier-grammar-of-an-app.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Check the identifier grammar of an app](check-the-identifier-grammar-of-an-app.md).

## Endings

An internal command is a command that only keelwerk's own work runs. A kill switch is a flag an operator uses to stop a feature. Each fault is recorded as a problem of severity `error` in the registry, and `composeApp` then refuses the app.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | An action sets `internal` to a value that is neither absent nor `true`, such as a string or `false`. | The problem `internalCommands`: the action "declares an internal that is neither absent nor true". | [check-internal-commands.test.ts](../../packages/core/src/registry/check-internal-commands.test.ts): "a command whose internal is a string does not compose" |
| E2 | `refused at set-up` | An action with `internal: true` is not a command, is public, or is offline. | The problem `internalCommands`: "is internal but" followed by the reasons, such as "it is public". | [check-internal-commands.test.ts](../../packages/core/src/registry/check-internal-commands.test.ts): "a public command declared internal does not compose" |
| E3 | `refused at set-up` | A flag with the purpose `kill-switch` is not boolean, or has the level `principal`. | The problem `killSwitchInvalid` naming the flag key, its kind and its level. | [check-kill-switch-declarations.test.ts](../../packages/core/src/registry/check-kill-switch-declarations.test.ts): "a kill switch at the level of the principal does not compose"; [check-kill-switch-declarations.test.ts](../../packages/core/src/registry/check-kill-switch-declarations.test.ts): "a kill switch that is not boolean does not compose" |
| E4 | `refused at set-up` | The default of a json flag is refused by the flag's shape, or the shape changes it. | The problem `jsonFlagDefaultInvalid` naming the flag key and why the default is refused. | [m2-compose-checks.test.ts](../../packages/core/src/registry/m2-compose-checks.test.ts): "refuses the default of a json flag that its shape converts, and accepts one it keeps" |
| E5 | `continues` | No fault is found. | No answer here; the app goes on to the other checks and to `composeApp`. | [check-internal-commands.test.ts](../../packages/core/src/registry/check-internal-commands.test.ts): "a plain internal command composes"; [check-kill-switch-declarations.test.ts](../../packages/core/src/registry/check-kill-switch-declarations.test.ts): "a boolean kill switch of the level deployment, backend or tenant composes, and so does a principal-level flag of another purpose" |

<!-- src: packages/core/src/registry/action-option-problems.ts:30-38, packages/core/src/registry/check-internal-commands.ts:6-27, packages/core/src/registry/check-kill-switch-declarations.ts:12-29, packages/core/src/registry/check-json-flag-defaults.ts:12-30, packages/core/src/registry/check-internal-commands.test.ts:14, packages/core/src/registry/check-internal-commands.test.ts:42-45, packages/core/src/registry/check-kill-switch-declarations.test.ts:16, packages/core/src/registry/check-kill-switch-declarations.test.ts:22, packages/core/src/registry/check-kill-switch-declarations.test.ts:37, packages/core/src/registry/m2-compose-checks.test.ts:142 -->

## Steps

- **S1** The grammar check runs inside `buildRegistry`, before the entries are built.
- **S2** When an action part is mounted, its `internal` option must be absent or `true`; any other value would leave the command listed and reachable.
- **S3** After the action table is built, each internal action must be a command with `auth: 'policy'` that is not offline. All reasons go in one problem.
- **S4** A kill switch is an operator's stop, so it is a boolean flag of level `deployment`, `backend` or `tenant`. A caller can be anonymous and choose its key, so no key decides a kill switch.
- **S5** The default of a json flag is served as stored, so it must pass the flag's shape and come out unchanged.

<!-- src: packages/core/src/registry/build-registry.ts:110, packages/core/src/registry/action-option-problems.ts:12-39, packages/core/src/registry/check-internal-commands.ts:12-26, packages/core/src/registry/check-kill-switch-declarations.ts:7-27, packages/core/src/registry/check-json-flag-defaults.ts:8-30, packages/core/src/flags/json-flag-problem.ts:12-33 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/registry/check-internal-commands.ts:6-27 -->

## Where to go next

- [Check the identifier grammar of an app](check-the-identifier-grammar-of-an-app.md): ids and names of the app.
- [Compose modules into an app](compose-modules-into-an-app.md): how the first error refuses the app.
- [Check version changes of an app](check-version-changes-of-an-app.md): the check of the declared version changes.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
