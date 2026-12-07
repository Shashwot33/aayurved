-- Use a dedicated login without ownership, schema creation rights or other grants.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"catalog_writer";
GRANT SELECT (id, category_id, slug, name, description, price_minor, package_id,
              display_order, published, edit_version),
      UPDATE (name, description, price_minor, display_order, published, edit_version)
ON catalog.therapies TO :"catalog_writer";
GRANT INSERT (therapy_id, actor_subject, operation, previous_values, new_values)
ON catalog.therapy_audit TO :"catalog_writer";
COMMIT;
