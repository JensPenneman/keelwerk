# Derive a surface for an older version

<!-- page: template=flow-page/1 head=a1eff492 -->

The version step turns the surface at the newest state into the surface an older API version shows, by undoing the changes that version lacks.

<!-- src: packages/core/src/surface/derive-version-surface.ts:143-161 -->

Reached from: [Derive the API surface](derive-the-api-surface.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A surface body reaches the version step"])
  S1["Find the changes the version lacks"]
  S2{"A change lacking or adopted by a date?"}
  S3["Undo lacking changes, newest first"]
  S4["Fill changedIn from the adopting dates"]
  S5["Recompute hashes of edited actions"]
  S6["Sort entities, actions and errors"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | No change is lacking at the version and no date up to it adopts a change that touches an action. | The same body object, so the bytes do not change. | [derive-version-surface.test.ts](../../packages/core/src/surface/derive-version-surface.test.ts): "an app without changes derives byte-identical surfaces" |
| E2 | `ok` | A change is lacking, or a date up to the version adopts a change that touches an action. | The body with the older names, `changedIn` filled and new hashes for edited actions. | [derive-version-surface.test.ts](../../packages/core/src/surface/derive-version-surface.test.ts): "the older version shows the older field, action ref and error code; the head shows the code"; [derive-version-surface.test.ts](../../packages/core/src/surface/derive-version-surface.test.ts): "changedIn lists the versions up to this one that adopt a change touching the action" |

<!-- src: packages/core/src/surface/derive-version-surface.ts:159-161, packages/core/src/surface/derive-version-surface.ts:236-242, packages/core/src/surface/derive-version-surface.test.ts:23, packages/core/src/surface/derive-version-surface.test.ts:67, packages/core/src/surface/derive-version-surface.test.ts:75 -->

## Steps

- **S1** The version changes the API version lacks are read; for every change a date up to this version adopts, the actions it touches are noted.
- **S2** Without a lacking change and without a noted action, the body is returned as it is.
- **S3** A renamed field shows its older name in the entity, the rows, selections and patches of its actions and its events. An added field is dropped. A removed field comes back as an optional `json` field marked deprecated. A renamed action shows its older reference and name. A renamed error code shows its older code, and codes that merge appear once.
- **S4** `changedIn` of an action lists the dates up to this version that adopt a change touching it. A later version never changes the surface of an earlier one.
- **S5** An action whose input or output was edited gets new `inputHash` and `outputHash` values.
- **S6** Entities, actions and errors sort by code point.

<!-- src: packages/core/src/surface/derive-version-surface.ts:120-135, packages/core/src/surface/derive-version-surface.ts:161, packages/core/src/surface/derive-version-surface.ts:21-48, packages/core/src/surface/derive-version-surface.ts:166-216, packages/core/src/surface/derive-version-surface.ts:218-235, packages/core/src/surface/derive-version-surface.ts:236-242, packages/core/src/surface/derive-version-surface.test.ts:87, packages/core/src/surface/derive-version-surface.test.ts:98, packages/core/src/surface/derive-version-surface.test.ts:118 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/surface/derive-version-surface.ts:153-161 -->

## Where to go next

- [Derive the API surface](derive-the-api-surface.md): the surface this step edits.
- [Define the API versions of an app](define-the-api-versions-of-an-app.md): where the dates and changes come from.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
