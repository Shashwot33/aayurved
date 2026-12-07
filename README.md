This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

The local development server uses the bundled static catalog by default. To use the PostgreSQL catalog, configure `CATALOG_SOURCE=database` and the database variables in `.env.local` (see `.env.example`), then run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The homepage lives in `src/app/page.tsx`.

The site uses self-hosted Bellefair and Albert Sans fonts.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Frontend verification

Use Node.js 24. Run `npm ci`, `npm run lint`, `npm run typecheck`, and
`npm run build` in that order. Run `npm test`, `npm run test:admin`, and
`npm run test:security` for the unit suites.

Start the production build with `npm run start -- --hostname 127.0.0.1 --port 3128`.
In another terminal, run `npm run test:frontend` and `npm run test:browser`.
The browser suite uses a local Chromium-based browser. Set `BROWSER_EXECUTABLE`
if Edge, Chrome, or Chromium is installed outside the default paths.
Both smoke commands accept `TEST_BASE_URL` to override the local server URL.

Set `SITE_URL` to the verified HTTPS origin before building for deployment.
To test a build with a configured origin, set `TEST_SITE_URL` to that same
origin when running the HTTP suite. A build without an origin deliberately
publishes no canonical URLs or sitemap entries.

## Local PostgreSQL catalog

Use Node.js 24 and PostgreSQL 16. Create a dedicated local database named
`kanchan_dev` and a local login role that owns it. For example, from an
administrative `psql` session on the development server:

```sql
CREATE ROLE kanchan_dev_owner LOGIN;
\password kanchan_dev_owner
CREATE DATABASE kanchan_dev OWNER kanchan_dev_owner;
```

Copy `.env.example` to `.env.local` and replace the placeholder in
`DATABASE_ADMIN_URL` with the connection URL for that local owner.
Keep actual URLs out of Git. Use a dedicated catalog owner for migrations
and seeds, separate from the runtime reader.

```text
npm run db:migrate
npm run db:seed
npm run test:db
```

Migrations are ordered SQL files under `db/migrations`. The runner checks
applied files against a checksum, serializes setup in PostgreSQL, and
rolls back a failed migration transaction. Add a new migration for a
schema change. The seed inserts missing records by stable ID, preserving
any edits and publication decisions on records already present. Prices are
stored as exact integer NPR minor units. Three therapy catalog entries
reference the package they share a price with.

For integration tests, create a separate disposable local database named
`kanchan_catalog_test`, set `TEST_DATABASE_URL` to its owner connection
URL, and run `npm run test:db:integration`. The suite migrates, seeds, and
updates that test catalog. Use an empty database reserved for the suite.

### Catalog source and runtime permissions

- `CATALOG_SOURCE=static` uses the bundled catalog and prerenders list pages.
  Detail routes render on demand in both modes. Static mode requires no database URL.
- `CATALOG_SOURCE=database` uses published PostgreSQL views for catalog routes
  and the sitemap. Set the same mode when running `next build` and `next start`.
  The build requires no running database. Serve the resulting build with a
  server-only `DATABASE_URL`. A missing URL or failed read yields a server error.
  Unpublished and unknown detail slugs return HTTP 404.
- Set the confirmed `SITE_URL` before building and at runtime to publish
  absolute sitemap, canonical, and sharing URLs. Without it the sitemap is empty.

Create a dedicated runtime login through the database administrator. Give it
no ownership, elevated role memberships, or schema creation permissions.
After migration, apply the published-view grants as the catalog owner:

```text
psql -h <host> -U <catalog-owner> -d <database> -v catalog_reader=<runtime-role> -f db/grant-catalog-reader.sql
```

Use a password prompt or your database provider's secure authentication.
Use verified TLS for a remote database. Put only the reader's URL in the
application environment. Supply `DATABASE_ADMIN_URL` only to the controlled
migration/seed process. Migrations run as separate commands before deployment.

### Staging and publication

Build in database mode with a staging origin and run `npm run start` against
your migrated and seeded staging database. Run the frontend HTTP and browser
suites against that server, with `TEST_SITE_URL` matching the build. The live
database test (`npm run test:db:http`) requires a database-mode production build
with a fixture origin, an empty disposable loopback test database that has been
migrated and seeded, and a dedicated passwordless fixture login named
`catalog_web_test` with the published-view grants. The suite temporarily changes
fixture records and starts local servers on ports 3130 through 3133.

