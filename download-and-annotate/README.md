# Annotate a file and download it

A contributor adds annotations to a file in the web client and downloads it; the browser fetches the bytes from LocalStack S3 and they match the file page's MD5.

**PASS**, recorded 2026-12-14 06:26 UTC on a local stack (`./local/synapse`), signed in as `local-contributor` (contributor).

Proves: [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950), [SynapseWebClient#6125](https://github.com/Sage-Bionetworks/SynapseWebClient/pull/6125)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The file's page: genes.csv, 50 Bytes, MD5 885e4b4ead66dda5a3096dff8a3c4d00

![The file's page: genes.csv, 50 Bytes, MD5 885e4b4ead66dda5a3096dff8a3c4d00](01-the-file-s-page-genes-csv-50-bytes-md5-885e4b4ead66dda5a3096.png)

## 2. "Annotations": the file has none yet

!["Annotations": the file has none yet](02-annotations-the-file-has-none-yet.png)

## 3. "Edit": the annotations assay = rnaSeq and tissue = cortex entered

!["Edit": the annotations assay = rnaSeq and tissue = cortex entered](03-edit-the-annotations-assay-rnaseq-and-tissue-cortex-entered.png)

## 4. Saved: the Annotations dialog lists them

![Saved: the Annotations dialog lists them](04-saved-the-annotations-dialog-lists-them.png)

## 5. "Download Options" offers "Download File"

!["Download Options" offers "Download File"](05-download-options-offers-download-file.png)

## 6. The downloaded file came from LocalStack S3 and has the same bytes and MD5

![The downloaded file came from LocalStack S3 and has the same bytes and MD5](06-the-downloaded-file-came-from-localstack-s3-and-has-the-same.png)
