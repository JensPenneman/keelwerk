# @keelwerk/module-auth

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=module-auth (written by pnpm docs:tables) -->

| Category  | On npm | Needs                     | Works with                                                                 |
| --------- | ------ | ------------------------- | -------------------------------------------------------------------------- |
| ▲ Modules | yes    | [Core](../core/README.md) | [Accounts module](../module-accounts/README.md), [Live](../live/README.md) |

<!-- src: packages/module-auth/package.json:29-31, packages/module-auth/src/base.ts:19 -->

<!-- table:end -->

Sign-in for people: passwords, sessions and passkeys, with reset links, abuse limits and an operator's link that gives a person a first passkey.

<!-- src: packages/module-auth/src/module.generated.ts:82-111, packages/module-auth/src/actions/login.ts:17-85, packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132 -->

## Why use it

- A wrong password and an unknown identifier get the same answer at the same cost.
- A session token is shown once: no event, row or receipt holds its secret.
- A reset link works once, lasts 30 minutes and ends every session of the person.
- A reset request answers the same for a known and an unknown identifier.
- The last way to sign in cannot be removed, even by two removals at once.

<!-- src: packages/module-auth/test/alone.test.ts:54, packages/module-auth/test/secrecy.test.ts:54, packages/module-auth/test/reset-flow.test.ts:31, packages/module-auth/test/reset-flow.test.ts:42, packages/module-auth/test/reset-flow.test.ts:101, packages/module-auth/test/last-credential.postgres.test.ts:48 -->

## What it adds

### Actions

<!-- table:actions module=auth (written by pnpm docs:tables) -->

| Action                            | Kind             | Principal         | Runs    | What it does                                                                     |
| --------------------------------- | ---------------- | ----------------- | ------- | -------------------------------------------------------------------------------- |
| `accounts.profile.changePassword` | entity command   | `user`            | sync    | Replaces the caller's password, ends other sessions and rotates the current one. |
| `auth.checkPasskeyLink`           | query            | `not set`         | sync    | Tells the holder of a passkey link its subject and expiry.                       |
| `auth.credential.changes`         | generated query  | `not set`         | sync    | Lists the ids of credential rows changed since a state token.                    |
| `auth.credential.get`             | generated query  | `not set`         | sync    | Reads credential rows by id under the caller's read plan.                        |
| `auth.credential.query`           | generated query  | `not set`         | sync    | Lists the credential rows the caller may read, in pages.                         |
| `auth.credential.queryChanges`    | generated query  | `not set`         | sync    | Lists credential rows entering or leaving a query since a query state.           |
| `auth.credential.rename`          | entity command   | `not set`         | sync    | Names or renames a passkey; the list answers the name as `label`.                |
| `auth.credential.revoke`          | entity command   | `not set`         | sync    | Revokes a credential; a passkey needs a recent sign-in and another way in.       |
| `auth.deliverPasswordReset`       | internal command | `service`         | sync    | Issues a reset token and hands it to every delivery part.                        |
| `auth.extendSession`              | command          | `user`, `service` | sync    | Slides the idle expiry of a session from the instant of a request.               |
| `auth.finishLinkRegistration`     | command          | `not set`         | sync    | Registers a passkey by an operator's link and opens a session.                   |
| `auth.finishPasskeyRegistration`  | command          | `user`            | sync    | Stores the passkey a signed-in person created.                                   |
| `auth.issuePasskeyLink`           | command          | `operator`        | sync    | Issues a one-time passkey link, valid 15 minutes.                                |
| `auth.issueResetLink`             | command          | `operator`        | sync    | Returns a one-time reset token for an operator to pass on.                       |
| `auth.listPasskeys`               | query            | `user`            | sync    | Lists the caller's live passkeys, oldest first, without keys.                    |
| `auth.login`                      | command          | `not set`         | sync    | Checks a password and opens a session.                                           |
| `auth.logout`                     | command          | `user`            | sync    | Revokes the session the caller presented.                                        |
| `auth.reauthenticate`             | command          | `user`            | sync    | Confirms the password and refreshes the session's `authenticatedAt`.             |
| `auth.requestPasswordReset`       | command          | `not set`         | sync    | Sets a delivery timer and answers alike for every identifier.                    |
| `auth.resetPassword`              | command          | `not set`         | sync    | Spends a reset token, sets a new password and ends every session.                |
| `auth.resetToken.changes`         | generated query  | `not set`         | sync    | Lists the ids of reset token rows changed since a state token.                   |
| `auth.resetToken.get`             | generated query  | `not set`         | sync    | Reads reset token rows by id under the caller's read plan.                       |
| `auth.resetToken.query`           | generated query  | `not set`         | sync    | Lists the reset token rows the caller may read, in pages.                        |
| `auth.resetToken.queryChanges`    | generated query  | `not set`         | sync    | Lists reset token rows entering or leaving a query since a query state.          |
| `auth.revokeSessions`             | internal command | `service`         | sync    | Revokes up to 200 live sessions of a subject and repeats while pages are full.   |
| `auth.revokeSubject`              | internal command | `not set`         | async   | Revokes every credential of a subject, then starts the session revocation.       |
| `auth.session.changes`            | generated query  | `not set`         | sync    | Lists the ids of session rows changed since a state token.                       |
| `auth.session.get`                | generated query  | `not set`         | sync    | Reads session rows by id under the caller's read plan.                           |
| `auth.session.query`              | generated query  | `not set`         | sync    | Lists the session rows the caller may read, in pages.                            |
| `auth.session.queryChanges`       | generated query  | `not set`         | sync    | Lists session rows entering or leaving a query since a query state.              |
| `auth.session.revoke`             | entity command   | `not set`         | sync    | Revokes one session; a revoked session stays as it is.                           |
| `auth.sessionEvents`              | subscription     | `user`            | not set | Streams the caller's own session changes, as created or revoked.                 |
| `auth.setRelyingParty`            | command          | `operator`        | sync    | Sets the host and origins of the tenant's passkeys.                              |
| `auth.signInWithPasskey`          | command          | `not set`         | sync    | Finishes a passkey sign-in and opens a session.                                  |
| `auth.signUp`                     | command          | `not set`         | sync    | Creates a password credential under a new opaque subject.                        |
| `auth.startLinkRegistration`      | command          | `not set`         | sync    | Starts a passkey registration for the holder of a passkey link.                  |
| `auth.startPasskeyRegistration`   | command          | `user`            | sync    | Starts a passkey registration for a recently signed-in person.                   |
| `auth.startPasskeySignIn`         | command          | `not set`         | sync    | Answers a ceremony id and options for a passkey sign-in.                         |
| `auth.whoami`                     | query            | `user`            | sync    | Answers the caller's subject and, with a profile, the display name.              |

