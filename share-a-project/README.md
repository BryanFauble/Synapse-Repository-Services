# Share a project with another user

A data manager adds the contributor to a project's sharing settings in the web client with "Can edit", and the contributor, in their own browser, then finds the project shared with them and opens it.

**PASS**, recorded 2026-12-14 05:54 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The new project syn9602672, signed in as @local-data-manager

![The new project syn9602672, signed in as @local-data-manager](01-the-new-project-syn9602672-signed-in-as-local-data-manager.png)

## 2. Project Tools lists Project Sharing Settings

![Project Tools lists Project Sharing Settings](02-project-tools-lists-project-sharing-settings.png)

## 3. Project Sharing Settings: only @local-data-manager, the Administrator, has access

![Project Sharing Settings: only @local-data-manager, the Administrator, has access](03-project-sharing-settings-only-local-data-manager-the-adminis.png)

## 4. Searching by user name finds @local-contributor

![Searching by user name finds @local-contributor](04-searching-by-user-name-finds-local-contributor.png)

## 5. @local-contributor added; the permission levels to choose from

![@local-contributor added; the permission levels to choose from](05-local-contributor-added-the-permission-levels-to-choose-from.png)

## 6. @local-contributor set to "Can edit", ready to save

![@local-contributor set to "Can edit", ready to save](06-local-contributor-set-to-can-edit-ready-to-save.png)

## 7. Saved, and the sharing settings reopened: @local-contributor has "Can edit"

![Saved, and the sharing settings reopened: @local-contributor has "Can edit"](07-saved-and-the-sharing-settings-reopened-local-contributor-ha.png)

## 8. @local-contributor's own browser: Your Projects, "Shared directly with me", lists the project

![@local-contributor's own browser: Your Projects, "Shared directly with me", lists the project](08-local-contributor-s-own-browser-your-projects-shared-directl.png)

## 9. @local-contributor opens the project, and can edit its wiki

![@local-contributor opens the project, and can edit its wiki](09-local-contributor-opens-the-project-and-can-edit-its-wiki.png)
