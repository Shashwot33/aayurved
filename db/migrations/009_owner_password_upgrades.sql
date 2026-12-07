CREATE TABLE catalog.owner_password_upgrades (
  source_hash text PRIMARY KEY,
  argon_hash text NOT NULL
);
