# Vercel deployment

The Vite development and preview servers use local JSON files in `.data`. Vercel serves the built frontend and runs the functions in `api/`, which use Neon Postgres for persistence.

1. Connect Neon from the Vercel Marketplace to the SpareGrid project, or create a Neon database and copy its connection string.
2. In Vercel Project Settings → Environment Variables, set `DATABASE_URL` to the Neon connection string for Production. The server also accepts `POSTGRES_URL` for Neon integrations that supply it.
3. Redeploy the project after setting the variable. The Vercel Neon integration can inject `DATABASE_URL` automatically and supply a short-lived integration token. The server supports both token-based and password-based Neon connections.

The database role needs permission to create and update the `sparegrid_exchange_state` table. The functions initialize it on first use. Keep the connection string server-side and never use a `VITE_` prefix.

The existing pilot workspace and sample listings initialize on first use. Local JSON files are not automatically migrated to Neon. Use a separate database or branch for preview deployments.

This remains a pilot. Workspace identity is supplied by the client, so add server-side authentication and authorization before sharing it with untrusted users.
