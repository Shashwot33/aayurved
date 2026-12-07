CREATE TABLE catalog.clinic_credentials (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
  content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  document bytea NOT NULL CHECK (octet_length(document) BETWEEN 1 AND 3145728),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE VIEW catalog.public_clinic_credentials AS
  SELECT id, title, content_type, document, created_at FROM catalog.clinic_credentials;
