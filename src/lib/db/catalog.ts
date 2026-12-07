import "server-only";
import pg from "pg";
import type {
  CatalogPackageRecord,
  CatalogTherapyRecord,
  TherapyCategory,
  TherapyCatalogEntry,
  TreatmentPackage,
} from "../../types/services.ts";
import { CatalogDatabaseError, databaseOptions } from "./config.ts";
import { formatCatalogPrice } from "./price.ts";

let pool: pg.Pool | undefined;

async function rows<Row extends pg.QueryResultRow>(sql: string, values: string[] = []): Promise<Row[]> {
  if (!pool) {
    pool = new pg.Pool({ ...databaseOptions("DATABASE_URL"), max: 5, allowExitOnIdle: true });
    pool.on("error", () => console.error("Idle catalog database connection failed."));
  }

  try {
    return (await pool.query<Row>(sql, values)).rows;
  } catch {
    throw new CatalogDatabaseError("unavailable", "Published catalog data is unavailable.");
  }
}

type TherapyDetailRow = {
  slug: string;
  name: string;
  catalog_name: string | null;
  description: string | null;
  price_minor: number;
};
type CategoryRow = {
  category_id: string;
  title: string;
  therapy_id: string | null;
  slug: string | null;
  name: string | null;
  price_minor: number | null;
};
type PackageRow = {
  slug: string;
  name: string;
  kind: TreatmentPackage["type"];
  variant: string | null;
  duration_label: string;
  price_minor: number;
  home_description: string;
  catalog_description: string;
  summary: string;
};

const detailColumns = "slug, name, catalog_name, price_minor, description";
const packageColumns = "slug, name, kind, variant, duration_label, price_minor, home_description, catalog_description, summary";

function therapyDetail(row: TherapyDetailRow): CatalogTherapyRecord {
  return {
    slug: row.slug,
    name: row.name,
    price: formatCatalogPrice(row.price_minor),
    ...(row.catalog_name !== null && { catalogName: row.catalog_name }),
    ...(row.description !== null && { description: row.description }),
  };
}

function treatmentPackage(row: PackageRow): CatalogPackageRecord {
  return {
    slug: row.slug,
    name: row.name,
    type: row.kind,
    ...(row.variant !== null && { variant: row.variant }),
    duration: row.duration_label,
    price: formatCatalogPrice(row.price_minor),
    homeDescription: row.home_description,
    catalogDescription: row.catalog_description,
    summary: row.summary,
  };
}

export async function listTherapyCategories(): Promise<TherapyCategory[]> {
  const result = await rows<CategoryRow>(`
    SELECT c.id AS category_id, c.title, t.id AS therapy_id, t.slug,
           coalesce(t.catalog_name, t.name) AS name, t.price_minor
    FROM catalog.published_therapy_categories c
    LEFT JOIN catalog.published_therapies t ON t.category_id = c.id
    ORDER BY c.display_order, c.id, t.display_order, t.id
  `);
  const categories = new Map<string, { id: string; title: string; services: TherapyCatalogEntry[] }>();
  for (const row of result) {
    let category = categories.get(row.category_id);
    if (!category) {
      category = { id: row.category_id, title: row.title, services: [] };
      categories.set(row.category_id, category);
    }

    if (row.therapy_id !== null && row.name !== null && row.price_minor !== null) {
      category.services.push({
        id: row.therapy_id,
        name: row.name,
        price: formatCatalogPrice(row.price_minor),
        ...(row.slug !== null && { slug: row.slug }),
      });
    }
  }
  return [...categories.values()];
}

export async function listFeaturedTherapies(): Promise<CatalogTherapyRecord[]> {
  const result = await rows<TherapyDetailRow>(`
    SELECT ${detailColumns} FROM catalog.published_therapies
    WHERE featured_order IS NOT NULL
    ORDER BY featured_order, id
  `);
  return result.map(therapyDetail);
}

export async function listTherapies(): Promise<CatalogTherapyRecord[]> {
  const result = await rows<TherapyDetailRow>(`
    SELECT ${detailColumns} FROM catalog.published_therapies
    WHERE slug IS NOT NULL
    ORDER BY featured_order NULLS LAST, category_id, display_order, id
  `);
  return result.map(therapyDetail);
}

export async function findTherapy(slug: string): Promise<CatalogTherapyRecord | null> {
  const [row] = await rows<TherapyDetailRow>(`
    SELECT ${detailColumns} FROM catalog.published_therapies WHERE slug = $1
  `, [slug]);
  return row ? therapyDetail(row) : null;
}

export async function listPackages(): Promise<CatalogPackageRecord[]> {
  const result = await rows<PackageRow>(`
    SELECT ${packageColumns} FROM catalog.published_packages ORDER BY display_order, id
  `);
  return result.map(treatmentPackage);
}

export async function findPackage(slug: string): Promise<CatalogPackageRecord | null> {
  const [row] = await rows<PackageRow>(`
    SELECT ${packageColumns} FROM catalog.published_packages WHERE slug = $1
  `, [slug]);
  return row ? treatmentPackage(row) : null;
}

export async function listPublishedTherapySlugs(): Promise<string[]> {
  const result = await rows<{ slug: string }>(`
    SELECT slug FROM catalog.published_therapies
    WHERE slug IS NOT NULL
    ORDER BY featured_order NULLS LAST, category_id, display_order, id
  `);
  return result.map(({ slug }) => slug);
}
