# ACT reviews the registered executors and their exchange policies

An ACT member opens the Data Access Management dashboard's Task Executors tab: the registry lists rapid-infra's two executors, and each executor's OAuth client has an exchange policy that caps the scopes and token lifetimes of its runs.

**PASS**, recorded 2026-12-14 07:06 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3601](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3601), [synapse-web-monorepo#3616](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3616), [Synapse-Repository-Services#5951](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5951), [Synapse-Repository-Services#5965](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5965)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. Task Executors: rapid-intake (https, Upload) and cirro-qc-stub (cirro, External Execution), as registered

![Task Executors: rapid-intake (https, Upload) and cirro-qc-stub (cirro, External Execution), as registered](01-task-executors-rapid-intake-https-upload-and-cirro-qc-stub-c.png)

## 2. rapid-intake's OAuth client 100003: scopes view, download, modify; subject token 300 s, access token 86400 s, delegation 86400 s

![rapid-intake's OAuth client 100003: scopes view, download, modify; subject token 300 s, access token 86400 s, delegation 86400 s](02-rapid-intake-s-oauth-client-100003-scopes-view-download-modi.png)

## 3. cirro-qc-stub's OAuth client 100004: scopes view, modify; subject token 300 s, access token 3600 s, delegation 3600 s

![cirro-qc-stub's OAuth client 100004: scopes view, modify; subject token 300 s, access token 3600 s, delegation 3600 s](03-cirro-qc-stub-s-oauth-client-100004-scopes-view-modify-subje.png)
