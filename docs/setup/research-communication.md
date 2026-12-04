# Research workspace communication

The Azure web app uses its managed identity to run two procedures in `NASA_DB`. A workspace membership links an existing `auth.Users` record to a workspace. The procedures check the session expiry, revocation, active account and membership on every request. The app only needs execution rights on these procedures. An operator currently provisions workspaces and members.

## Database setup

Apply [the SQL migration](../../AI/sql/research_communication.sql) to `NASA_DB` as an administrator. Execute the `GO`-separated batches on one connection inside a transaction and commit after all succeed. The migration is rerunnable. The database must already contain `auth.Users`, `auth.UserSessions` and the `ai-in-space` app identity.

The public exoplanet catalog uses a separate table, `dbo.NVIPCatalogItems`. After a database replacement, restore it from the model release with [the catalog loader](../../AI/load_sql_catalog.py) and grant the app SELECT on that table. Verify that the website returns `source: azure-sql` for both missions.

## Backend contract

Both actions use `/api/workspaces/{workspace_uuid}/messages`. The backend requires an opaque bearer session token, hashes it with SHA-256, and compares the hex digest with `auth.UserSessions.token_hash`. Author identity comes from the database. Tokens belong in the Authorization header. The frontend preview has no session token.

| Action | Request | Success |
| --- | --- | --- |
| Read | GET, optional `?after=<message_id>` | Up to 100 messages in ascending order. Poll with the last ID received. |
| Post | POST JSON with a UUID `client_id` and plain text `body` of up to 2,000 UTF-16 units | Returns `message_id`. Retry the same payload with the same client ID to recover the original receipt. |

Message IDs are decimal strings. Times are UTC. Render message bodies as text. HTTP 401 means credentials are missing or malformed. HTTP 403 means the session does not grant access. HTTP 409 means a client ID was reused for different text. HTTP 503 means the database is unavailable.

The remaining frontend work is to integrate account sign-in and workspace selection, then display the message list and composer. File sharing needs a separate upload and access contract.