<!-- src: packages/module-auth/src/module.generated.ts:82-111, packages/module-auth/src/module.generated.ts:139-141, packages/module-auth/src/actions/revoke-subject.ts:15-18, packages/module-auth/src/actions/extend-session.ts:17-20, packages/module-auth/src/conditional/when-live/actions/session-events.ts:6-20, packages/module-auth/src/entities/credential.ts:3-57, packages/module-auth/src/entities/session.ts:3-23, packages/module-auth/src/entities/reset-token.ts:3-17 -->

<!-- table:end -->

### Data

<!-- table:entities module=auth (written by pnpm docs:tables) -->

| Entity              | Id prefix | History | Data subject | Table                 | What it holds                                                        |
| ------------------- | --------- | ------- | ------------ | --------------------- | -------------------------------------------------------------------- |
| `auth.ceremony`     | `cer`     | `state` | `subject`    | `auth__ceremony`      | One passkey ceremony that waits for the authenticator's answer.      |
| `auth.credential`   | `cred`    | `chain` | `subject`    | `auth__credential`    | One way to sign in: a password or a passkey.                         |
| `auth.passkeyLink`  | `plnk`    | `state` | `subject`    | `auth__passkey_link`  | An operator's one-time link to register a passkey.                   |
| `auth.relyingParty` | `rpty`    | `chain` | none         | `auth__relying_party` | The host and origins of the tenant's passkeys and its challenge key. |
| `auth.resetToken`   | `rtok`    | `state` | `subject`    | `auth__reset_token`   | A one-time password reset token.                                     |
| `auth.session`      | `sess`    | `state` | `subject`    | `auth__session`       | One opened session of a person.                                      |

<!-- src: packages/module-auth/src/entities/ceremony.ts:3-18, packages/module-auth/src/entities/credential.ts:3-4, packages/module-auth/src/entities/passkey-link.ts:3-12, packages/module-auth/src/entities/relying-party.ts:3-4, packages/module-auth/src/entities/reset-token.ts:3-12, packages/module-auth/src/entities/session.ts:3-18, packages/module-auth/migrations/own/0001-initial.ts:193, packages/module-auth/migrations/own/0001-initial.ts:393, packages/module-auth/migrations/own/0002-reset-token.ts:153, packages/module-auth/migrations/own/0003-passkeys.ts:156, packages/module-auth/migrations/own/0003-passkeys.ts:291, packages/module-auth/migrations/own/0004-passkey-links.ts:145 -->

<!-- table:end -->

`auth.ceremony` fields:

<!-- table:fields entity=auth.ceremony (written by pnpm docs:tables) -->

| Field        | Type                        | Details                                             | What it holds                           |
| ------------ | --------------------------- | --------------------------------------------------- | --------------------------------------- |
| `kind`       | `register` or `signIn`      | none                                                | Which ceremony this is.                 |
| `subject`    | subject                     | optional, `indexed`                                 | The person the ceremony is for.         |
| `challenge`  | string                      | up to 43 characters                                 | The challenge the authenticator signs.  |
| `rpId`       | string                      | up to 253 characters                                | The relying party id of the ceremony.   |
| `userHandle` | string                      | optional, `hidden`, `personal`, up to 43 characters | The user handle a new passkey carries.  |
| `expiresAt`  | instant                     | none                                                | When the ceremony ends.                 |
| `usedAt`     | instant                     | optional                                            | When the ceremony was used.             |
| `linkId`     | reference to a passkey link | optional                                            | The link a link ceremony was made from. |

<!-- src: packages/module-auth/src/entities/ceremony.ts:5-14 -->

<!-- table:end -->

`auth.credential` fields:

<!-- table:fields entity=auth.credential (written by pnpm docs:tables) -->

| Field            | Type                    | Details                                                           | What it holds                                               |
| ---------------- | ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `subject`        | subject                 | `indexed`                                                         | The owner of the credential, its data subject.              |
| `kind`           | `password` or `passkey` | none                                                              | Which way of signing in the row is.                         |
| `identifier`     | string                  | optional, email format, `personal`; unique among live passwords   | The address a password signs in with.                       |
| `verifier`       | verifier                | optional                                                          | The hash that proves the password.                          |
| `label`          | string                  | optional, last write wins                                         | A free label.                                               |
| `lastUsedAt`     | instant                 | optional, maskable                                                | The last sign-in with the credential.                       |
| `revokedAt`      | instant                 | optional                                                          | When the credential was revoked.                            |
| `linkPending`    | boolean                 | optional                                                          | Marks a password that waits for the profile of its sign-up. |
| `passkeyId`      | string                  | optional, `hidden`, `personal`, 1 to 1366 characters, `unique`    | The authenticator's id for the passkey.                     |
| `publicKey`      | string                  | optional, `hidden`, `personal`, 1 to 2048 characters              | The public key of the passkey.                              |
| `userHandle`     | string                  | optional, `hidden`, `personal`, 43 characters                     | The handle the authenticator holds for the person.          |
| `algorithm`      | integer                 | optional, `-257` to `-7`                                          | The signature algorithm of the key.                         |
| `signCount`      | integer                 | optional, `0` to `4294967295`                                     | The authenticator's signature counter.                      |
| `rpId`           | string                  | optional, up to 253 characters                                    | The relying party id the passkey is bound to.               |
| `aaguid`         | string                  | optional, UUID form                                               | The model id of the authenticator.                          |
| `transports`     | list                    | optional; `usb`, `nfc`, `ble`, `internal`, `hybrid`, `smart-card` | How the authenticator connects.                             |
| `backupEligible` | boolean                 | optional                                                          | Whether the passkey may be backed up.                       |
| `backedUp`       | boolean                 | optional                                                          | Whether the passkey is backed up.                           |
| `addedBy`        | `session` or `link`     | optional                                                          | How the passkey was registered.                             |
| `name`           | string                  | optional, `hidden`, `personal`, 1 to 60 characters                | The name a person gave the passkey.                         |
| `profileId`      | reference to a profile  | optional, with the Accounts module only                           | The profile of the person.                                  |

