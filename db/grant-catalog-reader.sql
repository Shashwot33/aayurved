-- Run via psql as the catalog owner after migration. Use a dedicated login
-- without memberships, ownership, or prior grants.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"catalog_reader";
GRANT SELECT ON catalog.published_therapy_categories,
  catalog.published_therapies, catalog.published_packages TO :"catalog_reader";
COMMIT;
