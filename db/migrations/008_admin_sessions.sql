CREATE TABLE catalog.admin_sessions (
  id uuid PRIMARY KEY,
  account_id uuid REFERENCES catalog.owner_accounts(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  ua_hash text NOT NULL,
  created_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  idle_expires_at timestamptz NOT NULL,
  absolute_expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);

CREATE INDEX admin_sessions_account_idx ON catalog.admin_sessions (account_id);
