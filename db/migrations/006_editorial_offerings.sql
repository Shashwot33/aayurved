CREATE TABLE catalog.editorial_offerings (
  kind text NOT NULL CHECK (kind IN ('therapy', 'package')),
  slug text NOT NULL,
  content jsonb NOT NULL,
  published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, slug)
);

CREATE VIEW catalog.published_editorial_offerings AS
SELECT content, updated_at FROM catalog.editorial_offerings WHERE published;
