# Recording c, d: the contributor submits a batch and follows its run

The contributor attests and submits a batch's sidecar from the Curator Dashboard; the run goes PENDING, RUNNING and SUCCEEDED on the rapid-intake executor, with its trace and every event from submission to token revocation.

**PASS**, recorded 2026-12-14 06:50 UTC on a local stack (`./local/synapse`), signed in as the contributor.

Proves: [synapse-web-monorepo#3603](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3603), [synapse-web-monorepo#3604](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3604), [synapse-web-monorepo#3605](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3605), [synapse-web-monorepo#3611](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3611), [synapse-web-monorepo#3614](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3614), [Synapse-Repository-Services#5953](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5953), [Synapse-Repository-Services#5954](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5954), [Synapse-Repository-Services#5956](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5956), [Synapse-Repository-Services#5957](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5957), [Synapse-Repository-Services#5969](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5969), [Synapse-Repository-Services#5973](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5973), [Synapse-Repository-Services#5975](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5975), [rapid-infra#62](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/62), [rapid-infra#63](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/63), [rapid-infra#64](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/64), [rapid-infra#65](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/65), [rapid-infra#76](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/76), [rapid-infra#77](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/77), [rapid-infra#81](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/81)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |
| SynapseWebClient | `97eb70e838` |

[The whole session as a video](video.webm)

## 1. The contributor's Curator Dashboard, with the Upload Task

![The contributor's Curator Dashboard, with the Upload Task](01-c-curator-dashboard.png)

## 2. The batch's sidecar chosen and the attestation given

![The batch's sidecar chosen and the attestation given](02-c-sidecar-attested.png)

## 3. Submitted: the run is PENDING

![Submitted: the run is PENDING](03-d-run-pending.png)

## 4. RUNNING on rapid-intake, reporting its progress

![RUNNING on rapid-intake, reporting its progress](04-d-run-running.png)

## 5. SUCCEEDED: its trace and its events, from submission to token revocation

![SUCCEEDED: its trace and its events, from submission to token revocation](05-d-run-succeeded.png)
