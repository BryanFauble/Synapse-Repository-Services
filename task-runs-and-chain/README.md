# A task's run history, and the chained QC run

The data manager opens the run history of the Upload Task 1016 (upload:capture-202612140655) and its SUCCEEDED run 24, then the QC task qc:example-source-local:capture-20261214065825 that run created from the task's next-task template, and that task's run on the Cirro stub, which names run 24 as its input and SUCCEEDS.

**PASS**, recorded 2026-12-14 07:01 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [synapse-web-monorepo#3603](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3603), [Synapse-Repository-Services#5958](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5958), [Synapse-Repository-Services#5960](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5960)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. The RAPID project's tasks: the Upload Task upload:capture-202612140655 and the QC task qc:example-source-local:capture-20261214065825 its run 24 created

![The RAPID project's tasks: the Upload Task upload:capture-202612140655 and the QC task qc:example-source-local:capture-20261214065825 its run 24 created](01-the-rapid-project-s-tasks-the-upload-task-upload-capture-202.png)

## 2. Task 1016's run history: 2 runs, each a submission by @local-contributor, COMPLETED SUCCEEDED

![Task 1016's run history: 2 runs, each a submission by @local-contributor, COMPLETED SUCCEEDED](02-task-1016-s-run-history-2-runs-each-a-submission-by-local-co.png)

## 3. Run 24's detail: batch capture-20261214065825, COMPLETED SUCCEEDED, with its events

![Run 24's detail: batch capture-20261214065825, COMPLETED SUCCEEDED, with its events](03-run-24-s-detail-batch-capture-20261214065825-completed-succe.png)

## 4. The chained QC task qc:example-source-local:capture-20261214065825's run history: one run, triggered when its input run completed

![The chained QC task qc:example-source-local:capture-20261214065825's run history: one run, triggered when its input run completed](04-the-chained-qc-task-qc-example-source-local-capture-20261214.png)

## 5. The QC run's detail: its input is run 24 of task 1016, and it COMPLETED SUCCEEDED

![The QC run's detail: its input is run 24 of task 1016, and it COMPLETED SUCCEEDED](05-the-qc-run-s-detail-its-input-is-run-24-of-task-1016-and-it-.png)

## 6. GET /curation/task/1019: the QC task, an External Execution task on cirro-qc-stub whose input is task 1016's run 24

![GET /curation/task/1019: the QC task, an External Execution task on cirro-qc-stub whose input is task 1016's run 24](06-get-curation-task-1019-the-qc-task-an-external-execution-tas.png)

## 7. GET /curation/task/1019/run/25: the QC run, COMPLETED SUCCEEDED

![GET /curation/task/1019/run/25: the QC run, COMPLETED SUCCEEDED](07-get-curation-task-1019-run-25-the-qc-run-completed-succeeded.png)
