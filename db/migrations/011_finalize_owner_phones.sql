ALTER TABLE catalog.owner_accounts
  ALTER COLUMN phone_ciphertext SET NOT NULL,
  ALTER COLUMN phone_lookup SET NOT NULL,
  DROP COLUMN phone;
