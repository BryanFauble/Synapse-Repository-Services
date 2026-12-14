# synapseclient against the local stack

synapseclient, pointed at the stack with configPath, signs in, creates a project, uploads a file to LocalStack S3 and downloads it.

**PASS**, recorded 2026-12-14 05:28 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5949](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5949)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. A synapseclient session: sign in, project, upload, download

![A synapseclient session: sign in, project, upload, download](01-a-synapseclient-session-sign-in-project-upload-download.png)
