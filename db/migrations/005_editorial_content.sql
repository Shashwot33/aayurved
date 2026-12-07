CREATE TABLE catalog.blog_posts (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text NOT NULL CHECK (btrim(title) <> ''),
    excerpt text NOT NULL CHECK (btrim(excerpt) <> ''),
    cover_image text,
    body_markdown text NOT NULL,
    read_minutes integer NOT NULL CHECK (read_minutes > 0),
    tags text[] NOT NULL DEFAULT '{}',
    source_name text NOT NULL CHECK (btrim(source_name) <> ''),
    source_url text NOT NULL CHECK (source_url ~ '^https://'),
    license text NOT NULL CHECK (btrim(license) <> ''),
    image_credit text,
    status text NOT NULL CHECK (status IN ('draft', 'published')),
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT current_timestamp,
    updated_at timestamptz NOT NULL DEFAULT current_timestamp,
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX blog_posts_publication_order
    ON catalog.blog_posts (published_at DESC, created_at DESC)
    WHERE status = 'published';

CREATE TABLE catalog.reviews (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    title text NOT NULL CHECK (btrim(title) <> ''),
    first_name text,
    caption text,
    video_url text NOT NULL CHECK (video_url ~ '^https://'),
    thumbnail_url text,
    published boolean NOT NULL DEFAULT false,
    display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
    published_at timestamptz NOT NULL DEFAULT current_timestamp,
    created_at timestamptz NOT NULL DEFAULT current_timestamp
);

CREATE INDEX reviews_publication_order
    ON catalog.reviews (display_order, published_at DESC)
    WHERE published = true;

CREATE TRIGGER blog_posts_updated_at BEFORE UPDATE ON catalog.blog_posts
FOR EACH ROW EXECUTE FUNCTION catalog.touch_updated_at();

CREATE VIEW catalog.published_blog_posts AS
SELECT id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
       tags, source_name, source_url, license, image_credit, published_at
FROM catalog.blog_posts
WHERE status = 'published';

CREATE VIEW catalog.published_reviews AS
SELECT id, title, first_name, caption, video_url, thumbnail_url,
       display_order, published_at
FROM catalog.reviews
WHERE published = true;
