# A contributor submits a batch, validated by an asynchronous job

The contributor uploads a batch's files with the STS folder's credentials (rapid-infra's make_fixtures.py and the AWS CLI on LocalStack), then submits its sidecar to the Upload Task 1016 (upload:capture-202612140655) on the Curator Dashboard's submit page. Synapse validates the submission in an asynchronous job, which the page polls; the job starts a run on rapid-intake (LocalStack Lambda), which the page follows until it SUCCEEDS.

**PASS**, recorded 2026-12-14 06:58 UTC on a local stack (`./local/synapse`), signed in as `local-contributor` (contributor).

Proves: [synapse-web-monorepo#3604](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3604), [synapse-web-monorepo#3611](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3611), [Synapse-Repository-Services#5953](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5953), [Synapse-Repository-Services#5974](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5974), [Synapse-Repository-Services#5975](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5975), [rapid-infra#81](https://github.com/Sage-Bionetworks-IT/rapid-infra/pull/81)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. The contributor's Curator Dashboard lists the Upload Task upload:capture-202612140655

![The contributor's Curator Dashboard lists the Upload Task upload:capture-202612140655](01-the-contributor-s-curator-dashboard-lists-the-upload-task-up.png)

## 2. The submit page with batch capture-20261214065825's sidecar uploaded and the attestation checked

![The submit page with batch capture-20261214065825's sidecar uploaded and the attestation checked](02-the-submit-page-with-batch-capture-20261214065825-s-sidecar-.png)

## 3. Submitted: the page waits while Synapse validates the submission in an asynchronous job

![Submitted: the page waits while Synapse validates the submission in an asynchronous job](03-submitted-the-page-waits-while-synapse-validates-the-submiss.png)

## 4. The job accepted the batch and started a run on rapid-intake, which the page opens

![The job accepted the batch and started a run on rapid-intake, which the page opens](04-the-job-accepted-the-batch-and-started-a-run-on-rapid-intake.png)

## 5. The run COMPLETED, SUCCEEDED

![The run COMPLETED, SUCCEEDED](05-the-run-completed-succeeded.png)

## 6. GET /asynchronous/job/20, the submission's job, which the page polled 4 times PROCESSING, then COMPLETE: its response is run 24 of batch capture-20261214065825

![GET /asynchronous/job/20, the submission's job, which the page polled 4 times PROCESSING, then COMPLETE: its response is run 24 of batch capture-20261214065825](06-get-asynchronous-job-20-the-submission-s-job-which-the-page-.png)

## 7. GET /curation/task/1016/run/24: SUBMISSION by the contributor, run as the data manager, COMPLETED SUCCEEDED

![GET /curation/task/1016/run/24: SUBMISSION by the contributor, run as the data manager, COMPLETED SUCCEEDED](07-get-curation-task-1016-run-24-submission-by-the-contributor-.png)
