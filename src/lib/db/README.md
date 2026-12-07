# CONNECT YOUR DATABASE HERE

Local reviews use `.data/reviews.json` and `public/uploads/reviews/`. Start with `npm run dev` and sign in at `/admin/login`. Set `APP_BASE_URL=http://localhost:3000`, `ADMIN_PASSWORD`, and a randomly generated 32-byte hex `SESSION_SECRET` in `.env.local`. Open the same localhost origin in your browser. Local writes in production require `ALLOW_LOCAL_STORE=true`.

1. Create the database and run `src/lib/db/schema.sql`.
2. Set `DB_PROVIDER=postgres` and `DATABASE_URL` locally and in your hosting dashboard.
3. Fill in `list`, `getById`, `create`, `update`, `remove`, `setPublished`, and `reorder` in `adapters/postgres.ts`. Keep publication and consent checks atomic and preserve supplied IDs and timestamps during migration.
4. Set `STORAGE_PROVIDER` and the storage variables. Fill in `src/lib/storage/adapters/remote.ts`. Scope direct-upload grants to one key and a short lifetime, prevent overwrites, and verify file signatures and sizes before saving reviews. Configure a lifecycle rule for abandoned uploads and a delivery strategy for draft media.
5. Re-upload local media through the connected storage adapter. Add an entry for each local file in `.data/review-media-migration.json`, using the local filename as the key and an object containing the remote `key` and `publicUrl` as the value. Run `npm run migrate:reviews`. The script skips review IDs that already exist.
6. Remove `ALLOW_LOCAL_STORE`. Sign in and check that both providers say Ready on the dashboard or at `/api/health/reviews`, and that the local-store warning is gone.

The earlier editorial review table (`catalog.reviews`) is separate. If it contains records, import those explicitly after confirming the underlying permissions and media references.
