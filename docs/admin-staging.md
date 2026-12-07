# HTTPS staging verification

Keep production admin writes disabled. This procedure targets a dedicated or
disposable staging database and a clinic-controlled Auth0 application.

## Prepare staging

1. Use a dedicated PostgreSQL database. As its owner run `npm run db:migrate`
   and `npm run db:seed`. Use seeded or approved staging data. Take a backup
   before applying migrations to a shared staging database.
2. Create three distinct restricted logins without ownership or inherited
   elevated grants. Apply the grant scripts as the catalog owner.

   ```text
   psql ... -v catalog_reader=<staging-reader> -f db/grant-catalog-reader.sql
   psql ... -v catalog_writer=<staging-writer> -f db/grant-therapy-writer.sql
   psql ... -v audit_reader=<staging-audit-reader> -f db/grant-audit-reader.sql
   ```

   Configure server-only `DATABASE_URL`, `DATABASE_WRITER_URL`, and
   `DATABASE_AUDIT_URL` for the matching roles. The audit login can select
   only the projected therapy history view. Keep `DATABASE_ADMIN_URL` with
   the migration job. Use verified TLS for remote database access.
3. Configure an Auth0 Regular Web Application and a staff-only connection.
   Disable self-service signups and require MFA for the staging application.
   Register exactly `https://<staging-host>/auth/callback` as the callback,
   and `https://<staging-host>` as the logout URL. Use authorized staging
   identities provisioned by the clinic.
4. In the hosting secret store set `APP_BASE_URL=https://<staging-host>`,
   the Auth0 tenant domain, client ID, client secret, and a 32-byte random
   hex cookie secret. Set `ADMIN_AUTH0_SUBJECTS` to the exact comma-separated
   allowed Auth0 subjects. Leave cookie domain overrides unset. Protect all
   credentials and avoid `NEXT_PUBLIC_` variables for secrets. Start with
   `ADMIN_WRITES_ENABLED=false`.
5. Deploy the same `CATALOG_SOURCE=database` at build and runtime. Keep the
   public HTTPS host and forwarded host aligned with `APP_BASE_URL` so
   Next.js origin verification works behind the proxy. Set `SITE_URL` only
   when absolute URLs are needed for the staging test.

## Verify on HTTPS

- [ ] From a clean browser, visit /admin and deep-link to /admin/audit and
      an editor. Only the staff entry page is available until sign-in.
- [ ] Sign in as an allowlisted staff member. Complete MFA and verify the
      callback opens the dashboard. In browser developer tools verify a
      secure HTTP-only, host-scoped session cookie and private no-store
      admin responses. Check audit pagination and reject invalid cursors.
- [ ] Try a real tenant identity outside the allowlist in a separate profile.
      Confirm the callback denies it and no staff session is issued.
- [ ] Sign out from the staff navigation and confirm a reload and direct
      links no longer provide private content. Verify the one-hour fixed
      lifetime ends access without rolling extension.
- [ ] Confirm direct POSTs without a session and POSTs from a foreign
      origin cannot save. Verify editing stays disabled with the write
      switch off, even for an allowed staff member.
- [ ] Enable writes temporarily **only in staging** to exercise valid and
      invalid NPR values, unsaved-change prompts, a conflicting edit in two
      tabs, unpublish/publish behavior, and audit before/after values. Use
      one disposable record and restore its starting values afterward.
- [ ] Verify the public role cannot write or read audit history and the
      audit role cannot read base tables or mutate rows. Disable staging
      writes after verification and record test outcomes. Production
      activation is a separate decision.

Automated policy tests and local PostgreSQL fixtures do not verify real
Auth0 login, MFA, cookie issuance, expiry, or logout. Stateless sessions
expire after one hour. Remove a subject from the allowlist and redeploy to
revoke app access, or rotate the cookie secret to invalidate all sessions
during incident response.

## Package workflow

Provision an additional dedicated package writer with
`db/grant-package-writer.sql` after migration 004. Store its server-only URL
in `DATABASE_PACKAGE_WRITER_URL`. While writes are disabled, verify the
allowlisted staff can view packages and history, and cannot save. During the
temporary staging-only write test, edit a disposable package and confirm its
linked therapy price, visibility, sitemap entry, and mixed audit history.
Restore the record and disable staging writes afterward.
