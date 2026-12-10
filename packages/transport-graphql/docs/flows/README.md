# GraphQL transport flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/transport-graphql](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

The package has 26 flows, drawn as three maps that link each other. A box that ends in "(map)" stands for a whole group of flows; click it to jump to that map.

### Serving a request

The flows that answer a request, from the HTTP call to the execution and the subscription socket.

```mermaid
flowchart LR
  F1[["Answer a GraphQL request"]]
  F2[["Read a GraphQL request body"]]
  F3[["Read the parameters of a request"]]
  F4[["Check the documents of a request"]]
  F5[["Measure the selection of a request"]]
  F6[["Run a GraphQL operation"]]
  F7[["Run a command field"]]
  F8[["Resolve a node by id"]]
  F9[["Stream a subscription"]]
  F10[["Open a subscription socket"]]
  X1[["Life of an action call"]]
  X2[["Upgrade to a WebSocket"]]
  GR[["Reads and answers (map)"]]
  GB[["Set-up and build (map)"]]
  F1 --> F2
  F1 --> F3
  F1 --> F4
  F1 --> F6
  F2 --> F3
  F2 --> F1
  F3 --> F4
  F3 --> F1
  F4 --> F5
  F4 --> F6
  F4 --> F1
  F5 --> F4
  F6 --> F7
  F6 --> F8
  F6 --> F9
  F6 --> X1
  F7 --> X1
  F7 --> F6
  F8 --> X1
  F8 --> F6
  F9 --> F10
  F9 --> F6
  F10 --> F9
  F10 --> F3
  F10 --> F4
  GB --> F1
  GB --> F10
  X2 --> F10
  F6 --> GR
  F8 --> GR
  F7 --> GR
  F7 --> GB
  F9 --> GB
  F9 --> GR
  F1 --> GR
  F4 --> GR
  GB --> F7
  GB --> F9
  click F1 href "answer-a-graphql-request.md"
  click F2 href "read-a-graphql-request-body.md"
  click F3 href "read-the-parameters-of-a-request.md"
  click F4 href "check-the-documents-of-a-request.md"
  click F5 href "measure-the-selection-of-a-request.md"
  click F6 href "run-a-graphql-operation.md"
  click F7 href "run-a-command-field.md"
  click F8 href "resolve-a-node-by-id.md"
  click F9 href "stream-a-subscription.md"
  click F10 href "open-a-subscription-socket.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X2 href "../../../../docs/concepts/upgrade-to-a-websocket.md"
  click GR href "#reads-and-answers"
  click GB href "#set-up-and-build"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,GR,GB link
  class X1,X2 outside
```

