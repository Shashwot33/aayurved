ALTER TABLE catalog.owner_accounts
  ADD COLUMN phone_ciphertext bytea,
  ADD COLUMN phone_lookup text UNIQUE;
