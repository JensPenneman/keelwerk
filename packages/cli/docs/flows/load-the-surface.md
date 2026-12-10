# Load the surface

<!-- page: template=flow-page/1 head=a1eff492 -->

A command that builds its routes from the deployment gets the surface from the cache, revalidated with the deployment on every run.

<!-- src: packages/cli/src/context/load-surface.ts:19-50, packages/cli/src/surface-cache.ts:13-53 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Run the command line](run-the-command-line.md).

## Diagram

```mermaid
flowchart TD
  START(["A command needs the surface"])
  S1["Read the cached surface for the connection"]
  S2{"Completion, or no link?"}
  S3[["Retry an unreachable request"]]
  S4{"The request ends well?"}
  S5{"The deployment sent a new surface?"}
  S6{"The cache holds the surface?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  click S3 href "retry-an-unreachable-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3,E4,E5 ok
  class E2 err
  class S3 link
```

Links in the diagram: [Retry an unreachable request](retry-an-unreachable-request.md).

## Endings

| End | Result           | When                                                                             | The caller receives                                                        | Proved by                                                                                                                                  |
| --- | ---------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`             | The call is for completion, or there is no link.                                 | The cached surface, or none when nothing is cached; no request is sent.    | [completion.test.ts](../../test/completion.test.ts): "__complete answers from the cached surface without a network call"                   |
| E2  | `passed through` | The request fails after its tries, is interrupted, or is answered with an error. | The failure with its exit code: 10 when unreachable, 130 when interrupted. | [retries.test.ts](../../test/retries.test.ts): "when every attempt fails the command ends unavailable (10)"                                |
| E3  | `ok`             | The deployment sends a surface.                                                  | The new surface; it is stored under its hash.                              | [surface-cache.test.ts](../../test/surface-cache.test.ts): "the surface is cached by hash and revalidated with If-None-Match on every run" |
| E4  | `ok`             | The deployment answers 304 and the cache holds the surface.                      | The cached surface.                                                        | [surface-cache.test.ts](../../test/surface-cache.test.ts): "the surface is cached by hash and revalidated with If-None-Match on every run" |
| E5  | `ok`             | The deployment answers 304 and the cache holds no surface.                       | No surface.                                                                | `packages/cli/src/context/load-surface.ts:49`                                                                                              |

<!-- src: packages/cli/src/context/load-surface.ts:23-50, packages/cli/src/context/create-http-link.ts:139-153, packages/cli/test/completion.test.ts:17-34, packages/cli/test/retries.test.ts:44-50, packages/cli/test/surface-cache.test.ts:10-30, packages/cli/src/context/load-surface.ts:33-35, packages/cli/src/context/retry-unreachable.ts:23-28, packages/cli/src/context/load-surface.ts:45-47, packages/cli/src/context/load-surface.ts:42-43, packages/cli/src/context/retry-unreachable.ts:35-37 -->

## Steps

- **S1** The cache key is the URL, backend and tenant of the profile, joined with `|`. The index maps the key to a hash; the file of that hash holds the surface. An unreadable index or file counts as no cache.
- **S2** Completion never sends a request.
- **S3** The request is `GET /_keelwerk/v1/surface`. It carries `If-None-Match` with the cached hash, and none without a cache.
- **S4** The answer 200 holds a surface; the answer 304 holds none.
- **S5** A new surface is stored in a file named after its hash and in the index; both files have mode 0600.

<!-- src: packages/cli/src/context/load-surface.ts:9-11, packages/cli/src/surface-cache.ts:17-52, packages/cli/src/context/create-http-link.ts:139-153 -->

## Settings and limits

- `XDG_CACHE_HOME`: environment variable, the base of the cache; default `~/.cache`. The surfaces are under `keelwerk/surfaces/`.

<!-- src: packages/cli/src/context/cache-dir.ts:4-7, packages/cli/src/surface-cache.ts:14-16 -->

## Where to go next

- [Retry an unreachable request](retry-an-unreachable-request.md): the retries around the request.
- [Send a request over a link](send-a-request-over-a-link.md): how the link answers a request.
- [Call an action](call-an-action.md): the command that uses the surface.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
