# Hash and report a surface

<!-- page: template=flow-page/1 head=a1eff492 -->

Three functions describe a surface: `surfaceHash` fingerprints a value, `compositionReport` lists what the composition did, and `surfaceProblemsOf` lists the problems a surface meets.

<!-- src: packages/core/src/surface/surface-hash.ts:4-7, packages/core/src/surface/composition-report.ts:34-40, packages/core/src/surface/surface-problems-of.ts:7-16 -->

Reached from: [Derive the API surface](derive-the-api-surface.md), [@keelwerk/core](../../packages/core/README.md); the action `core.composition` answers with the report, and `defineApp` calls `surfaceProblemsOf` in [define-app.ts](../../packages/core/src/dsl/define-app.ts).

## Diagram

```mermaid
flowchart TD
  START(["A caller needs a hash, report or problems"])
  S1{"Which result is asked for?"}
  S2["Write the value in canonical form"]
  S3["Hash it with SHA-256"]
  S4["List modules, contributions, points and rules"]
  S5["Copy the registry problems and sort them"]
  S6{"Registry holds an error problem?"}
  S7["Derive the surface at each API version"]
  S8["Keep the error problems, each once"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"hash"| S2
  S1 -->|"report"| S4
  S1 -->|"problems"| S6
  S2 --> S3
  S3 --> E1
  S4 --> S5
  S5 --> E2
  S6 -->|"yes"| E3
  S6 -->|"no"| S7
  S7 --> S8
  S8 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | `surfaceHash` gets a value. | The text `sha256-` and 43 base64url characters; the same value gives the same text whatever its key order. | [derive-surface.test.ts](../../packages/core/src/surface/derive-surface.test.ts): "the accounts module gives the golden surface"; [derive-surface.test.ts](../../packages/core/src/surface/derive-surface.test.ts): "deriving twice gives the same bytes; the hash changes with the content" |
| E2 | `ok` | `compositionReport` gets a registry. | A document with the sorted modules, contributions, extension points, rules and problems; the same for another module order. | [composition-report.test.ts](../../packages/core/src/surface/composition-report.test.ts): "lists the modules with their requires and optional lists"; [composition-report.test.ts](../../packages/core/src/surface/composition-report.test.ts): "is the same for another tuple order" |
| E3 | `ok` | The registry already holds an error problem, so `surfaceProblemsOf` derives nothing. | An empty list. | none |
| E4 | `ok` | The registry holds no error problem. | The error problems of every API version, each code, reference and module once. | [security-descriptions-of.test.ts](../../packages/core/src/surface/security-descriptions-of.test.ts): "the problems defineApp refuses on include a module that declares the id of another module" |

<!-- src: packages/core/src/surface/surface-hash.ts:5-7, packages/core/src/surface/derive-surface.test.ts:79, packages/core/src/surface/derive-surface.test.ts:95, packages/core/src/surface/composition-report.ts:40-112, packages/core/src/surface/composition-report.test.ts:14, packages/core/src/surface/composition-report.test.ts:53, packages/core/src/surface/surface-problems-of.ts:17, packages/core/src/surface/surface-problems-of.ts:18-26, packages/core/src/surface/security-descriptions-of.test.ts:65 -->

## Steps

- **S1** `deriveSurface` calls `surfaceHash` on the body. `core.composition` calls `compositionReport`. `defineApp` calls `surfaceProblemsOf`.
- **S2** The value is written as canonical JSON (RFC 8785), so key order never shows.
- **S3** The SHA-256 digest is written in base64url and prefixed with `sha256-`.
- **S4** Modules, contributions, extension points with their fillers, and the effective rules are listed. A contribution that is not active names why in `droppedBecause`. A rule shows which of `where`, `check` and `when` it has, and `public: true` when it says so.
- **S5** The registry's problems are copied and sorted by code, then by reference.
- **S6** An error problem in the registry means the registry is incomplete, so no surface is derived. Warnings do not stop the derivation.
- **S7** The surface is derived at each API version of the app, or at each core version when the app has none.
- **S8** Warnings are dropped. A problem with the same code, reference and module is kept once.

<!-- src: packages/core/src/surface/derive-surface.ts:126, packages/core/src/runtime/answer-runtime-queries.ts:166-169, packages/core/src/dsl/define-app.ts:92, packages/core/src/surface/surface-hash.ts:6, packages/core/src/surface/composition-report.ts:40-106, packages/core/src/surface/composition-report.ts:107-111, packages/core/src/surface/surface-problems-of.ts:7-26, packages/core/src/surface/composition-report.ts:95, packages/core/src/surface/composition-report-document.ts:54-55 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/surface/surface-problems-of.ts:13-27 -->

## Where to go next

- [Derive the API surface](derive-the-api-surface.md): the surface that is hashed.
- [Answer a surface or capabilities request](answer-a-surface-or-capabilities-request.md): how a caller reads the surface.
- [Define the API versions of an app](define-the-api-versions-of-an-app.md): the versions the problems are collected for.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