Links in the map: [Answer a GraphQL request](answer-a-graphql-request.md), [Read a GraphQL request body](read-a-graphql-request-body.md), [Read the parameters of a request](read-the-parameters-of-a-request.md), [Check the documents of a request](check-the-documents-of-a-request.md), [Measure the selection of a request](measure-the-selection-of-a-request.md), [Run a GraphQL operation](run-a-graphql-operation.md), [Run a command field](run-a-command-field.md), [Resolve a node by id](resolve-a-node-by-id.md), [Stream a subscription](stream-a-subscription.md), [Open a subscription socket](open-a-subscription-socket.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md), [Reads and answers](#reads-and-answers), [Set-up and build](#set-up-and-build).

### Reads and answers

The flows that read rows for a node, a reference or a relation, and that shape the answer.

```mermaid
flowchart LR
  F13[["Read a referenced row"]]
  F14[["Read a to-many relation"]]
  F15[["Read one row by id"]]
  F16[["Map an answer to GraphQL form"]]
  F17[["Size a response"]]
  F18[["Choose the Accept for Yoga"]]
  F20[["Coerce a scalar value"]]
  GA[["Serving a request (map)"]]
  GB[["Set-up and build (map)"]]
  GA --> F16
  GA --> F13
  GA --> F14
  GA --> F15
  GA --> F17
  GA --> F20
  GA --> F18
  GB --> F20
  GB --> F13
  GB --> F14
  GB --> F15
  F13 --> GB
  F14 --> GB
  F15 --> GB
  click F13 href "read-a-referenced-row.md"
  click F14 href "read-a-to-many-relation.md"
  click F15 href "read-one-row-by-id.md"
  click F16 href "map-an-answer-to-graphql-form.md"
  click F17 href "size-a-response.md"
  click F18 href "choose-the-accept-for-yoga.md"
  click F20 href "coerce-a-scalar-value.md"
  click GA href "#serving-a-request"
  click GB href "#set-up-and-build"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F13,F14,F15,F16,F17,F18,F20,GA,GB link
```

Links in the map: [Read a referenced row](read-a-referenced-row.md), [Read a to-many relation](read-a-to-many-relation.md), [Read one row by id](read-one-row-by-id.md), [Map an answer to GraphQL form](map-an-answer-to-graphql-form.md), [Size a response](size-a-response.md), [Choose the Accept for Yoga](choose-the-accept-for-yoga.md), [Coerce a scalar value](coerce-a-scalar-value.md), [Serving a request](#serving-a-request), [Set-up and build](#set-up-and-build).

### Set-up and build

The flows that check, build and mount the schema, and close the endpoint.

```mermaid
flowchart LR
  F11[["Check a surface for GraphQL"]]
  F12[["Mount the GraphQL endpoint"]]
  F19[["Write the schema file"]]
  F21[["Build the schema of a surface"]]
  F22[["Build an entity type"]]
  F23[["Build the query fields of an action"]]
  F24[["Build a mutation field"]]
  F25[["Build a subscription field"]]
  F26[["Close the endpoint"]]
  GA[["Serving a request (map)"]]
  GR[["Reads and answers (map)"]]
  F11 --> F12
  F12 --> F11
  F12 --> GA
  GA --> F24
  GA --> F25
  F11 --> F21
  F11 --> F19
  F12 --> F26
  F12 --> F21
  F21 --> F11
  F21 --> F22
  F21 --> F23
  F21 --> F24
  F21 --> F25
  F21 --> GR
  F22 --> GR
  F23 --> GR
  GR --> F22
  GR --> F23
  F19 --> F11
  F19 --> F21
  F24 --> GA
  F25 --> GA
  F26 --> F12
  F26 --> GA
  click F11 href "check-a-surface-for-graphql.md"
  click F12 href "mount-the-graphql-endpoint.md"
  click F19 href "write-the-schema-file.md"
  click F21 href "build-the-schema-of-a-surface.md"
  click F22 href "build-an-entity-type.md"
  click F23 href "build-the-query-fields-of-an-action.md"
  click F24 href "build-a-mutation-field.md"
  click F25 href "build-a-subscription-field.md"
  click F26 href "close-the-endpoint.md"
  click GA href "#serving-a-request"
  click GR href "#reads-and-answers"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F11,F12,F19,F21,F22,F23,F24,F25,F26,GA,GR link
```

Links in the map: [Check a surface for GraphQL](check-a-surface-for-graphql.md), [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md), [Write the schema file](write-the-schema-file.md), [Build the schema of a surface](build-the-schema-of-a-surface.md), [Build an entity type](build-an-entity-type.md), [Build the query fields of an action](build-the-query-fields-of-an-action.md), [Build a mutation field](build-a-mutation-field.md), [Build a subscription field](build-a-subscription-field.md), [Close the endpoint](close-the-endpoint.md), [Serving a request](#serving-a-request), [Reads and answers](#reads-and-answers).

## Flows

<!-- table:flows package=transport-graphql (written by pnpm docs:tables) -->

| Flow                                                                          | Starts when                              | Endings                     |
| ----------------------------------------------------------------------------- | ---------------------------------------- | --------------------------- |
| [Answer a GraphQL request](answer-a-graphql-request.md)                       | A client calls the GraphQL path          | 6: 2 ok, 3 refused, 1 other |
| [Read a GraphQL request body](read-a-graphql-request-body.md)                 | A POST reaches the body step             | 6: 5 refused, 1 other       |
| [Read the parameters of a request](read-the-parameters-of-a-request.md)       | A parsed body reaches the check          | 7: 6 refused, 1 other       |
| [Check the documents of a request](check-the-documents-of-a-request.md)       | The parameters of a request pass         | 4: 3 refused, 1 other       |
| [Measure the selection of a request](measure-the-selection-of-a-request.md)   | The query texts of a request parse       | 8: 7 refused, 1 other       |
| [Run a GraphQL operation](run-a-graphql-operation.md)                         | A checked request reaches execution      | 5: 2 ok, 1 refused, 2 other |
| [Run a command field](run-a-command-field.md)                                 | A mutation field runs a command          | 4: 3 ok, 1 other            |
| [Resolve a node by id](resolve-a-node-by-id.md)                               | A query asks for node or nodes           | 7: 5 ok, 1 refused, 1 other |
| [Stream a subscription](stream-a-subscription.md)                             | A subscription field runs                | 4: 2 ok, 2 other            |
| [Open a subscription socket](open-a-subscription-socket.md)                   | A client upgrades to the GraphQL path    | 7: 4 refused, 3 other       |
| [Check a surface for GraphQL](check-a-surface-for-graphql.md)                 | The host checks an API surface           | 5: 1 ok, 4 other            |
| [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md)                   | The host mounts the transport            | 4: 1 ok, 3 other            |
| [Read a referenced row](read-a-referenced-row.md)                             | A reference object is selected           | 5: 3 ok, 1 refused, 1 other |
| [Read a to-many relation](read-a-to-many-relation.md)                         | A relation field is selected             | 3: 1 ok, 1 refused, 1 other |
| [Read one row by id](read-one-row-by-id.md)                                   | A query asks for an entity by id         | 4: 2 ok, 1 refused, 1 other |
| [Map an answer to GraphQL form](map-an-answer-to-graphql-form.md)             | Yoga finishes an execution result        | 2: 2 ok                     |
| [Size a response](size-a-response.md)                                         | Yoga hands over an answer                | 4: 4 ok                     |
| [Choose the Accept for Yoga](choose-the-accept-for-yoga.md)                   | A checked request reaches execution      | 3: 3 ok                     |
| [Write the schema file](write-the-schema-file.md)                             | The generator asks for the artifacts     | 4: 1 ok, 3 other            |
| [Coerce a scalar value](coerce-a-scalar-value.md)                             | A scalar meets a value                   | 3: 2 ok, 1 other            |
| [Build the schema of a surface](build-the-schema-of-a-surface.md)             | The check builds a schema                | 4: 1 ok, 3 other            |
| [Build an entity type](build-an-entity-type.md)                               | The build asks for an entity type        | 5: 2 ok, 3 other            |
| [Build the query fields of an action](build-the-query-fields-of-an-action.md) | The build asks for the fields of a query | 4: 4 ok                     |
| [Build a mutation field](build-a-mutation-field.md)                           | The build asks for a mutation field      | 2: 2 ok                     |
| [Build a subscription field](build-a-subscription-field.md)                   | The build asks for a subscription field  | 3: 1 ok, 2 other            |
| [Close the endpoint](close-the-endpoint.md)                                   | The host closes the endpoint             | 2: 2 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md), HTTP transport

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
