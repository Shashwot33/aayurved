# Security and operations

Superadmin sign-in verifies the configured username and recovery password.
Production accepts encoded hashes only. New hashes use Argon2id and a
server-side pepper. Existing scrypt hashes are upgraded after successful
sign-in when the pepper and migration are available. Owner authentication
uses invited telephone numbers, Cloudflare Turnstile, and Twilio Verify.
The admin session cookie contains a random token. The database stores its
hash. Sessions have a 15-minute idle limit and an eight-hour absolute limit.

## Before accepting customer data

- Proxy the public domain through Cloudflare. Enable managed WAF rules,
  Bot Fight Mode, rate limits for `/admin/*` and `/api/*`, and Turnstile.
  Restrict direct origin access where hosting supports it. On Render, use
  the ingress-provided `CF-Connecting-IP` header and verify it is overwritten
  before accepting traffic from another ingress.
- Use separate least-privilege database roles, TLS, private networking or
  an IP allow-list, encrypted backups, and a tested restore.
- Enable two-factor authentication for GitHub, hosting, database, registrar,
  Cloudflare, and Twilio. Require reviews and green checks on `main`.
- Verify public and admin security headers and exercise all admin workflows
  in staging. Arrange authorized vulnerability scanning and an independent
  penetration test before collecting real customer data.

## Rotation and incident response

- Revoke sessions first and disable affected owner accounts. Rotate the active
  session signing secret across all instances in one rollout. Existing sessions
  and challenges will stop working.
- Rotate the password pepper with a newly provisioned encoded password. Use
  the new pepper and hash in the same deployment, and rotate the session secret.
- To rotate the phone encryption key, pause owner account writes and run an
  owner-scoped maintenance migration that decrypts each row with the old key and
  re-encrypts it with the new key, recomputing its lookup HMAC in the same
  transaction. Resume traffic only after the application uses the new key.
  Rotate the session secret as part of this rollout.
- Review the authentication and catalog audit logs. Restore from a tested
  backup if records are corrupted. Reapply credential rotations and revoke
  restored sessions before exposing the service again.
