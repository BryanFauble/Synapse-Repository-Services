# "Sign in with Synapse": the OAuth consent page and the token exchange

A third-party app sends a signed-in user to the stack's OAuth authorization endpoint, the local consent page; the user allows it, the app gets a code and exchanges it for tokens whose issuer is the stack.

**PASS**, recorded 2026-12-14 05:28 UTC on a local stack (`./local/synapse`), signed in as `local-contributor` (contributor).

Proves: [Synapse-Repository-Services#5961](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5961), [synapse-web-monorepo#3599](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3599)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The consent page at http://127.0.0.1:3010, the stack's authorization endpoint

![The consent page at http://127.0.0.1:3010, the stack's authorization endpoint](01-the-consent-page-at-http-127-0-0-1-3010-the-stack-s-authoriz.png)

## 2. Allowed: the app receives an authorization code

![Allowed: the app receives an authorization code](02-allowed-the-app-receives-an-authorization-code.png)

## 3. The app exchanges the code: the tokens are the stack's, for this user

![The app exchanges the code: the tokens are the stack's, for this user](03-the-app-exchanges-the-code-the-tokens-are-the-stack-s-for-th.png)
