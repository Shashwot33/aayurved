CREATE TABLE catalog.admin_whatsapp (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  revision uuid NOT NULL,
  encrypted_phone bytea NOT NULL
);
