# ACT's queue of every task's runs

An ACT member's Task Runs tab lists every task's runs in one state, newest first, or in every state. It opens on the runs that need attention. The capture starts two runs of its own executor, capture-act-relay, as local-user: one it rejects, which needs attention, and one it holds RUNNING; the completed runs are rapid-intake's and cirro-qc-stub's.

**PASS**, recorded 2026-12-14 07:06 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3613](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3613), [Synapse-Repository-Services#5972](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5972), [synapse-web-monorepo#3609](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3609), [synapse-web-monorepo#3610](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3610)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. Task Runs opens on Needs Attention: run 32 of task 1023, on capture-act-relay

![Task Runs opens on Needs Attention: run 32 of task 1023, on capture-act-relay](01-task-runs-opens-on-needs-attention-run-32-of-task-1023-on-ca.png)

## 2. Running: run 33 of task 1023, on capture-act-relay

![Running: run 33 of task 1023, on capture-act-relay](02-running-run-33-of-task-1023-on-capture-act-relay.png)

## 3. Completed: every completed run, newest first, among them rapid-intake's run 1 of task 1001 and cirro-qc-stub's run 2 of task 1002

![Completed: every completed run, newest first, among them rapid-intake's run 1 of task 1001 and cirro-qc-stub's run 2 of task 1002](03-completed-every-completed-run-newest-first-among-them-rapid-.png)

## 4. All states: every task's runs, newest first, run 33 Running and run 32 Needs Attention above the completed runs

![All states: every task's runs, newest first, run 33 Running and run 32 Needs Attention above the completed runs](04-all-states-every-task-s-runs-newest-first-run-33-running-and.png)
