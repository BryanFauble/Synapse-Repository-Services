# Recording e: the chained QC task, its run, and a manual run

The SUCCEEDED intake run created a QC task whose run on the Cirro stub SUCCEEDED; the data manager starts it again by hand, and that MANUAL run SUCCEEDS too.

**PASS**, recorded 2026-12-14 06:50 UTC on a local stack (`./local/synapse`), signed in as the dataManager.

Proves: [synapse-web-monorepo#3603](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3603), [synapse-web-monorepo#3605](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3605), [Synapse-Repository-Services#5958](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5958), [Synapse-Repository-Services#5959](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5959), [rapid-infra#68](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/68)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |
| SynapseWebClient | `97eb70e838` |

[The whole session as a video](video.webm)

## 1. The task list, with the chained QC task

![The task list, with the chained QC task](01-e-task-list-with-qc-task.png)

## 2. The QC task's runs

![The QC task's runs](02-e-qc-run-history.png)

## 3. Its run on cirro-qc-stub SUCCEEDED

![Its run on cirro-qc-stub SUCCEEDED](03-e-qc-run-succeeded.png)

## 4. Before starting it again by hand

![Before starting it again by hand](04-f-qc-runs-before-start.png)

## 5. The MANUAL run SUCCEEDED, with its trace and events

![The MANUAL run SUCCEEDED, with its trace and events](05-f-qc-manual-run-succeeded.png)
