# The executor and governance integration tests on the local stack

ITCurationTaskRunTest and ITDelegatedClientAccessRequirementTest run against the local stack: an asynchronous submission through the intake and Cirro executors (registry, Upload Task consent, TaskRun, RFC 8693 exchange, status, completion, chain, run events), the exchange policy as ACT, a rejecting executor, ACT listing and cancelling runs, a traceparent, and a download under a delegated-client access requirement.

**PASS**, recorded 2026-12-14 06:47 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5951](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5951), [Synapse-Repository-Services#5952](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5952), [Synapse-Repository-Services#5953](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5953), [Synapse-Repository-Services#5954](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5954), [Synapse-Repository-Services#5955](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5955), [Synapse-Repository-Services#5956](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5956), [Synapse-Repository-Services#5957](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5957), [Synapse-Repository-Services#5958](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5958), [Synapse-Repository-Services#5959](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5959), [Synapse-Repository-Services#5960](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5960), [Synapse-Repository-Services#5964](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5964), [Synapse-Repository-Services#5965](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5965), [Synapse-Repository-Services#5966](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5966), [Synapse-Repository-Services#5969](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5969), [Synapse-Repository-Services#5970](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5970), [Synapse-Repository-Services#5972](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5972), [Synapse-Repository-Services#5973](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5973), [Synapse-Repository-Services#5974](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5974), [Synapse-Repository-Services#5975](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5975), [Synapse-Repository-Services#5977](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5977)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| rapid-infra | `534ccff686` |
| Synapse-Stack-Builder | `bd503f5122` |

[The whole session as a video](video.webm)

## 1. ./local/synapse it -Dit.test=ITCurationTaskRunTest,ITDelegatedClientAccessRequirementTest

![./local/synapse it -Dit.test=ITCurationTaskRunTest,ITDelegatedClientAccessRequirementTest](01-local-synapse-it-dit-test-itcurationtaskruntest-itdelegatedc.png)
