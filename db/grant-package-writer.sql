-- Use a dedicated package login without ownership or inherited grants.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"package_writer";
GRANT SELECT (id, slug, name, duration_label, price_minor, home_description,
              catalog_description, summary, display_order, published, edit_version),
      UPDATE (name, duration_label, price_minor, home_description, catalog_description,
              summary, display_order, published, edit_version)
ON catalog.packages TO :"package_writer";
GRANT INSERT (package_id, actor_subject, operation, previous_values, new_values)
ON catalog.therapy_audit TO :"package_writer";
COMMIT;
