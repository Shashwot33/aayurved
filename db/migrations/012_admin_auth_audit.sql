CREATE TABLE catalog.admin_auth_events (
  id uuid PRIMARY KEY,
  event text NOT NULL,
  account_id uuid,
  ip_hash text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_auth_events_time_idx ON catalog.admin_auth_events (recorded_at DESC);

CREATE TABLE catalog.owner_devices (
  account_id uuid NOT NULL REFERENCES catalog.owner_accounts(id) ON DELETE CASCADE,
  device_hash text NOT NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, device_hash)
);