Database-backed catalog pages and sitemap read on every request. Detail
metadata and content share a lookup within the request. Future admin writes
will be visible after their transaction commits, without a rebuild or cache
invalidation call. Avoid placing a shared HTML cache in front of these routes
until an explicit invalidation policy exists.

Enable managed backups or point-in-time recovery before publishing real data.
Take a backup before a schema rollout and rehearse restoration into a separate
staging database. Run migration, publication, and frontend checks against the
restored copy before routing traffic to it.

## Staff administration

The /admin dashboard uses Auth0 Universal Login with the Auth0 Next.js SDK.
Create a Regular Web Application in a clinic-controlled Auth0 tenant. Restrict
its connections to provisioned staff, disable self-service signups and require
MFA for this application. Set `APP_BASE_URL` to the deployed HTTPS origin.
Allow that origin plus `/auth/callback` as a callback URL and the origin
as an allowed logout URL. Configure `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`,
`AUTH0_CLIENT_SECRET`, and `AUTH0_SECRET`. Generate a private 32-byte random
hex secret for the SDK. Set `ADMIN_AUTH0_SUBJECTS` to exact, comma-separated
Auth0 user IDs from that tenant. Email or a display name does not grant access.
Leave cookie domain overrides unset. The SDK uses secure, HTTP-only host cookies
and a fixed one-hour application session. Hosting must preserve the actual
HTTPS origin for Next.js Server Action origin checks.

Apply migrations with the owner account, then grant privileges to a dedicated
writer login. Keep that login separate from the public reader and migration
owner, with no elevated memberships, schema creation rights, or unrelated grants.

```text
npm run db:migrate
psql -h <host> -U <catalog-owner> -d <database> -v catalog_writer=<writer-role> -f db/grant-therapy-writer.sql
```

Put the writer URL in the server-only `DATABASE_WRITER_URL`. The public catalog
keeps its existing reader URL and grants. The editor can change the therapy
name, plain-text detail description, own NPR price, catalog order within its
category, and publication state. IDs, slugs, catalog-specific labels, featured
order and package links remain fixed. Package-priced listings use their linked
package price. Successful saves append an audit event in the same transaction.
Reload after a concurrent edit conflict. Public changes follow the existing
category and package publication rules and are visible on the next request.

Keep `ADMIN_WRITES_ENABLED=false` until staging verifies real MFA sign-in,
allowlist rejection, expiry, sign-out and the protected save flow. Enable only
in database mode when those checks pass. The SDK uses stateless sessions.
Remove a departing user's subject and redeploy for app-level revocation.
Rotate the SDK secret to invalidate existing app sessions if necessary.

Run `npm run test:admin` for mocked session-policy and input tests.
`npm run test:admin:http` targets a running local production build with no
Auth0 configuration and checks unauthenticated denial.
`npm run test:admin:integration` needs the migrated and seeded disposable
loopback test database described above, with the published reader grants
for a passwordless fixture login named `catalog_web_test` and the therapy
writer grants for a passwordless fixture login named `catalog_writer_test`.
It uses mocked staff authorization and exercises real PostgreSQL writes,
rollback, privilege checks, audit events and public visibility. Never run
the fixture suite against a deployed database.

The protected /admin/audit page uses a separate `DATABASE_AUDIT_URL` login.
Apply the audit-reader grant after migration 003. For HTTPS rollout and
real identity verification, follow [the staging checklist](docs/admin-staging.md).
The disposable admin integration suite also needs a passwordless
`catalog_audit_test` fixture login with the audit-reader grant.

### Package editing

Apply migration 004 and create a separate package writer login. As the catalog
owner, run `db/grant-package-writer.sql` with the psql variable
`package_writer` set to that login. Set its server-only connection URL as
`DATABASE_PACKAGE_WRITER_URL`. Existing audit readers retain access when
the projection is renamed. Run `db/grant-audit-reader.sql` after migration
004 when provisioning a new audit reader.

The Packages section edits each existing package at its stable ID. It keeps
homepage, catalog, and detail descriptions separate. A package price is
stored once and shared by linked therapy listings. Unpublishing the package
hides those listings, removes the package from the sitemap, and makes its
public detail URL return 404. The Admin write switch remains off by default.

The package integration suite uses a disposable `kanchan_catalog_test`
database with the existing QA roles and a passwordless fixture login named
`catalog_package_writer_test` granted the package-writer privileges. Run
`npm run test:admin:packages`. Set `TEST_ADMIN_PUBLIC_HTTP=true` with the
fixture database-mode build running on port 3128 to verify public pages too.

