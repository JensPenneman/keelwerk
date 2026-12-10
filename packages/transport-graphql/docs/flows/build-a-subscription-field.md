# Build a subscription field

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscription adds one `Subscription` field that takes its input members and `after` and answers the event union `<Name>Event!`.

<!-- src: packages/transport-graphql/src/subscriptions/subscription-field-of.ts:10-31, packages/transport-graphql/src/subscriptions/event-type-of.ts:8-14 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Build the schema of a surface](build-the-schema-of-a-surface.md).

## Diagram

```mermaid
flowchart TD
  START(["The build asks for a subscription field"])
  S1{"Is the event output a shape?"}
  S2["Build the event union"]
  S3["Take the input members as arguments"]
  S4["Add the after argument"]
  S5["Attach the subscribe and resolve steps"]
  E1(["E1: refused at set-up"])
  E2(["E2: ok"])
  E3(["E3: refused at set-up"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"type names free"| S3
  S2 -->|"a fixed name taken"| E3
  S3 --> S4
  S4 --> S5
  S5 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1,E3 err
```

## Endings

| End | Result              | When                                                              | The caller receives                                                                                                                    | Proved by                                                                                                                                                                                                                                                                                                         |
| --- | ------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The event of the subscription is no shape.                        | `unsupportedShape`: The check reports "A subscription event must be a shape to join its event union."; the schema has no field for it. | [subscription-schema.test.ts](../../test/subscription-schema.test.ts): "a subscription whose event is no shape is unsupported"                                                                                                                                                                                    |
| E2  | `ok`                | The event is a shape.                                             | A field answering `<Name>Event!`, with `after` among its arguments.                                                                    | [subscription-schema.test.ts](../../test/subscription-schema.test.ts): "every subscription is a Subscription field answering <Name>Event!"; [subscription-schema.test.ts](../../test/subscription-schema.test.ts): "the event union is the item, StreamHead, StreamReset and StreamGap, and every item has state" |
| E3  | `refused at set-up` | A type of the subscription takes the name of a fixed stream type. | A problem with the code `nameCollision`.                                                                                               | [subscription-schema.test.ts](../../test/subscription-schema.test.ts): "a module type named StreamHead is a nameCollision"                                                                                                                                                                                        |

<!-- src: packages/transport-graphql/src/check/graphql-unsupported-shapes.ts:30-37, packages/transport-graphql/src/schema/draft-graphql-schema.ts:116-119, packages/transport-graphql/src/subscriptions/subscription-field-of.ts:15-30, packages/transport-graphql/src/schema/draft-graphql-schema.ts:128-154, packages/transport-graphql/test/subscription-schema.test.ts:57, packages/transport-graphql/test/subscription-schema.test.ts:23, packages/transport-graphql/test/subscription-schema.test.ts:37, packages/transport-graphql/test/subscription-schema.test.ts:77 -->

## Steps

- **S1** A subscription whose event is no shape gets no field in the draft; the check names it.
- **S2** The union holds `<Name>Item`, `StreamHead`, `StreamReset` and `StreamGap`. An item holds the members of the event and `state`, the token of the stream after it. A member called `state` is a collision.
- **S3** The arguments follow the same rules as the arguments of a query field.
- **S4** `after` resumes the stream from a state token. It replaces an input member of that name, so the field never has two.
- **S5** `subscribe` is the resolver that Stream a subscription describes. `resolve` throws a failure that ended the stream, so it answers as an error result.

<!-- src: packages/transport-graphql/src/schema/draft-graphql-schema.ts:116-119, packages/transport-graphql/src/subscriptions/event-type-of.ts:14-64, packages/transport-graphql/src/schema/action-args-of.ts:27-70, packages/transport-graphql/src/subscriptions/subscription-field-of.ts:17-23, packages/transport-graphql/src/schema/action-args-of.ts:40-41, packages/transport-graphql/src/subscriptions/subscription-field-of.ts:24-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/subscriptions/subscription-field-of.ts:11-31 -->

## Where to go next

- [Stream a subscription](stream-a-subscription.md): what the field does when a client subscribes.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): the build this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
