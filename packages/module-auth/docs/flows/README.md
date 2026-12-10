# Auth module flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/module-auth](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Sign up"]]
  F2[["Log in"]]
  F3[["Resolve a session"]]
  F4[["Change a password"]]
  F5[["Request a password reset"]]
  F6[["Deliver a password reset"]]
  F7[["Reset a password"]]
  F8[["Sign in with a passkey"]]
  F9[["Start a passkey registration"]]
  F10[["Finish a passkey registration"]]
  F11[["Issue a passkey link"]]
  F12[["Finish a link registration"]]
  F13[["Remove a passkey"]]
  F14[["Revoke sessions on deactivation"]]
  X1[["Life of an action call"]]
  X1 --> F1
  X1 --> F2
  X1 --> F4
  X1 --> F5
  X1 --> F6
  X1 --> F7
  X1 --> F8
  X1 --> F9
  X1 --> F10
  X1 --> F11
  X1 --> F12
  X1 --> F13
  F1 --> F2
  F2 --> F3
  F2 --> F4
  F3 --> F2
  F4 --> F2
  F5 --> F6
  F6 --> F7
  F7 --> F2
  F8 --> F3
  F9 --> F10
  F10 --> F8
  F11 --> F12
  F12 --> F3
  F13 --> F9
  F14 --> F3
  click F1 href "sign-up.md"
  click F2 href "log-in.md"
  click F3 href "resolve-a-session.md"
  click F4 href "change-a-password.md"
  click F5 href "request-a-password-reset.md"
  click F6 href "deliver-a-password-reset.md"
  click F7 href "reset-a-password.md"
  click F8 href "sign-in-with-a-passkey.md"
  click F9 href "start-a-passkey-registration.md"
  click F10 href "finish-a-passkey-registration.md"
  click F11 href "issue-a-passkey-link.md"
  click F12 href "finish-a-link-registration.md"
  click F13 href "remove-a-passkey.md"
  click F14 href "revoke-sessions-on-deactivation.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14 link
  class X1 outside
