# Sign in to the web client through the sign-in app

The synapse.org web client sends a signed-out user to SageAccountWeb, which signs a seeded user in with no two-factor enrollment and returns them to the web client, signed in.

**PASS**, recorded 2026-12-14 05:58 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950), [Synapse-Repository-Services#5961](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5961), [synapse-web-monorepo#3599](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3599), [SynapseWebClient#6125](https://github.com/Sage-Bionetworks/SynapseWebClient/pull/6125)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The web client, signed out

![The web client, signed out](01-the-web-client-signed-out.png)

## 2. "Log in" opens the sign-in app on port 3000

!["Log in" opens the sign-in app on port 3000](02-log-in-opens-the-sign-in-app-on-port-3000.png)

## 3. The seeded user local-user signs in with a password

![The seeded user local-user signs in with a password](03-the-seeded-user-local-user-signs-in-with-a-password.png)

## 4. Signed in, with no two-factor enrollment page

![Signed in, with no two-factor enrollment page](04-signed-in-with-no-two-factor-enrollment-page.png)

## 5. Back on the web client, signed in

![Back on the web client, signed in](05-back-on-the-web-client-signed-in.png)
