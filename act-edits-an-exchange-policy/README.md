# ACT edits an executor client's exchange policy

An ACT member changes the access token lifetime in the exchange policy of the OAuth client of capture-act-relay, the capture's own executor, saves it, sees the change after a reload and in the API, then sets it back. rapid-infra's clients are left as they are.

**PASS**, recorded 2026-12-14 07:06 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3616](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3616), [Synapse-Repository-Services#5965](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5965), [Synapse-Repository-Services#5966](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5966), [synapse-web-monorepo#3609](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3609), [synapse-web-monorepo#3610](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3610)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. Task Executors: the capture's executor capture-act-relay, of OAuth client 100013, beside rapid-intake and cirro-qc-stub

![Task Executors: the capture's executor capture-act-relay, of OAuth client 100013, beside rapid-intake and cirro-qc-stub](01-task-executors-the-capture-s-executor-capture-act-relay-of-o.png)

## 2. The exchange policy of OAuth client 100013 as saved: scopes view, modify; access token lifetime 3600 s

![The exchange policy of OAuth client 100013 as saved: scopes view, modify; access token lifetime 3600 s](02-the-exchange-policy-of-oauth-client-100013-as-saved-scopes-v.png)

## 3. ACT changes the access token lifetime to 7200 s; Save Changes is enabled

![ACT changes the access token lifetime to 7200 s; Save Changes is enabled](03-act-changes-the-access-token-lifetime-to-7200-s-save-changes.png)

## 4. Saved and reloaded: the access token lifetime reads 7200 s

![Saved and reloaded: the access token lifetime reads 7200 s](04-saved-and-reloaded-the-access-token-lifetime-reads-7200-s.png)

## 5. The API reads the saved policy: accessTokenLifetimeSeconds 7200, modifiedBy 3412392 (local-act)

![The API reads the saved policy: accessTokenLifetimeSeconds 7200, modifiedBy 3412392 (local-act)](05-the-api-reads-the-saved-policy-accesstokenlifetimeseconds-72.png)

## 6. Set back: after another save and reload, the access token lifetime reads 3600 s again, as the API does

![Set back: after another save and reload, the access token lifetime reads 3600 s again, as the API does](06-set-back-after-another-save-and-reload-the-access-token-life.png)