```

Links in the map: [Sign up](sign-up.md), [Log in](log-in.md), [Resolve a session](resolve-a-session.md), [Change a password](change-a-password.md), [Request a password reset](request-a-password-reset.md), [Deliver a password reset](deliver-a-password-reset.md), [Reset a password](reset-a-password.md), [Sign in with a passkey](sign-in-with-a-passkey.md), [Start a passkey registration](start-a-passkey-registration.md), [Finish a passkey registration](finish-a-passkey-registration.md), [Issue a passkey link](issue-a-passkey-link.md), [Finish a link registration](finish-a-link-registration.md), [Remove a passkey](remove-a-passkey.md), [Revoke sessions on deactivation](revoke-sessions-on-deactivation.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

<!-- src: packages/module-auth/src/module.generated.ts:82-188, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/actions/request-password-reset.ts:15-39, packages/module-auth/src/actions/revoke-subject.ts:15-52 -->

## Flows

<!-- table:flows package=module-auth (written by pnpm docs:tables) -->

| Flow                                                                        | Starts when                                      | Endings                     |
| --------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------- |
| [Sign up](sign-up.md)                                                       | A visitor calls auth.signUp                      | 5: 1 ok, 3 refused, 1 other |
| [Log in](log-in.md)                                                         | A person calls auth.login                        | 4: 1 ok, 2 refused, 1 other |
| [Resolve a session](resolve-a-session.md)                                   | A request reaches the session resolver           | 5: 1 refused, 4 other       |
| [Change a password](change-a-password.md)                                   | A person calls accounts.profile.changePassword   | 8: 1 ok, 6 refused, 1 other |
| [Request a password reset](request-a-password-reset.md)                     | A visitor calls auth.requestPasswordReset        | 2: 1 ok, 1 other            |
| [Deliver a password reset](deliver-a-password-reset.md)                     | A timer runs auth.deliverPasswordReset           | 5: 1 ok, 1 refused, 3 other |
| [Reset a password](reset-a-password.md)                                     | A visitor calls auth.resetPassword               | 4: 1 ok, 2 refused, 1 other |
| [Sign in with a passkey](sign-in-with-a-passkey.md)                         | A visitor calls auth.signInWithPasskey           | 6: 1 ok, 4 refused, 1 other |
| [Start a passkey registration](start-a-passkey-registration.md)             | A person calls auth.startPasskeyRegistration     | 6: 1 ok, 4 refused, 1 other |
| [Finish a passkey registration](finish-a-passkey-registration.md)           | A person calls auth.finishPasskeyRegistration    | 6: 1 ok, 4 refused, 1 other |
| [Issue a passkey link](issue-a-passkey-link.md)                             | An operator calls auth.issuePasskeyLink          | 5: 1 ok, 3 refused, 1 other |
| [Finish a link registration](finish-a-link-registration.md)                 | A visitor calls auth.finishLinkRegistration      | 6: 1 ok, 4 refused, 1 other |
| [Remove a passkey](remove-a-passkey.md)                                     | A person calls auth.credential.revoke            | 6: 1 ok, 4 refused, 1 other |
| [Revoke sessions on deactivation](revoke-sessions-on-deactivation.md)       | A profile is deactivated                         | 1: 1 ok                     |
| [Log out](log-out.md)                                                       | A person calls auth.logout                       | 3: 1 ok, 1 refused, 1 other |
| [Reauthenticate](reauthenticate.md)                                         | A person calls auth.reauthenticate               | 4: 1 ok, 2 refused, 1 other |
| [Extend a session](extend-a-session.md)                                     | A timer runs auth.extendSession                  | 7: 1 ok, 1 refused, 5 other |
| [Issue a reset link](issue-a-reset-link.md)                                 | An operator calls auth.issueResetLink            | 5: 1 ok, 3 refused, 1 other |
| [Start a passkey sign-in](start-a-passkey-sign-in.md)                       | A visitor calls auth.startPasskeySignIn          | 3: 1 ok, 1 refused, 1 other |
| [Start a link registration](start-a-link-registration.md)                   | A visitor calls auth.startLinkRegistration       | 5: 1 ok, 3 refused, 1 other |
| [Check a passkey link](check-a-passkey-link.md)                             | A visitor calls auth.checkPasskeyLink            | 3: 1 ok, 1 refused, 1 other |
| [Set a relying party](set-a-relying-party.md)                               | An operator calls auth.setRelyingParty           | 5: 1 ok, 3 refused, 1 other |
| [List passkeys](list-passkeys.md)                                           | A person calls auth.listPasskeys                 | 3: 1 ok, 1 refused, 1 other |
| [Ask who is calling](ask-who-is-calling.md)                                 | A person calls auth.whoami                       | 4: 2 ok, 1 refused, 1 other |
| [Rename a passkey](rename-a-passkey.md)                                     | A person calls auth.credential.rename            | 5: 1 ok, 3 refused, 1 other |
| [Revoke a session](revoke-a-session.md)                                     | A person calls auth.session.revoke               | 5: 2 ok, 2 refused, 1 other |
| [Revoke sessions](revoke-sessions.md)                                       | A timer runs auth.revokeSessions                 | 4: 2 ok, 1 refused, 1 other |
| [Register a profile](register-a-profile.md)                                 | A sign-up stores a credential                    | 3: 1 refused, 2 other       |
| [Link a profile](link-a-profile.md)                                         | A sign-up creates a profile                      | 4: 1 refused, 3 other       |
| [Link a passkey profile](link-a-passkey-profile.md)                         | A passkey credential is created                  | 4: 4 other                  |
| [Record a login](record-a-login.md)                                         | A credential records a login                     | 4: 4 other                  |
| [Sync an identifier](sync-an-identifier.md)                                 | A profile changes its address                    | 3: 1 refused, 2 other       |
| [Stream session events](stream-session-events.md)                           | A person calls auth.sessionEvents                | 5: 1 refused, 4 other       |
| [Limit attempts](limit-attempts.md)                                         | An action call is admitted                       | 2: 2 other                  |
| [Resolve a session from a reference](resolve-a-session-from-a-reference.md) | A job holds a session reference                  | 3: 3 other                  |
| [List sign-in methods](list-sign-in-methods.md)                             | The Accounts module asks for a profile's methods | 1: 1 other                  |
| [Reach auth data for an erasure](reach-auth-data-for-an-erasure.md)         | An erasure asks auth for data                    | 1: 1 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core

Flows of other packages that this package hands over to:

None.

<!-- src: packages/module-auth/src/module.generated.ts:82-188 -->
