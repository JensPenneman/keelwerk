# Run a command field

<!-- page: template=flow-page/1 head=a1eff492 -->

A mutation field runs a command through the invoker and answers one member of its result union: success, a declared error, or an accepted receipt.

<!-- src: packages/transport-graphql/src/resolve/root-resolver.ts:72-127, packages/transport-graphql/src/resolve/invoke-action.ts:16-55 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Run a GraphQL operation](run-a-graphql-operation.md).

## Diagram

```mermaid
flowchart TD
  START(["A mutation field runs a command"])
  S1["Split commandId and prefer from input"]
  S2{"Does the input decode?"}
  S3{"Is the command id reserved?"}
  S4{"Is the command id a UUID or ULID?"}
  S5[["Life of an action call"]]
  S6{"Does the call succeed?"}
  S7{"Does the action declare the error?"}
  S8{"Did the call answer a receipt?"}
  E1(["E1: ok 200"])
  E2(["E2: passed through"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S7
  S2 -->|"yes"| S3
  S3 -->|"no"| S4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| S7
  S6 -->|"yes"| S8
  S7 -->|"yes"| E1
  S7 -->|"no"| E2
  S8 -->|"yes"| E3
  S8 -->|"no"| E4
  click S5 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1,E3,E4 ok
  class S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                          | The caller receives                                                                                 | Proved by                                                                                                                                                                                                                                      |
| --- | ---------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`             | The call fails with an error that the action lists among its declared errors. | 200 with the member `<Code>Error`: its data members, `code` and `message` of the caller's audience. | [commands.test.ts](../../test/commands.test.ts): "a declared error is a union member with its data"; [commands.test.ts](../../test/commands.test.ts): "a declared error carries the message of the caller audience, as every other error does" |
| E2  | `passed through` | The decode or the call fails with an error the action does not declare.       | The error in the GraphQL error form, with `extensions.code` of its kind and `extensions.keelwerk`.  | [failures.test.ts](../../test/failures.test.ts): "a throw inside the invoker is an internal error, never its message"                                                                                                                          |
| E3  | `ok`             | The invoker answers a receipt: an asynchronous command was accepted.          | 200 with the member `CommandAccepted`: `commandId` and `status`.                                    | [commands.test.ts](../../test/commands.test.ts): "the either command honours prefer ASYNC with CommandAccepted"                                                                                                                                |
| E4  | `ok`             | The command ran and wrote its answer.                                         | 200 with the member `<Name>Success`: `result` in its wire form and `commandId`.                     | [commands.test.ts](../../test/commands.test.ts): "a command answers its output and the command id it ran under"; [commands.test.ts](../../test/commands.test.ts): "a replayed command answers like the first run"                              |

<!-- src: packages/transport-graphql/src/resolve/invoke-action.ts:32, packages/core/src/ids/refuse-reserved-command-id.ts:11-18, packages/transport-graphql/src/resolve/invoke-action.ts:33-39, packages/transport-graphql/src/resolve/root-resolver.ts:57-70, packages/transport-graphql/src/resolve/root-resolver.ts:108-112, packages/transport-graphql/src/resolve/root-resolver.ts:114-120, packages/transport-graphql/src/resolve/root-resolver.ts:121-125, packages/transport-graphql/test/commands.test.ts:146, packages/transport-graphql/test/commands.test.ts:166, packages/transport-graphql/test/commands.test.ts:100, packages/transport-graphql/test/commands.test.ts:198, packages/transport-graphql/test/failures.test.ts:82, packages/transport-graphql/test/commands.test.ts:127, packages/transport-graphql/test/commands.test.ts:19, packages/transport-graphql/test/commands.test.ts:218 -->

## Steps

- **S1** The `input` argument holds the members of the command plus `commandId` and, for a command that runs either way, `prefer`. A command without a `commandId` gets a generated one.
- **S2** The input is decoded once, against the surface of the request's API version.
- **S3** The kernel's own form of command id is refused before the grammar of a caller's id applies.
- **S4** A caller's id is a UUID of version 4 or 7, or a ULID. The command id keys the receipt, so a repeat with the same id answers like the first run.
- **S5** The invoker runs the call under the request's session, with the transport set to `graphql`. Its common steps and their endings are listed on the linked page.
- **S6** After a command, the loaders of the request are cleared, so the other fields of the request read afresh.
- **S7** The union member of a declared error is named after the error code. Data that does not fit its node answers an internal error.
- **S8** The output is encoded once into its wire form; a cookie hint of the output adds a `Set-Cookie` header to the answer.

<!-- src: packages/transport-graphql/src/resolve/root-resolver.ts:28-43, packages/transport-graphql/src/resolve/root-resolver.ts:101-107, packages/transport-graphql/src/resolve/invoke-action.ts:29-51, packages/transport-graphql/src/resolve/root-resolver.ts:45-54, packages/transport-graphql/src/resolve/encode-output.ts:19-29, packages/transport-graphql/test/commands.test.ts:218, packages/transport-graphql/test/commands.test.ts:231 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/resolve/root-resolver.ts:80-127 -->

## Where to go next

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [Run a GraphQL operation](run-a-graphql-operation.md): the flow that runs this field.
- [Size a response](size-a-response.md): the answer gets a length.
- [Coerce a scalar value](coerce-a-scalar-value.md): the checks on keelwerk scalars.
- [Build a mutation field](build-a-mutation-field.md): how the field and its result union are built.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