<!-- src: packages/module-auth/src/entities/credential.ts:5-45, packages/module-auth/src/conditional/when-accounts/condition.ts:5-8 -->

<!-- table:end -->

`auth.passkeyLink` fields:

<!-- table:fields entity=auth.passkeyLink (written by pnpm docs:tables) -->

| Field           | Type     | Details   | What it holds                      |
| --------------- | -------- | --------- | ---------------------------------- |
| `subject`       | subject  | `indexed` | The person the link is for.        |
| `publicId`      | string   | `unique`  | The public part of the link token. |
| `tokenVerifier` | verifier | none      | A keyed hash of the token secret.  |
| `expiresAt`     | instant  | none      | When the link stops working.       |
| `usedAt`        | instant  | optional  | When the link was used.            |

<!-- src: packages/module-auth/src/entities/passkey-link.ts:5-11 -->

<!-- table:end -->

`auth.relyingParty` fields:

<!-- table:fields entity=auth.relyingParty (written by pnpm docs:tables) -->

| Field          | Type            | Details                   | What it holds                          |
| -------------- | --------------- | ------------------------- | -------------------------------------- |
| `slot`         | `tenant`        | `unique`                  | The one row of the tenant.             |
| `rpId`         | string          | 1 to 253 characters       | The host name the passkeys belong to.  |
| `name`         | string          | 1 to 64 characters        | The display name of the relying party. |
| `origins`      | list of strings | up to 300 characters each | The origins that may ask for passkeys. |
| `challengeKey` | secret          | optional                  | The key that signs sign-in challenges. |

<!-- src: packages/module-auth/src/entities/relying-party.ts:5-11 -->

<!-- table:end -->

`auth.resetToken` fields:

<!-- table:fields entity=auth.resetToken (written by pnpm docs:tables) -->

| Field           | Type                      | Details   | What it holds                             |
| --------------- | ------------------------- | --------- | ----------------------------------------- |
| `subject`       | subject                   | `indexed` | The person the token is for.              |
| `credentialId`  | reference to a credential | none      | The password credential the token resets. |
| `publicId`      | string                    | `unique`  | The public part of the token.             |
| `tokenVerifier` | verifier                  | none      | A keyed hash of the token secret.         |
| `expiresAt`     | instant                   | none      | When the token stops working.             |
| `usedAt`        | instant                   | optional  | When the token was used or retired.       |

<!-- src: packages/module-auth/src/entities/reset-token.ts:5-12 -->

<!-- table:end -->

`auth.session` fields:

<!-- table:fields entity=auth.session (written by pnpm docs:tables) -->

| Field               | Type                      | Details                                    | What it holds                                  |
| ------------------- | ------------------------- | ------------------------------------------ | ---------------------------------------------- |
| `subject`           | subject                   | `indexed`                                  | The person of the session.                     |
| `credentialId`      | reference to a credential | none                                       | The credential that opened the session.        |
| `publicId`          | string                    | `unique`                                   | The public part of the session token.          |
| `tokenVerifier`     | verifier                  | none                                       | A keyed hash of the token secret.              |
| `authenticatedAt`   | instant                   | none                                       | When the person last proved a credential.      |
| `lastSeenAt`        | instant                   | none                                       | The last request the session was extended for. |
| `idleExpiresAt`     | instant                   | none                                       | When the session ends if it stays unused.      |
| `absoluteExpiresAt` | instant                   | none                                       | When the session ends at the latest.           |
| `revokedAt`         | instant                   | optional                                   | When the session was revoked.                  |
| `rotatedFrom`       | reference to a session    | optional                                   | The session a password change replaced.        |
| `userAgent`         | string                    | optional, up to 512 characters, `personal` | The client that opened the session.            |
| `address`           | string                    | optional, up to 64 characters, `personal`  | The remote address that opened the session.    |

<!-- src: packages/module-auth/src/entities/session.ts:5-18 -->

<!-- table:end -->

### Events

<!-- table:events module=auth (written by pnpm docs:tables) -->

| Event                      | Data                      | What it means                                                                |
| -------------------------- | ------------------------- | ---------------------------------------------------------------------------- |
| `auth.credential.loggedIn` | `at`                      | A password or a passkey signed in; a job then sets the profile's last login. |
| `auth.credential.revoked`  | `at`, `reason` (optional) | The credential was revoked.                                                  |
| `auth.credential.signedUp` | `displayName` (optional)  | A password credential was created by a sign-up.                              |

<!-- src: packages/module-auth/src/entities/credential.ts:46-50, packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:13-28 -->

<!-- table:end -->

### Rules

<!-- table:rules module=auth (written by pnpm docs:tables) -->

