# ACT cancels a run that is not completed

The capture starts a run of its own executor, capture-act-relay, as local-user; the executor exchanges the run's subject token and holds the run RUNNING. An ACT member cancels it from its page: the run completes CANCELLED and Synapse revokes its tokens, so its access token and refresh token stop working.

**PASS**, recorded 2026-12-14 07:07 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3615](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3615), [Synapse-Repository-Services#5972](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5972), [Synapse-Repository-Services#5970](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5970), [synapse-web-monorepo#3609](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3609), [synapse-web-monorepo#3610](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3610)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. Before the cancel: the access token of run 35, from capture-act-relay's token exchange, reads local-user's profile

![Before the cancel: the access token of run 35, from capture-act-relay's token exchange, reads local-user's profile](01-before-the-cancel-the-access-token-of-run-35-from-capture-ac.png)

## 2. Task Runs, Running: run 35 of task 1025 on capture-act-relay, as local-user

![Task Runs, Running: run 35 of task 1025 on capture-act-relay, as local-user](02-task-runs-running-run-35-of-task-1025-on-capture-act-relay-a.png)

## 3. Run 35: Running, with Cancel Run for ACT; events Started, Token exchanged, Executor invoked (HTTP 202)

![Run 35: Running, with Cancel Run for ACT; events Started, Token exchanged, Executor invoked (HTTP 202)](03-run-35-running-with-cancel-run-for-act-events-started-token-.png)

## 4. ACT is asked to confirm: cancel run 35, which completes it as cancelled and revokes its tokens

![ACT is asked to confirm: cancel run 35, which completes it as cancelled and revokes its tokens](04-act-is-asked-to-confirm-cancel-run-35-which-completes-it-as-.png)

## 5. Run 35 after the cancel: Completed, Cancelled, "Cancelled by ACT."; events Cancelled and Tokens revoked by local-act

![Run 35 after the cancel: Completed, Cancelled, "Cancelled by ACT."; events Cancelled and Tokens revoked by local-act](05-run-35-after-the-cancel-completed-cancelled-cancelled-by-act.png)

## 6. After the cancel: the access token of run 35 gets 401, and its refresh token no longer matches a token

![After the cancel: the access token of run 35 gets 401, and its refresh token no longer matches a token](06-after-the-cancel-the-access-token-of-run-35-gets-401-and-its.png)
