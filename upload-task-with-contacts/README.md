# A data manager saves an Upload Task with its heartbeat and error contact

The data manager fills in a new Upload Task on the RAPID project in synapse-react-client's Upload Task form: the rapid-intake executor, whose registration and scopes the form previews, a heartbeat timeout, an error contact and a chained QC task on the Cirro stub, consents to the executors acting as them, and saves. The saved task reopens with the same values, and the REST API returns them.

**PASS**, recorded 2026-12-14 06:56 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [synapse-web-monorepo#3602](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3602), [synapse-web-monorepo#3617](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3617), [Synapse-Repository-Services#5952](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5952), [Synapse-Repository-Services#5970](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5970), [Synapse-Repository-Services#5971](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5971)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. The Upload Task form on the RAPID project syn9602620: the task upload:capture-202612140655, its assignee @local-contributor, source and storage location

![The Upload Task form on the RAPID project syn9602620: the task upload:capture-202612140655, its assignee @local-contributor, source and storage location](01-the-upload-task-form-on-the-rapid-project-syn9602620-the-tas.png)

## 2. Its data, submissions and report folders, the sidecar schema, and the executor rapid-intake, previewed with its scopes

![Its data, submissions and report folders, the sidecar schema, and the executor rapid-intake, previewed with its scopes](02-its-data-submissions-and-report-folders-the-sidecar-schema-a.png)

## 3. A heartbeat timeout of 1800 seconds, @local-act as error contact, and a chained QC task on cirro-qc-stub

![A heartbeat timeout of 1800 seconds, @local-act as error contact, and a chained QC task on cirro-qc-stub](03-a-heartbeat-timeout-of-1800-seconds-local-act-as-error-conta.png)

## 4. The data manager consents to the executors acting as them, and Create is enabled

![The data manager consents to the executors acting as them, and Create is enabled](04-the-data-manager-consents-to-the-executors-acting-as-them-an.png)

## 5. Saved: the confirmation names the new task

![Saved: the confirmation names the new task](05-saved-the-confirmation-names-the-new-task.png)

## 6. Back to All Tasks: the new task in the RAPID project's task list

![Back to All Tasks: the new task in the RAPID project's task list](06-back-to-all-tasks-the-new-task-in-the-rapid-project-s-task-l.png)

## 7. The task's settings open its Edit Task page, loaded from the server

![The task's settings open its Edit Task page, loaded from the server](07-the-task-s-settings-open-its-edit-task-page-loaded-from-the-.png)

## 8. The saved task keeps its executor, its 1800-second heartbeat and @local-act as error contact

![The saved task keeps its executor, its 1800-second heartbeat and @local-act as error contact](08-the-saved-task-keeps-its-executor-its-1800-second-heartbeat-.png)

## 9. The REST API returns task 1016 with heartbeatSeconds 1800, onErrorNotifyPrincipalId 3412392 (local-act) and runAsPrincipalId 3412393

![The REST API returns task 1016 with heartbeatSeconds 1800, onErrorNotifyPrincipalId 3412392 (local-act) and runAsPrincipalId 3412393](09-the-rest-api-returns-task-1016-with-heartbeatseconds-1800-on.png)
