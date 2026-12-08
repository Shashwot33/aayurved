# Deploy

Use Node 24, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`,
`npm test`, `npm run test:admin`, and `npm run test:security`.
Deploy with `npm run start`. Set `SITE_URL` and `APP_BASE_URL` to the verified
HTTPS origin. Keep deployment credentials in server environment settings.

1. Back up the PostgreSQL database. Set `PHONE_ENC_KEY` before running
   `npm run db:migrate` through migration 015 as the database owner.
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

For SMS verification after password sign-in, configure an SMS-enabled Twilio
Verify service. Grant the owner account database role
`SELECT, INSERT, UPDATE` on `catalog.admin_login_otp`. In the server environment,
set `ADMIN_LOGIN_OTP_PHONE` to the initial recipient in E.164 format and
`ADMIN_LOGIN_OTP_ENABLED=true` once the service is ready. Keep both settings in
place after changing the recipient under **Manage owner accounts**. Changes
take effect after the new number verifies a code and require signing in again.

### Localhost SMS demo

In the ignored `.env.local`, set `TWILIO_VERIFY_SERVICE_SID`,
`TWILIO_ACCOUNT_SID` and `TWILIO_VERIFY_TRIAL_AUTH_TOKEN`. Use the verified
trial recipient as `ADMIN_LOGIN_OTP_PHONE` and enable
`ADMIN_LOGIN_OTP_ENABLED`. Sign in and enter the SMS code within five minutes.

### Google admin sign-in

Create a Google OAuth **Web application** client. Register
`http://localhost:3232/admin/login/google/callback` for local development.
For deployment, register the matching HTTPS callback on `APP_BASE_URL`.
Set `ADMIN_GOOGLE_CLIENT_ID`, `ADMIN_GOOGLE_CLIENT_SECRET` and
`ADMIN_GOOGLE_ALLOWED_EMAIL` in the server environment. Use a Gmail or Google
Workspace address, and add it under Google Auth Platform's **Test users** while
the app is in testing. The existing owner configuration supplies the session
settings. The Google option appears when these settings are present and
password sign-in does not require its own SMS code.

### Admin email codes

Set `ADMIN_EMAIL_OTP_TO` to the clinic's private inbox and
`ADMIN_EMAIL_OTP_FROM` to a verified sender in Brevo. In Brevo's SMTP settings,
use `smtp-relay.brevo.com` for `BREVO_SMTP_HOST`, port `587` for
`BREVO_SMTP_PORT`, the displayed SMTP login for `BREVO_SMTP_LOGIN`, and a
generated SMTP key for `BREVO_SMTP_KEY`. Keep these credentials server-side.
Enable `ADMIN_EMAIL_OTP_ENABLED` after the sender is ready. The password login
will then request a single-use email code. Email takes precedence over SMS and
the Google login button is hidden while email codes are required.

See [security operations](SECURITY.md) and `.env.example` for the settings.
