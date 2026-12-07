CREATE TABLE catalog.owner_accounts (
  id uuid PRIMARY KEY,
  slot smallint NOT NULL UNIQUE CHECK (slot IN (1, 2)),
  phone text NOT NULL UNIQUE CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  name text CHECK (name IS NULL OR char_length(name) BETWEEN 2 AND 80)
);
