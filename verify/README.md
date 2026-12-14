# The stack proves itself: ./local/synapse verify

verify checks a file through LocalStack S3, a table through the workers, every queue, the web client, the sign-in app, a Lambda round trip, and that no call reached real AWS.

**PASS**, recorded 2026-12-14 05:27 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5948](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5948), [Synapse-Repository-Services#5949](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5949), [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950), [Synapse-Repository-Services#5961](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5961), [Synapse-Repository-Services#5962](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5962)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. ./local/synapse status

![./local/synapse status](01-local-synapse-status.png)

## 2. ./local/synapse verify passes every check

![./local/synapse verify passes every check](02-local-synapse-verify-passes-every-check.png)
