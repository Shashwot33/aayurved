-- Use a dedicated login without ownership, schema creation rights or other grants.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"content_writer";
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog.blog_posts TO :"content_writer";
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog.reviews TO :"content_writer";
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog.editorial_offerings TO :"content_writer";
GRANT SELECT, INSERT, DELETE ON catalog.clinic_credentials TO :"content_writer";
COMMIT;
