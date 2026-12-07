ALTER TABLE catalog.packages
    ADD COLUMN edit_version integer NOT NULL DEFAULT 0 CHECK (edit_version >= 0);

ALTER TABLE catalog.therapy_audit
    ALTER COLUMN therapy_id DROP NOT NULL,
    ADD COLUMN package_id text REFERENCES catalog.packages (id),
    ADD CONSTRAINT audit_has_one_record CHECK (num_nonnulls(therapy_id, package_id) = 1);

CREATE INDEX package_audit_record ON catalog.therapy_audit (package_id, id)
    WHERE package_id IS NOT NULL;

-- Preserve the existing audit-reader grant and global event cursor.
ALTER VIEW catalog.staff_therapy_history RENAME TO staff_catalog_history;
CREATE OR REPLACE VIEW catalog.staff_catalog_history AS
SELECT id, recorded_at, actor_subject, operation, therapy_id,
       jsonb_build_object(
           'name', previous_values->'name',
           'description', previous_values->'description',
           'priceMinor', previous_values->'priceMinor',
           'displayOrder', previous_values->'displayOrder',
           'published', previous_values->'published',
           'duration', previous_values->'duration',
           'homeDescription', previous_values->'homeDescription',
           'catalogDescription', previous_values->'catalogDescription',
           'summary', previous_values->'summary'
       ) AS previous_values,
       jsonb_build_object(
           'name', new_values->'name',
           'description', new_values->'description',
           'priceMinor', new_values->'priceMinor',
           'displayOrder', new_values->'displayOrder',
           'published', new_values->'published',
           'duration', new_values->'duration',
           'homeDescription', new_values->'homeDescription',
           'catalogDescription', new_values->'catalogDescription',
           'summary', new_values->'summary'
       ) AS new_values,
       package_id
FROM catalog.therapy_audit;