| Rule                                         | Effect | Applies to                            | Principal  | What it means                                                                     |
| -------------------------------------------- | ------ | ------------------------------------- | ---------- | --------------------------------------------------------------------------------- |
| `auth.accounts.profile.self`                 | allow  | reads of `accounts.profile`           | `user`     | A person reads their own profile, including `email` and `lastLoginAt`.            |
| `auth.accounts.profile.selfEdit`             | allow  | `update` of `accounts.profile`        | `user`     | A person changes the `displayName` and `locale` of their own profile.             |
| `auth.accounts.profile.selfPassword`         | allow  | `accounts.profile.changePassword`     | `user`     | A person changes the password of their own profile.                               |
| `auth.accounts.profile.sessionOnly`          | deny   | `accounts.profile.changePassword`     | `user`     | A person not signed in with a session, such as a key holder, changes no password. |
| `auth.accounts.profile.sharedCredential`     | allow  | reads of `accounts.profile`           | `user`     | A person reads a profile whose credential has their subject.                      |
| `auth.checkPasskeyLink.open`                 | allow  | `auth.checkPasskeyLink`               | public     | Any caller checks a passkey link.                                                 |
| `auth.credential.alreadyRevoked`             | deny   | `rename` and `revoke` of a credential | any        | A revoked credential is hidden from both commands.                                |
| `auth.credential.self`                       | allow  | reads of `auth.credential`            | `user`     | A person reads the `lastUsedAt` of their own credentials.                         |
| `auth.credential.selfRename`                 | allow  | `auth.credential.rename`              | `user`     | A person renames their own credential.                                            |
| `auth.credential.selfRevoke`                 | allow  | `auth.credential.revoke`              | `user`     | A person revokes their own credential.                                            |
| `auth.credential.sessionOnly`                | deny   | `rename` and `revoke` of a credential | `user`     | A person not signed in with a session renames and revokes nothing.                |
| `auth.extendSession.sessionOnly`             | deny   | `auth.extendSession`                  | `user`     | A person not signed in with a session extends nothing.                            |
| `auth.extendSession.signedIn`                | allow  | `auth.extendSession`                  | `user`     | A signed-in person extends their session.                                         |
| `auth.finishLinkRegistration.open`           | allow  | `auth.finishLinkRegistration`         | public     | Any caller finishes a link registration.                                          |
| `auth.finishPasskeyRegistration.sessionOnly` | deny   | `auth.finishPasskeyRegistration`      | `user`     | A person not signed in with a session registers no passkey.                       |
| `auth.finishPasskeyRegistration.signedIn`    | allow  | `auth.finishPasskeyRegistration`      | `user`     | A signed-in person finishes a registration.                                       |
| `auth.issuePasskeyLink.operator`             | allow  | `auth.issuePasskeyLink`               | `operator` | An operator issues passkey links.                                                 |
| `auth.issueResetLink.operator`               | allow  | `auth.issueResetLink`                 | `operator` | An operator issues reset links.                                                   |
| `auth.listPasskeys.sessionOnly`              | deny   | `auth.listPasskeys`                   | `user`     | A person not signed in with a session lists no passkeys.                          |
| `auth.listPasskeys.signedIn`                 | allow  | `auth.listPasskeys`                   | `user`     | A signed-in person lists their passkeys.                                          |
| `auth.login.open`                            | allow  | `auth.login`                          | public     | Any caller logs in.                                                               |
| `auth.logout.sessionOnly`                    | deny   | `auth.logout`                         | `user`     | A person not signed in with a session logs out nothing.                           |
| `auth.logout.signedIn`                       | allow  | `auth.logout`                         | `user`     | A signed-in person logs out.                                                      |
| `auth.reauthenticate.sessionOnly`            | deny   | `auth.reauthenticate`                 | `user`     | A person not signed in with a session reauthenticates nothing.                    |
| `auth.reauthenticate.signedIn`               | allow  | `auth.reauthenticate`                 | `user`     | A signed-in person reauthenticates.                                               |
| `auth.requestPasswordReset.open`             | allow  | `auth.requestPasswordReset`           | public     | Any caller requests a reset.                                                      |
| `auth.resetPassword.open`                    | allow  | `auth.resetPassword`                  | public     | Any caller spends a reset token.                                                  |
| `auth.session.selfSessions`                  | allow  | reads and `revoke` of `auth.session`  | `user`     | A person reads and revokes their own sessions.                                    |
| `auth.session.sessionOnly`                   | deny   | `revoke` of a session                 | `user`     | A person not signed in with a session revokes no session.                         |
| `auth.sessionEvents.signedIn`                | allow  | `auth.sessionEvents`                  | `user`     | A signed-in person subscribes to their session changes.                           |
| `auth.setRelyingParty.operator`              | allow  | `auth.setRelyingParty`                | `operator` | An operator sets the relying party.                                               |
| `auth.signInWithPasskey.open`                | allow  | `auth.signInWithPasskey`              | public     | Any caller finishes a passkey sign-in.                                            |
| `auth.signUp.open`                           | allow  | `auth.signUp`                         | public     | Any caller signs up.                                                              |
| `auth.startLinkRegistration.open`            | allow  | `auth.startLinkRegistration`          | public     | Any caller starts a link registration.                                            |
| `auth.startPasskeyRegistration.sessionOnly`  | deny   | `auth.startPasskeyRegistration`       | `user`     | A person not signed in with a session starts no registration.                     |
| `auth.startPasskeyRegistration.signedIn`     | allow  | `auth.startPasskeyRegistration`       | `user`     | A signed-in person starts a registration.                                         |
| `auth.startPasskeySignIn.open`               | allow  | `auth.startPasskeySignIn`             | public     | Any caller starts a passkey sign-in.                                              |
| `auth.whoami.signedIn`                       | allow  | `auth.whoami`                         | `user`     | A signed-in person asks who they are.                                             |

<!-- src: packages/module-auth/src/module.generated.ts:112-146, packages/module-auth/src/lib/signed-in-by-session.ts:9-11, packages/module-auth/src/contributions/to-accounts/policies/profile/self.ts:6-11, packages/module-auth/src/contributions/to-accounts/policies/profile/self-edit.ts:6-11, packages/module-auth/src/contributions/to-accounts/policies/profile/self-password.ts:6-10, packages/module-auth/src/contributions/to-accounts/policies/profile/session-only.ts:8-13, packages/module-auth/src/contributions/to-accounts/policies/profile/shared-credential.ts:6-10, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/policies/credential/self.ts:5-11, packages/module-auth/src/policies/credential/session-only.ts:8-13, packages/module-auth/src/policies/session/self-sessions.ts:5-10, packages/module-auth/src/conditional/when-live/policies/session-events/signed-in.ts:6-8, packages/module-auth/test/session-only.test.ts:24 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=auth (written by pnpm docs:tables) -->

