# Write the deprecation and sunset headers

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport turns the declared deprecation date and sunset date of a version or an action into the `Deprecation` and `Sunset` header values, and can read a `Sunset` value back.

<!-- src: packages/core/src/api-versions/deprecation-header-of.ts:4-7, packages/core/src/api-versions/sunset-header-of.ts:11-16, packages/core/src/api-versions/sunset-day-of-header.ts:10-26, packages/core/src/api-versions/declared-instant-of.ts:10-20 -->

Reached from: [Choose the API version](choose-the-api-version.md), [Retire an API version](retire-an-api-version.md), [List the deprecation notices of a call](list-the-deprecation-notices-of-a-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A transport or the CLI handles a declared date"])
  S1{"Which header is wanted?"}
  S2{"Text names an instant?"}
  S3{"Text names an instant?"}
  S4{"Text is an HTTP-date in GMT?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"write Deprecation"| S2
  S1 -->|"write Sunset"| S3
  S1 -->|"read Sunset back"| S4
  S2 -->|"yes"| E1
  S2 -->|"no"| E3
  S3 -->|"yes"| E2
  S3 -->|"no"| E3
  S4 -->|"yes"| E4
  S4 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | A `Deprecation` value is wanted and the declared `at` names an instant. | `@<seconds>`: the whole seconds since the epoch of that instant. | [deprecation-header-of.test.ts](../../packages/core/src/api-versions/deprecation-header-of.test.ts): "a calendar date is the seconds of the start of its UTC day"; "an instant with an offset is its own seconds" |
| E2 | `ok` | A `Sunset` value is wanted and the declared `sunset` names an instant. | An HTTP-date: 00:00:00 GMT of the UTC day after the sunset day, because the sunset date is the last day served. | [sunset-header-of.test.ts](../../packages/core/src/api-versions/sunset-header-of.test.ts): "a sunset date is the last day served: the header is 00:00:00 GMT of the next day"; "a text that carries a time counts by its UTC day" |
| E3 | `ok` | The declared text names no instant. | No value: the transport sends no header. | [deprecation-header-of.test.ts](../../packages/core/src/api-versions/deprecation-header-of.test.ts): "a text that names no instant gives no header"; [sunset-header-of.test.ts](../../packages/core/src/api-versions/sunset-header-of.test.ts): "a text that names no instant gives no header" |
| E4 | `ok` | A `Sunset` value is read back and it is an HTTP-date in GMT. | The sunset date, `YYYY-MM-DD`: the day before when the time is midnight, else the day of the value. | [sunset-day-of-header.test.ts](../../packages/core/src/api-versions/sunset-day-of-header.test.ts): "the header of a sunset date names that date again"; "a header that is not at midnight names its own day" |
| E5 | `ok` | The text is no HTTP-date, names an unknown month or an impossible day. | No date. | [sunset-day-of-header.test.ts](../../packages/core/src/api-versions/sunset-day-of-header.test.ts): "a text that is no HTTP-date names nothing" |

<!-- src: packages/core/src/api-versions/deprecation-header-of.ts:4-7, packages/core/src/api-versions/sunset-header-of.ts:11-16, packages/core/src/api-versions/declared-instant-of.ts:10-20, packages/core/src/api-versions/sunset-day-of-header.ts:10-26, packages/core/src/api-versions/deprecation-header-of.test.ts:5, packages/core/src/api-versions/deprecation-header-of.test.ts:9, packages/core/src/api-versions/deprecation-header-of.test.ts:14, packages/core/src/api-versions/sunset-header-of.test.ts:5, packages/core/src/api-versions/sunset-header-of.test.ts:11, packages/core/src/api-versions/sunset-header-of.test.ts:17, packages/core/src/api-versions/sunset-day-of-header.test.ts:6, packages/core/src/api-versions/sunset-day-of-header.test.ts:12, packages/core/src/api-versions/sunset-day-of-header.test.ts:16 -->

## Steps

- **S1** The HTTP transports and the CLI call these functions. One writer per header serves them all.
- **S2** A declared text names an instant when it is a calendar date, `YYYY-MM-DD`, or an instant with an offset such as `Z` or `+01:00`. A date is the start of its UTC day.
- **S3** A date-time without an offset, or any other text, names no instant, whatever the time zone of the process is.
- **S4** The reader accepts the one form the host writes: an HTTP-date in GMT. It uses no time zone of the process.

<!-- src: packages/core/src/api-versions/declared-instant-of.ts:3-20, packages/core/src/api-versions/sunset-header-of.ts:3-10, packages/core/src/api-versions/sunset-day-of-header.ts:4-9, packages/core/src/api-versions/is-calendar-date.ts:4-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/sunset-header-of.ts:11-16 -->

## Where to go next

- [List the deprecation notices of a call](list-the-deprecation-notices-of-a-call.md): the notices that go with the headers.
- [Choose the API version](choose-the-api-version.md): where the deprecation dates of a version come from.
- [Retire an API version](retire-an-api-version.md): what happens after the sunset.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
