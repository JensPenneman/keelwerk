# Check version changes of an app

<!-- page: template=flow-page/1 head=a1eff492 -->

When an app is defined, keelwerk validates the version changes its API versions adopt, so a version never names a change that cannot be applied.

<!-- src: packages/core/src/registry/check-version-changes.ts:53-102, packages/core/src/registry/m2-compose-checks.ts:42 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Define the API versions of an app](define-the-api-versions-of-an-app.md), [Compose modules into an app](compose-modules-into-an-app.md).

## Diagram

```mermaid
flowchart TD
  START(["defineApp checks the version changes"])
  S1{"No version holds an app-level change?"}
  S2{"Every adopted id is registered?"}
  S3{"No change adopted twice?"}
  S4["Order the changes by adopting date"]
  S5{"Each change fits the names at its point?"}
  S6{"Each transform key names an action?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
```

## Endings

A version change is a step that maps an action's input, output or errors between API versions. The check collects every fault; each is a problem of severity `error` and refuses the app when it is composed.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | A version's `changes` list holds an object, an app-level change. | The problem `appVersionChangeUnavailable` with the date as reference: the version "declares an app-level change, which this release does not serve". | [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "appVersionChangeUnavailable: an object in changes" |
| E2 | `refused at set-up` | A version adopts an id that no module registers. | The problem `unknownVersionChange` with the id as reference. | [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "unknownVersionChange: an adopted id no module registers" |
| E3 | `refused at set-up` | Two versions adopt the same change. | The problem `versionChangeAdoptedTwice` naming the change and both dates. | [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "versionChangeAdoptedTwice" |
| E4 | `refused at set-up` | A change renames or removes an action, field or error code in a way that does not fit the names at its point. | The problem `invalidVersionChange` naming the change and the fault, with the order note. | [check-version-change-chain.test.ts](../../packages/core/src/registry/check-version-change-chain.test.ts): "a chain refuses a rename of a field the newer change already took away"; [check-version-change-chain.test.ts](../../packages/core/src/registry/check-version-change-chain.test.ts): "an added required field without a default or a transform is refused, once per creating action" |
| E5 | `refused at set-up` | A transform or fixture is keyed by a reference that is no action of the app at the change's point. | The problem `invalidVersionChange`: the change "names '<ref>' in a transform or fixture, which is not an action of the app". | [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "invalidVersionChange: a transform or fixture keyed by a ref that is no head action" |
| E6 | `continues` | Every check passes. | No problem; the app goes on to the other checks and to `composeApp`. | [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "the shelf fixture is clean"; [check-version-changes.test.ts](../../packages/core/src/registry/check-version-changes.test.ts): "a chained action rename is valid" |

<!-- src: packages/core/src/registry/check-version-changes.ts:63-71, packages/core/src/registry/check-version-changes.ts:72-81, packages/core/src/registry/check-version-changes.ts:82-93, packages/core/src/registry/check-version-change-chain.ts:75-165, packages/core/src/registry/check-version-changes.ts:18-45, packages/core/src/registry/check-version-changes.ts:96-100, packages/core/src/registry/check-version-changes.test.ts:33, packages/core/src/registry/check-version-changes.test.ts:38, packages/core/src/registry/check-version-changes.test.ts:43, packages/core/src/registry/check-version-changes.test.ts:53, packages/core/src/registry/check-version-changes.test.ts:90, packages/core/src/registry/check-version-changes.test.ts:107, packages/core/src/registry/check-version-change-chain.test.ts:69, packages/core/src/registry/check-version-change-chain.test.ts:124 -->

## Steps

- **S1** Each declared version is read in date order; the changes that are objects, not module change ids, are refused.
- **S2** Every string in `changes` is the id of a module's version change, `<module>.<key>`, and must be registered.
- **S3** The first version that adopts a change owns it; a later version that adopts it again is refused.
- **S4** All registered changes are ordered by the date that adopts them, a change nobody adopts last, then by module order, `since` and id.
- **S5** The changes are walked from the newest, each against the names as they stand at its point. A renamed or added field must exist there; an older or removed name must be free, not a system member, operator or relation. An action rename likewise. An added required field needs a declared default or an input transform for each action that creates rows with it. An older error code must be the module's own and unused at the head.
- **S6** Each key of a change's input or output transforms and each fixture must name an action as it is on the newer side of that change.

<!-- src: packages/core/src/registry/check-version-changes.ts:59-100, packages/core/src/api-versions/order-version-changes.ts:20-40, packages/core/src/registry/check-version-change-chain.ts:11-26, packages/core/src/registry/check-version-change-chain.ts:44-52 -->

## Settings and limits

- Names an older field cannot take: `id`, `version`, `createdAt`, `updatedAt`, `archivedAt`, `$masked`, `and`, `or` and `not`.

<!-- src: packages/core/src/registry/check-version-change-chain.ts:11-22 -->

## Where to go next

- [Define the API versions of an app](define-the-api-versions-of-an-app.md): how the dated versions are declared.
- [Compose modules into an app](compose-modules-into-an-app.md): a recorded error refuses the app.
- [Check an app before start](check-an-app-before-start.md): the other checks of a defined app.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
