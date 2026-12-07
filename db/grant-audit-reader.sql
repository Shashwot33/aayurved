-- Use a dedicated login with no existing grants or role memberships.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"audit_reader";
GRANT SELECT ON catalog.staff_catalog_history TO :"audit_reader";
COMMIT;