| Part                                           | Kind                              | Plugs into                                                               | What it does                                                                                                    |
| ---------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `auth.session`                                 | principal resolver                | the core's `principalResolvers` extension point, filled through `toCore` | Turns a session cookie or bearer token into a person; see [Resolve a session](docs/flows/resolve-a-session.md). |
| `invocationMiddleware`                         | fill                              | the core's `invocationMiddleware` extension point                        | Charges the address and failure limits of sign-in, reset and passkey actions.                                   |
| `auth.addresses`                               | fill                              | the core's `erasureReach` extension point                                | Tells the erasure of a person which addresses and limit buckets name them.                                      |
| `auth.credentials`                             | fill                              | the Accounts module's `identityProviders` extension point                | Lists a profile's live credentials as password or passkey.                                                      |
| `resetDelivery`                                | extension point                   | filled by other modules                                                  | Receives the identifier, token and expiry of each reset link to deliver.                                        |
| `hashPassword`, `verifyPassword`               | services                          | other modules                                                            | Hash a password with a random salt and verify one; an absent verifier costs the same.                           |
| `registerProfile`                              | reaction, inline                  | `auth.credential.signedUp`, with the Accounts module                     | Creates the profile of a sign-up through `accounts.register`.                                                   |
| `linkProfile`                                  | reaction, inline                  | `accounts.profile.created`, with the Accounts module                     | Gives the sign-up's credential and sessions the new profile's id as subject.                                    |
| `linkPasskeyProfile`                           | reaction, inline                  | `auth.credential.created`, with the Accounts module                      | Sets the profile id on a new passkey.                                                                           |
| `recordLogin`                                  | reaction, async                   | `auth.credential.loggedIn`, with the Accounts module                     | Sets `lastLoginAt` on the profile unless it holds a newer time.                                                 |
| `syncIdentifier`                               | reaction, inline                  | `accounts.profile.changed`, with the Accounts module                     | Follows a changed profile address with the login identifier.                                                    |
| `revokeOnDeactivation`                         | reaction, inline                  | `accounts.profile.deactivated`, with the Accounts module                 | Starts `auth.revokeSubject` for the deactivated person.                                                         |
| `whenAccounts`                                 | condition                         | the optional Accounts module (`accounts`)                                | Adds `profileId` to the credential and the reactions above.                                                     |
| `whenLive`                                     | condition                         | the optional live contract                                               | Adds the subscription `auth.sessionEvents` and its rule.                                                        |
| `toAccounts`                                   | contribution                      | the Accounts module                                                      | Adds `lastLoginAt`, `emailVerifiedAt`, a `credentials` relation, `changePassword` and profile rules.            |
| `toCore`                                       | contribution                      | the core module                                                          | Carries the resolver, the admission rule and the erasure reach into core.                                       |
| `onTenantCreated`                              | lifecycle hook                    | tenant creation                                                          | Returns no writes; a tenant starts with no credentials.                                                         |
| `0001-initial` to `0005-sign-in-challenge-key` | migration, track `auth`           | the module's own tables                                                  | Create the six tables and add the passkey columns and the challenge key.                                        |
| `0001-initial`                                 | migration, track `auth->accounts` | the Accounts module's table                                              | Adds `last_login_at` and `email_verified_at` to the profile.                                                    |
| `0001-initial`                                 | migration, track `auth[accounts]` | the module's credential table                                            | Adds `profile_id` with an index and a foreign key.                                                              |

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:127-157, packages/module-auth/src/contributions/to-core/fills/erasure-reach.ts:16-40, packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:13-33, packages/module-auth/src/extension-points/reset-delivery.ts:17-23, packages/module-auth/src/services/hash-password.ts:4-8, packages/module-auth/src/services/verify-password.ts:5-8, packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-27, packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:22-61, packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:12-22, packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:13-28, packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:9-21, packages/module-auth/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:8-18, packages/module-auth/src/conditional/when-accounts/condition.ts:5-8, packages/module-auth/src/conditional/when-live/condition.ts:4, packages/module-auth/src/contributions/to-accounts/contribution.ts:5-14, packages/module-auth/src/lifecycle/on-tenant-created.ts:5, packages/module-auth/migrations/own/0001-initial.ts:423, packages/module-auth/migrations/to-accounts/0001-initial.ts:33, packages/module-auth/migrations/when-accounts/0001-initial.ts:43 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/module-auth @keelwerk/module-accounts`.

```ts
import { defineApp } from '@keelwerk/core';
import { accounts } from '@keelwerk/module-accounts';
import { auth } from '@keelwerk/module-auth';

