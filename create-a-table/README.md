# Create a table, add rows and query it

A data manager creates a table with string, integer and date columns in the web client, adds four rows, and the stack's workers build it so a facet filter and a SQL query return the matching rows.

**PASS**, recorded 2026-12-14 05:43 UTC on a local stack (`./local/synapse`), signed in as `local-data-manager` (dataManager).

Proves: [Synapse-Repository-Services#5949](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5949), [Synapse-Repository-Services#5950](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5950)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `571dc7f0dc` |
| SynapseWebClient | `97eb70e838` |
| synapse-web-monorepo | `82de234c2b` |

[The whole session as a video](video.webm)

## 1. The new project's Tables tab, with no tables yet

![The new project's Tables tab, with no tables yet](01-the-new-project-s-tables-tab-with-no-tables-yet.png)

## 2. Table/View, Table: a faceted string column, an integer column and a date column

![Table/View, Table: a faceted string column, an integer column and a date column](02-table-view-table-a-faceted-string-column-an-integer-column-a.png)

## 3. Created "Bird sightings": the table page, with no rows yet

![Created "Bird sightings": the table page, with no rows yet](03-created-bird-sightings-the-table-page-with-no-rows-yet.png)

## 4. Edit Table opens Edit Rows, where four rows are entered

![Edit Table opens Edit Rows, where four rows are entered](04-edit-table-opens-edit-rows-where-four-rows-are-entered.png)

## 5. Saved: the table's query results list the four rows

![Saved: the table's query results list the four rows](05-saved-the-table-s-query-results-list-the-four-rows.png)

## 6. The species facet set to heron: the two heron rows

![The species facet set to heron: the two heron rows](06-the-species-facet-set-to-heron-the-two-heron-rows.png)

## 7. A SQL query in the query box: rows with 3 or more sightings, most first

![A SQL query in the query box: rows with 3 or more sightings, most first](07-a-sql-query-in-the-query-box-rows-with-3-or-more-sightings-m.png)