## Owner publishing

Open `/admin` and sign in with the configured owner credentials. With an HTTPS
localhost origin, start Next with `npm run dev -- --experimental-https`. For a local
password-only setup, use `ADMIN_PASSWORD`, a random 64-character hexadecimal
`SESSION_SECRET`, and `APP_BASE_URL=http://localhost:3000` in `.env.local`.

- **Blogs** creates articles with cover photos, attribution, drafts, and Markdown previews.
- **Add services & packages** creates and edits photo-backed listings. Choose a service or a package, fill in the details, and tick the publication box to show the listing publicly.
- **Reviews** accepts uploaded MP4/WebM files and YouTube/Vimeo links. Consented published reviews appear on the homepage and the Reviews page.

During development, new articles and listings can use JSON and image storage in
`.data/`. For durable publishing, apply migrations 005 and 006 with
`npm run db:migrate`, then update the dedicated reader and writer privileges
with the scripts in `db/grant-content-reader.sql` and
`db/grant-content-writer.sql`. Set `DATABASE_CONTENT_URL`,
`DATABASE_CONTENT_WRITER_URL`, `CONTENT_SOURCE=database`,
`EDITORIAL_CATALOG_SOURCE=database`, and `CONTENT_ADMIN_WRITES_ENABLED=true`.
Configure `BLOB_READ_WRITE_TOKEN` for editorial photo uploads. Configure the
review database and video storage separately using
[`src/lib/db/README.md`](src/lib/db/README.md).

`npm run blog:seed` imports curated article text as drafts with attribution.
Review the text before publishing. Existing seeded articles have matching site
cover art where their editorial record has no uploaded photo.

The website links to the clinic’s Facebook Page. To show the Facebook rating
and count, set `FACEBOOK_PAGE_ID` and a server-only
`FACEBOOK_PAGE_ACCESS_TOKEN` that can read the Page rating fields.

### Owner accounts and SMS sign-in

The existing password login is the recovery superadmin. Open **Manage owner
accounts** at the bottom of the dashboard to approve up to two mobile numbers.
Share the owner registration link with those owners. They enter their name and
verify the first SMS code to activate their account, then sign in by SMS on
later visits. Removing a number invalidates that owner’s access immediately.

Create a Twilio Verify Service and set `TWILIO_VERIFY_SERVICE_SID`,
`TWILIO_VERIFY_API_KEY`, and `TWILIO_VERIFY_API_SECRET` on the server.
Enable SMS for your recipients’ country in the Verify service. For a trial
account, verify recipient numbers in Twilio before testing. Only use private
environment variables for credentials.

During development, invitations and registered owners live in
`.data/owner-accounts.json`. In production, apply the catalog migrations through
012 with the repository's migration runner and set
`DATABASE_OWNER_ACCOUNTS_URL` to a dedicated login with USAGE on the
`catalog` schema and SELECT, INSERT, UPDATE, and DELETE on
`catalog.owner_accounts` and SELECT, INSERT, and UPDATE on
`catalog.admin_sessions` and `catalog.owner_password_upgrades`, SELECT and
INSERT on `catalog.admin_auth_events` and SELECT and INSERT on `catalog.owner_devices`.
Set `PHONE_ENC_KEY` to 32 random bytes encoded as hex before migration 010
so existing phone rows can be encrypted before migration 011 drops the old
column. Configure Twilio Messaging Service and account SIDs to enable new-browser
notices. Invite production owners from its own dashboard.
Existing sign-ins end when migrating to server-side sessions.
Use HTTPS and a strong recovery password in production.
Set `PASSWORD_PEPPER` to 32 random bytes encoded as hex. To provision a
credential, run `node --env-file-if-exists=.env.local scripts/provision-owner-password.ts`
with the password supplied through secure redirected standard input. Transfer
the value from the private, ignored `.data/owner-password.env` file to the
host's `ADMIN_OWNER_PASSWORD_HASH` variable and remove the local credential file.
When rotating the pepper, provision a new encoded password with the new pepper
and change the session secret in the same rollout.
Production sign-in also requires the Upstash Redis REST URL and token and
Cloudflare Turnstile site and secret keys. The rate limiter uses the single
`CF-Connecting-IP` header overwritten by Render's Cloudflare ingress, so
production traffic must arrive through that ingress. Do not forward an
unverified client-supplied IP header from another proxy.