export const both = defineApp({ id: 'both', modules: [accounts, auth] as const });
```

- Without the Accounts module the package works on its own: a credential has no profile.
- With the Accounts module, sign-up creates the profile and deactivating a person revokes their credentials and sessions.
- The extension point `resetDelivery` receives each reset link; with no part filling it, an operator passes a link on with `auth.issueResetLink`.

<!-- src: packages/module-auth/src/module.test-d.ts:203-204, packages/module-auth/test/with-accounts.test.ts:252, packages/module-auth/test/with-accounts.test.ts:34, packages/module-auth/test/with-accounts.test.ts:128, packages/module-auth/src/extension-points/reset-delivery.ts:17-23, packages/module-auth/src/actions/issue-reset-link.ts:11-29 -->

## Flows

<!-- table:flows package=module-auth (written by pnpm docs:tables) -->

| Flow                                                                                   | Starts when                                      | Endings                     |
| -------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------- |
| [Sign up](docs/flows/sign-up.md)                                                       | A visitor calls auth.signUp                      | 5: 1 ok, 3 refused, 1 other |
| [Log in](docs/flows/log-in.md)                                                         | A person calls auth.login                        | 4: 1 ok, 2 refused, 1 other |
| [Resolve a session](docs/flows/resolve-a-session.md)                                   | A request reaches the session resolver           | 5: 1 refused, 4 other       |
| [Change a password](docs/flows/change-a-password.md)                                   | A person calls accounts.profile.changePassword   | 8: 1 ok, 6 refused, 1 other |
| [Request a password reset](docs/flows/request-a-password-reset.md)                     | A visitor calls auth.requestPasswordReset        | 2: 1 ok, 1 other            |
| [Deliver a password reset](docs/flows/deliver-a-password-reset.md)                     | A timer runs auth.deliverPasswordReset           | 5: 1 ok, 1 refused, 3 other |
| [Reset a password](docs/flows/reset-a-password.md)                                     | A visitor calls auth.resetPassword               | 4: 1 ok, 2 refused, 1 other |
| [Sign in with a passkey](docs/flows/sign-in-with-a-passkey.md)                         | A visitor calls auth.signInWithPasskey           | 6: 1 ok, 4 refused, 1 other |
| [Start a passkey registration](docs/flows/start-a-passkey-registration.md)             | A person calls auth.startPasskeyRegistration     | 6: 1 ok, 4 refused, 1 other |
| [Finish a passkey registration](docs/flows/finish-a-passkey-registration.md)           | A person calls auth.finishPasskeyRegistration    | 6: 1 ok, 4 refused, 1 other |
| [Issue a passkey link](docs/flows/issue-a-passkey-link.md)                             | An operator calls auth.issuePasskeyLink          | 5: 1 ok, 3 refused, 1 other |
| [Finish a link registration](docs/flows/finish-a-link-registration.md)                 | A visitor calls auth.finishLinkRegistration      | 6: 1 ok, 4 refused, 1 other |
| [Remove a passkey](docs/flows/remove-a-passkey.md)                                     | A person calls auth.credential.revoke            | 6: 1 ok, 4 refused, 1 other |
| [Revoke sessions on deactivation](docs/flows/revoke-sessions-on-deactivation.md)       | A profile is deactivated                         | 1: 1 ok                     |
| [Log out](docs/flows/log-out.md)                                                       | A person calls auth.logout                       | 3: 1 ok, 1 refused, 1 other |
| [Reauthenticate](docs/flows/reauthenticate.md)                                         | A person calls auth.reauthenticate               | 4: 1 ok, 2 refused, 1 other |
| [Extend a session](docs/flows/extend-a-session.md)                                     | A timer runs auth.extendSession                  | 7: 1 ok, 1 refused, 5 other |
| [Issue a reset link](docs/flows/issue-a-reset-link.md)                                 | An operator calls auth.issueResetLink            | 5: 1 ok, 3 refused, 1 other |
| [Start a passkey sign-in](docs/flows/start-a-passkey-sign-in.md)                       | A visitor calls auth.startPasskeySignIn          | 3: 1 ok, 1 refused, 1 other |
| [Start a link registration](docs/flows/start-a-link-registration.md)                   | A visitor calls auth.startLinkRegistration       | 5: 1 ok, 3 refused, 1 other |
| [Check a passkey link](docs/flows/check-a-passkey-link.md)                             | A visitor calls auth.checkPasskeyLink            | 3: 1 ok, 1 refused, 1 other |
| [Set a relying party](docs/flows/set-a-relying-party.md)                               | An operator calls auth.setRelyingParty           | 5: 1 ok, 3 refused, 1 other |
| [List passkeys](docs/flows/list-passkeys.md)                                           | A person calls auth.listPasskeys                 | 3: 1 ok, 1 refused, 1 other |
| [Ask who is calling](docs/flows/ask-who-is-calling.md)                                 | A person calls auth.whoami                       | 4: 2 ok, 1 refused, 1 other |
| [Rename a passkey](docs/flows/rename-a-passkey.md)                                     | A person calls auth.credential.rename            | 5: 1 ok, 3 refused, 1 other |
| [Revoke a session](docs/flows/revoke-a-session.md)                                     | A person calls auth.session.revoke               | 5: 2 ok, 2 refused, 1 other |
| [Revoke sessions](docs/flows/revoke-sessions.md)                                       | A timer runs auth.revokeSessions                 | 4: 2 ok, 1 refused, 1 other |
| [Register a profile](docs/flows/register-a-profile.md)                                 | A sign-up stores a credential                    | 3: 1 refused, 2 other       |
| [Link a profile](docs/flows/link-a-profile.md)                                         | A sign-up creates a profile                      | 4: 1 refused, 3 other       |
| [Link a passkey profile](docs/flows/link-a-passkey-profile.md)                         | A passkey credential is created                  | 4: 4 other                  |
| [Record a login](docs/flows/record-a-login.md)                                         | A credential records a login                     | 4: 4 other                  |
| [Sync an identifier](docs/flows/sync-an-identifier.md)                                 | A profile changes its address                    | 3: 1 refused, 2 other       |
| [Stream session events](docs/flows/stream-session-events.md)                           | A person calls auth.sessionEvents                | 5: 1 refused, 4 other       |
| [Limit attempts](docs/flows/limit-attempts.md)                                         | An action call is admitted                       | 2: 2 other                  |
| [Resolve a session from a reference](docs/flows/resolve-a-session-from-a-reference.md) | A job holds a session reference                  | 3: 3 other                  |
| [List sign-in methods](docs/flows/list-sign-in-methods.md)                             | The Accounts module asks for a profile's methods | 1: 1 other                  |
| [Reach auth data for an erasure](docs/flows/reach-auth-data-for-an-erasure.md)         | An erasure asks auth for data                    | 1: 1 other                  |

<!-- src: packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/actions/login.ts:17-85, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:27-100, packages/module-auth/src/actions/request-password-reset.ts:15-39, packages/module-auth/src/actions/deliver-password-reset.ts:22-60, packages/module-auth/src/actions/reset-password.ts:16-56, packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/credential/revoke.ts:20-44, packages/module-auth/src/actions/revoke-subject.ts:15-52 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=auth (written by pnpm docs:tables) -->

| Code                             | Kind              | HTTP | Message                                                            |
| -------------------------------- | ----------------- | ---- | ------------------------------------------------------------------ |
| `auth.ceremony_invalid`          | `validation`      | 422  | This passkey ceremony is unknown, expired or already used.         |
| `auth.identifier_taken`          | `conflict`        | 409  | This identifier already has a password.                            |
| `auth.invalid_credentials`       | `unauthenticated` | 401  | Unknown identifier or wrong password.                              |
| `auth.last_credential`           | `conflict`        | 409  | This is the last way to sign in to this account.                   |
| `auth.link_invalid`              | `not_found`       | 404  | This passkey link is unknown, expired or already used.             |
| `auth.passkey_exists`            | `conflict`        | 409  | This subject already has a passkey.                                |
| `auth.passkey_refused`           | `validation`      | 422  | The passkey could not be verified.                                 |
| `auth.passkeys_not_configured`   | `forbidden`       | 403  | Passkeys are not set up for this tenant.                           |
| `auth.reauthentication_required` | `forbidden`       | 403  | Confirm your password or sign in again to change a credential.     |
| `auth.relying_party_in_use`      | `conflict`        | 409  | Passkeys are bound to the current relying party id.                |
| `auth.reset_token_invalid`       | `unauthenticated` | 401  | This reset link is invalid, expired or already used.               |
| `auth.too_many_records`          | `conflict`        | 409  | This subject has too many sessions or links to change in one step. |
| `auth.unknown_credential`        | `unauthenticated` | 401  | This passkey is not known here.                                    |

<!-- src: packages/module-auth/src/errors/ceremony-invalid.ts:3-6, packages/module-auth/src/errors/identifier-taken.ts:3-6, packages/module-auth/src/errors/invalid-credentials.ts:3-6, packages/module-auth/src/errors/last-credential.ts:3-6, packages/module-auth/src/errors/link-invalid.ts:3-6, packages/module-auth/src/errors/passkey-exists.ts:3-6, packages/module-auth/src/errors/passkey-refused.ts:3-6, packages/module-auth/src/errors/passkeys-not-configured.ts:3-6, packages/module-auth/src/errors/reauthentication-required.ts:3-6, packages/module-auth/src/errors/relying-party-in-use.ts:3-6, packages/module-auth/src/errors/reset-token-invalid.ts:3-6, packages/module-auth/src/errors/too-many-records.ts:3-6, packages/module-auth/src/errors/unknown-credential.ts:3-6 -->

<!-- table:end -->

<!-- table:error-codes package=module-auth (written by pnpm docs:tables) -->

| Code                             | HTTP | When                                                                                                                                                                              | Flows                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.ceremony_invalid`          | 422  | A passkey ceremony is unknown, expired, used, or does not fit the caller or the relying party.                                                                                    | [Sign in with a passkey](docs/flows/sign-in-with-a-passkey.md), [Finish a passkey registration](docs/flows/finish-a-passkey-registration.md), [Finish a link registration](docs/flows/finish-a-link-registration.md)                                                                                                                                             |
| `auth.identifier_taken`          | 409  | A live password already holds the identifier.                                                                                                                                     | [Sign up](docs/flows/sign-up.md)                                                                                                                                                                                                                                                                                                                                 |
| `auth.invalid_credentials`       | 401  | The identifier is unknown or the password is wrong.                                                                                                                               | [Log in](docs/flows/log-in.md), [Change a password](docs/flows/change-a-password.md)                                                                                                                                                                                                                                                                             |
| `auth.last_credential`           | 409  | Removing a passkey would leave no other way to sign in.                                                                                                                           | [Remove a passkey](docs/flows/remove-a-passkey.md)                                                                                                                                                                                                                                                                                                               |
| `auth.link_invalid`              | 404  | A passkey link is unknown, forged, used or expired.                                                                                                                               | [Finish a link registration](docs/flows/finish-a-link-registration.md)                                                                                                                                                                                                                                                                                           |
| `auth.passkey_exists`            | 409  | The subject holds a passkey and `allowExisting` is not true.                                                                                                                      | [Issue a passkey link](docs/flows/issue-a-passkey-link.md)                                                                                                                                                                                                                                                                                                       |
| `auth.passkey_refused`           | 422  | A passkey answer fails one of its checks.                                                                                                                                         | [Sign in with a passkey](docs/flows/sign-in-with-a-passkey.md), [Finish a passkey registration](docs/flows/finish-a-passkey-registration.md), [Finish a link registration](docs/flows/finish-a-link-registration.md)                                                                                                                                             |
| `auth.passkeys_not_configured`   | 403  | The tenant has no relying party.                                                                                                                                                  | [Start a passkey registration](docs/flows/start-a-passkey-registration.md)                                                                                                                                                                                                                                                                                       |
| `auth.reauthentication_required` | 403  | A passkey change or a password change needs a recent sign-in.                                                                                                                     | [Change a password](docs/flows/change-a-password.md), [Start a passkey registration](docs/flows/start-a-passkey-registration.md), [Remove a passkey](docs/flows/remove-a-passkey.md)                                                                                                                                                                             |
| `auth.reset_token_invalid`       | 401  | A reset token is forged, unknown, used or expired.                                                                                                                                | [Reset a password](docs/flows/reset-a-password.md)                                                                                                                                                                                                                                                                                                               |
| `auth.too_many_records`          | 409  | The person holds 25 passkeys, or a page of 1000 links or sessions is full.                                                                                                        | [Start a passkey registration](docs/flows/start-a-passkey-registration.md), [Finish a passkey registration](docs/flows/finish-a-passkey-registration.md), [Issue a passkey link](docs/flows/issue-a-passkey-link.md), [Finish a link registration](docs/flows/finish-a-link-registration.md)                                                                     |
| `auth.unknown_credential`        | 401  | No live passkey has the presented id.                                                                                                                                             | [Sign in with a passkey](docs/flows/sign-in-with-a-passkey.md)                                                                                                                                                                                                                                                                                                   |
| `core.forbidden`                 | 403  | The caller is not the kind of principal the rule admits, or registration is closed.                                                                                               | [Sign up](docs/flows/sign-up.md), [Change a password](docs/flows/change-a-password.md), [Start a passkey registration](docs/flows/start-a-passkey-registration.md), [Finish a passkey registration](docs/flows/finish-a-passkey-registration.md), [Issue a passkey link](docs/flows/issue-a-passkey-link.md), [Remove a passkey](docs/flows/remove-a-passkey.md) |
| `core.not_found`                 | 404  | The credential is not the caller's, or the profile has no password; a revoked credential is refused as core.forbidden (403) with the reason 'This credential is already revoked.' | [Change a password](docs/flows/change-a-password.md), [Remove a passkey](docs/flows/remove-a-passkey.md)                                                                                                                                                                                                                                                         |
| `core.not_implemented`           | 501  | An internal command is called from outside.                                                                                                                                       | [Deliver a password reset](docs/flows/deliver-a-password-reset.md)                                                                                                                                                                                                                                                                                               |
| `core.rate_limited`              | 429  | A person or a passkey opened too many sessions in the last minute.                                                                                                                | [Log in](docs/flows/log-in.md), [Change a password](docs/flows/change-a-password.md), [Sign in with a passkey](docs/flows/sign-in-with-a-passkey.md)                                                                                                                                                                                                             |
| `core.unauthenticated`           | 401  | A bearer session token is not accepted.                                                                                                                                           | [Resolve a session](docs/flows/resolve-a-session.md)                                                                                                                                                                                                                                                                                                             |
| `core.validation`                | 422  | A password has the wrong length.                                                                                                                                                  | [Sign up](docs/flows/sign-up.md), [Change a password](docs/flows/change-a-password.md), [Reset a password](docs/flows/reset-a-password.md)                                                                                                                                                                                                                       |

