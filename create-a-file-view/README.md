# Create a file view over a folder

A data manager creates a File View scoped to a folder of three annotated files in the web client, which fills in the default view columns and adds the files' annotations as columns, and the stack's workers build it so it lists every file with its annotations.

**PASS**, recorded 2026-12-14 05:42 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [Synapse-Repository-Services#5949](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5949), [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The folder "measurements": three files uploaded with synapseclient

![The folder "measurements": three files uploaded with synapseclient](01-the-folder-measurements-three-files-uploaded-with-synapsecli.png)

## 2. Table/View, View, Files: the folder found by its Synapse ID to scope the view

![Table/View, View, Files: the folder found by its Synapse ID to scope the view](02-table-view-view-files-the-folder-found-by-its-synapse-id-to-.png)

## 3. Define View Scope: the folder is the scope, files included

![Define View Scope: the folder is the scope, files included](03-define-view-scope-the-folder-is-the-scope-files-included.png)

## 4. Add Columns to View: the web client fills in the default view columns

![Add Columns to View: the web client fills in the default view columns](04-add-columns-to-view-the-web-client-fills-in-the-default-view.png)

## 5. Add All Annotations: assay, replicate and tissue, read from the files, become columns

![Add All Annotations: assay, replicate and tissue, read from the files, become columns](05-add-all-annotations-assay-replicate-and-tissue-read-from-the.png)

## 6. Created "Measurements view": it lists the three files with the default columns

![Created "Measurements view": it lists the three files with the default columns](06-created-measurements-view-it-lists-the-three-files-with-the-.png)

## 7. A query on the view: each file with its tissue, assay and replicate annotations

![A query on the view: each file with its tissue, assay and replicate annotations](07-a-query-on-the-view-each-file-with-its-tissue-assay-and-repl.png)
