# Deploy

Use Node 24, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`,
`npm test`, `npm run test:admin`, and `npm run test:security`.
Deploy with `npm run start`. Set `SITE_URL` and `APP_BASE_URL` to the verified
HTTPS origin. Keep deployment credentials in server environment settings.

1. Back up the PostgreSQL database. Set `PHONE_ENC_KEY` before running
   `npm run db:migrate` through migration 014 as the database owner.
   Keep migration names and applied SQL unchanged. Grant the app roles only
   the privileges documented in the README and the `db/grant-*.sql` scripts.
   For durable certificate publishing on a static catalog, set
   `CREDENTIALS_SOURCE=database` and use the content reader and writer grants.
2. Configure the database connection roles, the superadmin username, its
   encoded password, the password pepper, and the session secret. Remove any
   production `ADMIN_PASSWORD` variable.
3. Configure Upstash REST, Cloudflare Turnstile, Twilio Verify, and the Twilio
   Messaging Service for owner notices. Configure the public Vercel Blob store
   for video uploads and its actual origin in `STORAGE_PUBLIC_BASE_URL`.
4. Verify protected login, sign-out, phone invitations, video upload, and
   public navigation in staging. Enable write flags only after validation.

For WhatsApp verification after password sign-in, connect a WhatsApp sender
to the configured Twilio Verify service. Grant the owner account database role
`SELECT, INSERT, UPDATE` on `catalog.admin_whatsapp`. In the server environment,
set `ADMIN_WHATSAPP_PHONE` to the initial recipient in E.164 format and
`ADMIN_WHATSAPP_ENABLED=true` once the sender is ready. Keep both settings in
place after changing the recipient under **Manage owner accounts**. Changes
take effect after the new number verifies a code and require signing in again.

See [security operations](SECURITY.md) and `.env.example` for the settings.
