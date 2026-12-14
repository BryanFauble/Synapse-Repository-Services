# An access requirement restricted to delegated OAuth clients

ACT creates, in the access requirement wizard, a controlled access requirement on the data manager's folder syn9602723 whose data may be downloaded only through the OAuth client 100003 (the rapid-intake executor's). After ACT approves the data manager, the data manager's own session is still refused the folder's file syn9602724, through the entity and by its file handle, and the download cart tells them to download through client 100003.

**PASS**, recorded 2026-12-14 07:12 UTC on a local stack (`./local/synapse`), signed in as `local-act` (act).

Proves: [synapse-web-monorepo#3618](https://github.com/Sage-Bionetworks/synapse-web-monorepo/pull/3618), [Synapse-Repository-Services#5977](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5977), [Synapse-Repository-Services#5976](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5976)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `e96ebb6521` |
| synapse-web-monorepo | `e6641256ec` |
| rapid-infra | `534ccff686` |

[The whole session as a video](video.webm)

## 1. The wizard's first step: the data manager's folder syn9602723 as the only resource, a name, and the Controlled type

![The wizard's first step: the data manager's folder syn9602723 as the only resource, a name, and the Controlled type](01-the-wizard-s-first-step-the-data-manager-s-folder-syn9602723.png)

## 2. Its accessor requirements: data may be downloaded only through the OAuth client 100003

![Its accessor requirements: data may be downloaded only through the OAuth client 100003](02-its-accessor-requirements-data-may-be-downloaded-only-throug.png)

## 3. The wizard's last step, the access requirement's permissions, after Save & Continue saved its fields

![The wizard's last step, the access requirement's permissions, after Save & Continue saved its fields](03-the-wizard-s-last-step-the-access-requirement-s-permissions-.png)

## 4. GET /accessRequirement/9602625: a ManagedACTAccessRequirement on syn9602723 whose delegatedClientIds are ["100003"]

![GET /accessRequirement/9602625: a ManagedACTAccessRequirement on syn9602723 whose delegatedClientIds are ["100003"]](04-get-accessrequirement-9602625-a-managedactaccessrequirement-.png)

## 5. ACT approved the data manager: GET /accessRequirement/9602625/status, as the data manager, answers isApproved true

![ACT approved the data manager: GET /accessRequirement/9602625/status, as the data manager, answers isApproved true](05-act-approved-the-data-manager-get-accessrequirement-9602625-.png)

## 6. The approved data manager's own session is refused syn9602724: GET /entity/syn9602724/file answers 403

![The approved data manager's own session is refused syn9602724: GET /entity/syn9602724/file answers 403](06-the-approved-data-manager-s-own-session-is-refused-syn960272.png)

## 7. Nor can the data manager, who uploaded it, go around the entity: GET /fileHandle/170/url answers 403, since its storage serves files only through their entities

![Nor can the data manager, who uploaded it, go around the entity: GET /fileHandle/170/url answers 403, since its storage serves files only through their entities](07-nor-can-the-data-manager-who-uploaded-it-go-around-the-entit.png)

## 8. Signed in as the data manager, the download cart: its one file, syn9602724, requires download through OAuth Client 100003

![Signed in as the data manager, the download cart: its one file, syn9602724, requires download through OAuth Client 100003](08-signed-in-as-the-data-manager-the-download-cart-its-one-file.png)
