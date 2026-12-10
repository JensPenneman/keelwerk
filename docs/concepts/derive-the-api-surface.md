# Derive the API surface

<!-- page: template=flow-page/1 head=a1eff492 -->

`deriveSurface` builds the surface (the app's public interface at one API version) from the app, with a hash and the problems it met.

<!-- src: packages/core/src/surface/derive-surface.ts:30-41, packages/core/src/runtime/answer-runtime-queries.ts:147-150 -->

Reached from: [@keelwerk/core](../../packages/core/README.md), [Answer a surface or capabilities request](answer-a-surface-or-capabilities-request.md); the action `core.introspect` calls it in [answer-runtime-queries.ts](../../packages/core/src/runtime/answer-runtime-queries.ts).

## Diagram

```mermaid
flowchart TD
  START(["A caller derives a surface"])
  S1{"API version known to the app?"}
  S2["Note unknownApiVersions"]
  S3["Select modules, apply contributions and conditions"]
  S4["Describe the entities"]
  S5{"A field build throws another error?"}
  S6["Describe the actions"]
  S7["Collect the errors"]
  S8["Collect the events"]
  S9["Collect the resolvers"]
  S10[["Derive a surface for an older version"]]
  S11[["Hash and report a surface"]]
  E1(["E1: passed through"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"yes"| E1
  S5 -->|"no"| S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 --> S11
  S11 --> E2
  click S10 href "derive-a-surface-for-an-older-version.md"
  click S11 href "hash-and-report-a-surface.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 ok
  class S10,S11 link
```

Links in the diagram: [Derive a surface for an older version](derive-a-surface-for-an-older-version.md), [Hash and report a surface](hash-and-report-a-surface.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | Building a field throws an error that is not a `TypeError`. | The error leaves `deriveSurface` unchanged. A `TypeError` is a problem instead. | none |
| E2 | `ok` | Every part is described, whatever problems were met. | The surface (`format`, `app`, `apiVersion`, `modules`, `entities`, `actions`, `errors`, `events`, `resolvers`, `hash`) and the list of problems. | [derive-surface.test.ts](../../packages/core/src/surface/derive-surface.test.ts): "the accounts module gives the golden surface"; [derive-surface.test.ts](../../packages/core/src/surface/derive-surface.test.ts): "swapped tuple order gives the same surface and the same hash" |

<!-- src: packages/core/src/surface/surface-entity-of.ts:64-71, packages/core/src/surface/derive-surface.ts:126-127, packages/core/src/surface/derive-surface.test.ts:79, packages/core/src/surface/derive-surface.test.ts:88 -->

## Steps

- **S1** The known versions are `app.api.dates`, or the core's own dates when the app has none.
- **S2** An unknown version adds the error problem `unknownApiVersions`. The derivation goes on and still returns a surface. Test: [derive-surface.test.ts](../../packages/core/src/surface/derive-surface.test.ts): "reports an API version the app does not have".
- **S3** The active modules are ordered; their contributions and conditional parts are applied, and the entity models follow.
- **S4** Entities sort by reference. A hidden field, a verifier field and `tenantId` are left out. A field that cannot be described is the error problem `unsurfacedFields`.
- **S5** Only a `TypeError` becomes a problem; any other error ends the derivation.
- **S6** Actions are sorted by reference. An app action introduced after the version is left out; core actions stay. An internal command is left out. An input or output schema that cannot be described is the error problem `unsurfacedSchemas`.
- **S7** Errors: the first definition of a code wins; another kind, message or data schema is `conflictingErrors`; an error an action lists and nobody defines is `undefinedErrors`.
- **S8** Events: a chain entity gets generated events, plus `erased` when it holds personal data; an event schema that cannot be described is `unsurfacedSchemas`.
- **S9** Resolvers: a principal resolver id must start with its module id and a dot (`foreignResolverIds`); one filled twice is `duplicateResolvers`; one that needs a runtime is the warning `undescribedResolvers`.
- **S10** The surface at an older version is derived by [Derive a surface for an older version](derive-a-surface-for-an-older-version.md).
- **S11** The hash is added over the body, see [Hash and report a surface](hash-and-report-a-surface.md). The result is the same for any module order.

<!-- src: packages/core/src/surface/derive-surface.ts:44-55, packages/core/src/surface/derive-surface.ts:56-62, packages/core/src/surface/derive-surface.ts:66-72, packages/core/src/surface/surface-entity-of.ts:54-71, packages/core/src/surface/derive-surface.ts:87-94, packages/core/src/surface/surface-action-of.ts:109-120, packages/core/src/surface/derive-surface.ts:95-103, packages/core/src/surface/declared-errors-of.ts:57-65, packages/core/src/surface/surface-errors-of.ts:64-75, packages/core/src/surface/surface-events-of.ts:28-50, packages/core/src/surface/security-descriptions-of.ts:24-33, packages/core/src/surface/security-descriptions-of.ts:60-69, packages/core/src/surface/security-descriptions-of.ts:79-88, packages/core/src/surface/derive-surface.ts:104-126, packages/core/src/surface/derive-surface.test.ts:204, packages/core/src/surface/derive-surface.test.ts:101 -->

## Settings and limits

- `snapshots`: option of `deriveSurface`, a list of storage track snapshots; without it no recorded member tags are used.
- Every entity lists the system fields `id`, `createdAt`, `updatedAt`, `archivedAt` and `version`.
- The module `app` is listed when an action belongs to it.

<!-- src: packages/core/src/surface/derive-surface.ts:69, packages/core/src/surface/surface-entity-of.ts:14-21, packages/core/src/surface/derive-surface.ts:109 -->

## Where to go next

- [Derive a surface for an older version](derive-a-surface-for-an-older-version.md): the changes an older version lacks.
- [Hash and report a surface](hash-and-report-a-surface.md): the hash and the composition report.
- [Answer a surface or capabilities request](answer-a-surface-or-capabilities-request.md): how a caller reads the surface.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
