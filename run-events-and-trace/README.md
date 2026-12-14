# A run's events and trace

An ACT member opens completed runs from the Task Runs tab: rapid-intake's run 1 of task 1001 and the cirro-qc-stub run it chained share one trace ID, and each lists its events. rapid-infra registers its executors with no traceUrlTemplate, so their trace IDs are plain text; the capture's own executor, capture-act-relay, has one, so its completed run's trace ID links to the executor's trace view.

**PASS**, recorded 2026-12-14 07:07 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3614](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3614), [Synapse-Repository-Services#5969](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5969), [Synapse-Repository-Services#5973](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5973), [synapse-web-monorepo#3609](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3609), [synapse-web-monorepo#3610](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3610)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. Run 1 of task 1001 (rapid-intake, batch verify-20261214-064518): Completed, Succeeded, trace 8784dffabea82b30e78884c16907aed0, and its events from Submitted to Tokens revoked

![Run 1 of task 1001 (rapid-intake, batch verify-20261214-064518): Completed, Succeeded, trace 8784dffabea82b30e78884c16907aed0, and its events from Submitted to Tokens revoked](01-run-1-of-task-1001-rapid-intake-batch-verify-20261214-064518.png)

## 2. Run 2 of task 1002 (cirro-qc-stub), which run 1 chained: input Task 1001 Run 1, the same trace 8784dffabea82b30e78884c16907aed0, and its events

![Run 2 of task 1002 (cirro-qc-stub), which run 1 chained: input Task 1001 Run 1, the same trace 8784dffabea82b30e78884c16907aed0, and its events](02-run-2-of-task-1002-cirro-qc-stub-which-run-1-chained-input-t.png)

## 3. Run 34 of task 1024 (capture-act-relay): its trace ID 6277c4ba31430bed9f79c09fa8f9956a links to the executor's trace view, X-Ray's console; events from Started to Tokens revoked

![Run 34 of task 1024 (capture-act-relay): its trace ID 6277c4ba31430bed9f79c09fa8f9956a links to the executor's trace view, X-Ray's console; events from Started to Tokens revoked](03-run-34-of-task-1024-capture-act-relay-its-trace-id-6277c4ba3.png)

## 4. The registry: only capture-act-relay has a traceUrlTemplate, X-Ray's console, which links its runs' trace IDs; rapid-intake and cirro-qc-stub have none

![The registry: only capture-act-relay has a traceUrlTemplate, X-Ray's console, which links its runs' trace IDs; rapid-intake and cirro-qc-stub have none](04-the-registry-only-capture-act-relay-has-a-traceurltemplate-x.png)
