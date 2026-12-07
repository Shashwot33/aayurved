ALTER TABLE catalog.therapies
    ADD COLUMN description text CHECK (char_length(description) <= 5000),
    ADD COLUMN edit_version integer NOT NULL DEFAULT 0 CHECK (edit_version >= 0);

CREATE TABLE catalog.therapy_audit (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    therapy_id text NOT NULL REFERENCES catalog.therapies (id),
    actor_subject text NOT NULL CHECK (char_length(actor_subject) BETWEEN 1 AND 255),
    operation text NOT NULL CHECK (operation IN ('update', 'publish', 'unpublish')),
    previous_values jsonb NOT NULL,
    new_values jsonb NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE INDEX therapy_audit_record ON catalog.therapy_audit (therapy_id, id);

CREATE OR REPLACE VIEW catalog.published_therapies AS
SELECT t.id, t.category_id, t.slug, t.name, t.catalog_name, t.display_order,
       t.featured_order, coalesce(t.price_minor, p.price_minor) AS price_minor,
       t.description
FROM catalog.therapies t
JOIN catalog.therapy_categories c ON c.id = t.category_id
LEFT JOIN catalog.packages p ON p.id = t.package_id
WHERE t.published AND c.published AND (t.package_id IS NULL OR p.published);
