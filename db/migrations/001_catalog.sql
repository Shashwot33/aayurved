CREATE TABLE catalog.therapy_categories (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    title text NOT NULL CHECK (btrim(title) <> ''),
    display_order integer NOT NULL CHECK (display_order >= 0),
    published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT current_timestamp,
    updated_at timestamptz NOT NULL DEFAULT current_timestamp
);

CREATE TABLE catalog.packages (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    kind text NOT NULL CHECK (kind IN ('Package', 'Combination')),
    variant text,
    duration_label text NOT NULL CHECK (btrim(duration_label) <> ''),
    price_minor integer NOT NULL CHECK (price_minor >= 0),
    home_description text NOT NULL,
    catalog_description text NOT NULL,
    summary text NOT NULL,
    display_order integer NOT NULL CHECK (display_order >= 0),
    published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT current_timestamp,
    updated_at timestamptz NOT NULL DEFAULT current_timestamp
);

CREATE TABLE catalog.therapies (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    category_id text NOT NULL REFERENCES catalog.therapy_categories (id),
    slug text UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    catalog_name text CHECK (btrim(catalog_name) <> ''),
    price_minor integer CHECK (price_minor >= 0),
    package_id text REFERENCES catalog.packages (id),
    display_order integer NOT NULL CHECK (display_order >= 0),
    featured_order integer CHECK (featured_order IS NULL OR (featured_order >= 0 AND slug IS NOT NULL)),
    published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT current_timestamp,
    updated_at timestamptz NOT NULL DEFAULT current_timestamp,
    CHECK ((price_minor IS NULL) <> (package_id IS NULL))
);

CREATE INDEX therapy_category_order ON catalog.therapies (category_id, display_order, id);
CREATE INDEX therapy_package_reference ON catalog.therapies (package_id) WHERE package_id IS NOT NULL;
CREATE INDEX therapy_featured_order ON catalog.therapies (featured_order, id)
    WHERE published AND featured_order IS NOT NULL;
CREATE INDEX package_display_order ON catalog.packages (display_order, id) WHERE published;

CREATE FUNCTION catalog.touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := statement_timestamp();
    RETURN NEW;
END;
$$;

CREATE TRIGGER category_updated_at BEFORE UPDATE ON catalog.therapy_categories
FOR EACH ROW EXECUTE FUNCTION catalog.touch_updated_at();
CREATE TRIGGER package_updated_at BEFORE UPDATE ON catalog.packages
FOR EACH ROW EXECUTE FUNCTION catalog.touch_updated_at();
CREATE TRIGGER therapy_updated_at BEFORE UPDATE ON catalog.therapies
FOR EACH ROW EXECUTE FUNCTION catalog.touch_updated_at();

CREATE VIEW catalog.published_therapy_categories AS
SELECT id, title, display_order FROM catalog.therapy_categories WHERE published;

-- A therapy is visible only while its category and any referenced package are published.
CREATE VIEW catalog.published_therapies AS
SELECT t.id, t.category_id, t.slug, t.name, t.catalog_name, t.display_order,
       t.featured_order, coalesce(t.price_minor, p.price_minor) AS price_minor
FROM catalog.therapies t
JOIN catalog.therapy_categories c ON c.id = t.category_id
LEFT JOIN catalog.packages p ON p.id = t.package_id
WHERE t.published AND c.published AND (t.package_id IS NULL OR p.published);

CREATE VIEW catalog.published_packages AS
SELECT id, slug, name, kind, variant, duration_label, price_minor,
       home_description, catalog_description, summary, display_order
FROM catalog.packages
WHERE published;
