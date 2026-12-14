# Upload a file to a folder in the web client

A contributor creates a folder in the web client and uploads a CSV through its upload dialog; the browser sends it straight to LocalStack S3, where boto3 finds the object with the MD5 the file page shows.

**PASS**, recorded 2026-12-14 05:41 UTC on a local stack (`./local/synapse`), signed in as `local-contributor` (contributor).

Proves: [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950), [SynapseWebClient#6125](https://github.com/Sage-Bionetworks/SynapseWebClient/pull/6125)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The new project syn9602658, its Files tab empty

![The new project syn9602658, its Files tab empty](01-the-new-project-syn9602658-its-files-tab-empty.png)

## 2. "New Folder" opens a dialog; the folder is named "Raw data"

!["New Folder" opens a dialog; the folder is named "Raw data"](02-new-folder-opens-a-dialog-the-folder-is-named-raw-data.png)

## 3. Saved: the Files tab lists the folder "Raw data"

![Saved: the Files tab lists the folder "Raw data"](03-saved-the-files-tab-lists-the-folder-raw-data.png)

## 4. Inside the folder, "Upload/Link File" opens the upload dialog

![Inside the folder, "Upload/Link File" opens the upload dialog](04-inside-the-folder-upload-link-file-opens-the-upload-dialog.png)

## 5. measurements.csv chosen and uploaded from the browser to LocalStack S3

![measurements.csv chosen and uploaded from the browser to LocalStack S3](05-measurements-csv-chosen-and-uploaded-from-the-browser-to-loc.png)

## 6. "Finish": the folder lists measurements.csv

!["Finish": the folder lists measurements.csv](06-finish-the-folder-lists-measurements-csv.png)

## 7. The file's page: measurements.csv, 49 Bytes, MD5 dc4b87aeda3794fa045851f77a88b1ba

![The file's page: measurements.csv, 49 Bytes, MD5 dc4b87aeda3794fa045851f77a88b1ba](07-the-file-s-page-measurements-csv-49-bytes-md5-dc4b87aeda3794.png)

## 8. boto3 reads the object from LocalStack S3: same bytes, same MD5

![boto3 reads the object from LocalStack S3: same bytes, same MD5](08-boto3-reads-the-object-from-localstack-s3-same-bytes-same-md.png)
