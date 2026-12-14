# Create a team and invite a member

A data manager creates a team in the web client and invites the contributor by user name; the contributor, in their own browser, sees the invitation, joins, and shows up in the team's member list.

**PASS**, recorded 2026-12-14 05:56 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. Your Teams, signed in as @local-data-manager

![Your Teams, signed in as @local-data-manager](01-your-teams-signed-in-as-local-data-manager.png)

## 2. Create a New Team, named "Capture team 1797227609450"

![Create a New Team, named "Capture team 1797227609450"](02-create-a-new-team-named-capture-team-1797227609450.png)

## 3. The new team's page, with @local-data-manager as its manager

![The new team's page, with @local-data-manager as its manager](03-the-new-team-s-page-with-local-data-manager-as-its-manager.png)

## 4. Team Actions offers Invite User

![Team Actions offers Invite User](04-team-actions-offers-invite-user.png)

## 5. Invite User: @local-contributor, found by user name, with a message

![Invite User: @local-contributor, found by user name, with a message](05-invite-user-local-contributor-found-by-user-name-with-a-mess.png)

## 6. Sent: the team page lists the pending invitation to @local-contributor

![Sent: the team page lists the pending invitation to @local-contributor](06-sent-the-team-page-lists-the-pending-invitation-to-local-con.png)

## 7. @local-contributor's own browser: the invitation waits under Pending Team Invitations

![@local-contributor's own browser: the invitation waits under Pending Team Invitations](07-local-contributor-s-own-browser-the-invitation-waits-under-p.png)

## 8. @local-contributor clicks Join: the team is now one of their teams

![@local-contributor clicks Join: the team is now one of their teams](08-local-contributor-clicks-join-the-team-is-now-one-of-their-t.png)

## 9. Back as @local-data-manager: the team page lists @local-contributor under Members

![Back as @local-data-manager: the team page lists @local-contributor under Members](09-back-as-local-data-manager-the-team-page-lists-local-contrib.png)
