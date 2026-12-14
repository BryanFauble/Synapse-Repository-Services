# A batch runs through rapid-infra's executors on the local stack

verify runs the stack's checks, then rapid-infra's local mode: a contributor's asynchronous submission starts an intake run on the rapid-intake executor (LocalStack Lambda), which SUCCEEDS and chains a QC run on the Cirro stub, which SUCCEEDS too; then no token is left in any history, log, span, record or state.

**PASS**, recorded 2026-12-14 06:48 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5951](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5951), [Synapse-Repository-Services#5954](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5954), [Synapse-Repository-Services#5956](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5956), [Synapse-Repository-Services#5957](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5957), [Synapse-Repository-Services#5958](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5958), [Synapse-Repository-Services#5963](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5963), [Synapse-Repository-Services#5975](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5975), [rapid-infra#65](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/65), [rapid-infra#68](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/68), [rapid-infra#72](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/72), [rapid-infra#73](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/73), [rapid-infra#81](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/81), [Synapse-Stack-Builder#1009](https://github.com/Sage-Bionetworks/Synapse-Stack-Builder/pull/1009)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| rapid-infra | `534ccff686` |
| Synapse-Stack-Builder | `bd503f5122` |

[The whole session as a video](video.webm)

## 1. ./local/synapse verify, with rapid-infra's local mode

![./local/synapse verify, with rapid-infra's local mode](01-local-synapse-verify-with-rapid-infra-s-local-mode.png)

## 2. No run token anywhere: tools/check_no_token.py --env local

![No run token anywhere: tools/check_no_token.py --env local](02-no-run-token-anywhere-tools-check-no-token-py-env-local.png)
