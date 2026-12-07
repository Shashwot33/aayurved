-- Use a dedicated reader without ownership, memberships, or unrelated grants.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA catalog TO :"content_reader";
GRANT SELECT ON catalog.published_blog_posts, catalog.published_reviews TO :"content_reader";
GRANT SELECT ON catalog.published_editorial_offerings TO :"content_reader";
GRANT SELECT ON catalog.public_clinic_credentials TO :"content_reader";
COMMIT;
