# Research workspace communication

Signed-in researchers can create a private workspace, issue a single-use invitation and share messages or HTTPS links. Open **Research Center → Research workspaces**. A colleague registers as a researcher, chooses **Join workspace** and pastes the code. Share the code privately; anyone holding it can redeem it once within 24 hours. Display names are chosen by account holders. The conversation refreshes while its tab is visible.

## Database setup

Apply [the messaging schema](../../AI/sql/research_communication.sql) followed by [the web account migration](../../AI/sql/workspace_accounts.sql) to `NASA_DB` as an administrator. Execute each migration's `GO`-separated batches on one connection inside a transaction and commit after all succeed. Both migrations are rerunnable. The database must already contain `auth.Users`, `auth.UserSessions` and the `ai-in-space` app identity.

The public exoplanet catalog uses a separate table, `dbo.NVIPCatalogItems`. After a database replacement, restore it from the model release with [the catalog loader](../../AI/load_sql_catalog.py) and grant the app SELECT on that table. Verify that the website returns `source: azure-sql` for both missions.