<!-- src: packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/actions/login.ts:17-85, packages/module-auth/src/actions/reset-password.ts:16-56, packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/credential/revoke.ts:20-44, packages/module-auth/src/lib/check-session-rate.ts:41-45, packages/module-auth/src/lib/check-password-length.ts:14-21 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` from the admission limits and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=auth (written by pnpm docs:tables) -->

| Setting                          | Type    | Range       | Default | What it sets                                                                                      |
| -------------------------------- | ------- | ----------- | ------- | ------------------------------------------------------------------------------------------------- |
| `minPasswordLength`              | integer | `8` to `64` | `15`    | The fewest characters of a new password.                                                          |
| `sessionIdleMinutes`             | integer | `5` or more | `720`   | Minutes a session stays valid without a request.                                                  |
| `sessionAbsoluteDays`            | integer | `1` or more | `30`    | Days after which a session ends, however active.                                                  |
| `reauthenticateWithinMinutes`    | integer | `1` or more | `10`    | How recent a sign-in must be to change a credential.                                              |
| `successfulLoginsPerMinute`      | integer | `1` or more | `6`     | Sessions one credential opens per minute through a login, a password change or a passkey sign-in. |
| `resetRequestsPerHour`           | integer | `1` or more | `3`     | Reset links delivered per credential per hour.                                                    |
| `addressAttemptsPerMinute`       | integer | `1` or more | `10`    | Attempts per minute per remote address, across the limited actions.                               |
| `ceremonyStartsPerMinute`        | integer | `1` or more | `60`    | Passkey registration starts of signed-in people per minute per tenant.                            |
| `identifierFailedAttempts`       | integer | `1` or more | `5`     | Failed attempts per identifier within the failure window.                                         |
| `identifierFailureWindowMinutes` | integer | `1` or more | `15`    | Minutes over which failed attempts per identifier are counted.                                    |

<!-- src: packages/module-auth/src/config.ts:4-30 -->

<!-- table:end -->

A backend sets them at creation, under `auth` in its settings, for example with the CLI flag `--settings`.

<!-- src: packages/cli/src/commands/backend/create.ts:17-19, packages/cli/src/commands/backend/create.ts:38-41, packages/core/src/control/create-backend.ts:75-103 -->

### Fixed limits

| Limit                        | Value                    | Applies to                                                                                       |
| ---------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------ |
| Live passkeys per person     | `25`                     | `auth.startPasskeyRegistration`, `auth.finishPasskeyRegistration`, `auth.finishLinkRegistration` |
| Password length              | at most `256` characters | `auth.signUp`, `auth.resetPassword`, `accounts.profile.changePassword`                           |
| Passkey name                 | `1` to `60` characters   | `auth.credential.rename`                                                                         |
| Origins of a relying party   | `1` to `8`               | `auth.setRelyingParty`                                                                           |
| Passkey ceremony lifetime    | `5` minutes              | the passkey registration and sign-in actions                                                     |
| Passkey link lifetime        | `15` minutes             | `auth.issuePasskeyLink`                                                                          |
| Reset token lifetime         | `30` minutes             | `auth.deliverPasswordReset`, `auth.issueResetLink`                                               |
| Idle extension interval      | `5` minutes              | the session resolver                                                                             |
| Credentials revoked per page | `1000`                   | `auth.revokeSubject`                                                                             |
| Sessions revoked per page    | `200`                    | `auth.revokeSessions`                                                                            |

<!-- src: packages/module-auth/src/lib/max-passkeys.ts:2, packages/module-auth/src/lib/max-password-length.ts:2, packages/module-auth/src/actions/credential/rename.ts:6, packages/module-auth/src/lib/relying-party-problem.ts:6, packages/module-auth/src/lib/ceremony-minutes.ts:2, packages/module-auth/src/lib/passkey-link-minutes.ts:2, packages/module-auth/src/lib/reset-token-minutes.ts:2, packages/module-auth/src/lib/extension-interval-minutes.ts:2, packages/module-auth/src/actions/revoke-subject.ts:5, packages/module-auth/src/actions/revoke-sessions.ts:5 -->

## Related packages

<!-- table:related package=module-auth (written by pnpm docs:tables) -->

| Package                                                                      | Relation   | What it adds here                                                                                  |
| ---------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                                                    | needs      | The module base, fields, commands, rules, extension points and services this module is built from. |
| [Accounts module](../module-accounts/README.md)                              | works with | Gives a sign-up its profile, shows sign-in methods and deactivates people.                         |
| [API keys module](../module-api-keys/README.md)                              | works with | A key is a person of another resolver, so the session-only rules refuse it credential changes.     |
| [Live](../live/README.md)                                                    | works with | Its live stream feeds `auth.sessionEvents`.                                                        |
| [Members module](../module-members/README.md)                                | used by    | Lists this module as a runtime dependency.                                                         |
| [@keelwerk-examples/app-portal](../../examples/portal/apps/portal/README.md) | used by    | Composes this module with the Accounts module and the REST transport into a complete example app.  |

<!-- src: packages/module-auth/package.json:29-31, packages/module-auth/src/base.ts:19, packages/module-auth/src/lib/signed-in-by-session.ts:9-11, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/src/conditional/when-live/actions/session-events.ts:6-20, packages/module-members/package.json:33, examples/portal/apps/portal/src/modules.ts:1-5 -->

<!-- table:end -->
