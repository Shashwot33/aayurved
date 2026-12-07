import "server-only";

import pg from "pg";
import { connection } from "next/server";
import { cache } from "react";
import { databaseOptions } from "./config";
import { localEditorialStore, localEditorialWritable } from "./editorial-local";
import type { TherapyDetail, TreatmentPackage } from "@/types/services";
import { treatmentFallbackImage } from "@/data/images";

export type EditorialOffering = {
  slug: string;
  kind: "therapy" | "package";
  name: string;
  category: string;
  duration: string;
  summary: string;
  description: string;
  image: string | null;
  packageType: "Package" | "Combination";
  published: boolean;
};

const local = localEditorialStore<EditorialOffering>("offerings");
let writePool: pg.Pool | undefined;
let readPool: pg.Pool | undefined;

function databaseMode() {
  return process.env.EDITORIAL_CATALOG_SOURCE === "database";
}

function pool(write: boolean) {
  if (write) return writePool ??= new pg.Pool({ ...databaseOptions("DATABASE_CONTENT_WRITER_URL"), max: 3 });
  return readPool ??= new pg.Pool({ ...databaseOptions("DATABASE_CONTENT_URL"), max: 5 });
}

export function offeringsWritable() {
  return databaseMode() ? process.env.CONTENT_ADMIN_WRITES_ENABLED === "true" : localEditorialWritable();
}

export async function adminOfferings() {
  if (!databaseMode()) return local.list();
  const { rows } = await pool(true).query<{ content: EditorialOffering }>(
    "SELECT content FROM catalog.editorial_offerings ORDER BY updated_at DESC",
  );
  return rows.map(({ content }) => content);
}

export const publishedOfferings = cache(async () => {
  await connection();
  if (!databaseMode()) return (await local.list()).filter((record) => record.published);
  const { rows } = await pool(false).query<{ content: EditorialOffering }>(
    "SELECT content FROM catalog.published_editorial_offerings ORDER BY updated_at DESC",
  );
  return rows.map(({ content }) => content);
});

export async function persistOffering(record: EditorialOffering, editing: boolean) {
  if (!offeringsWritable()) throw new Error("Catalog publishing is disabled in this deployment.");
  if (!databaseMode()) return local.change((items) => {
    const index = items.findIndex((item) => item.kind === record.kind && item.slug === record.slug);
    if (editing && index < 0) throw new Error("Offering could not be found.");
    if (!editing && index >= 0) throw new Error("That catalog URL is already in use.");
    if (editing) items[index] = record;
    else items.unshift(record);
  });

  const values = [record.kind, record.slug, JSON.stringify(record), record.published];
  const result = editing
    ? await pool(true).query("UPDATE catalog.editorial_offerings SET content=$3, published=$4, updated_at=now() WHERE kind=$1 AND slug=$2", values)
    : await pool(true).query("INSERT INTO catalog.editorial_offerings (kind, slug, content, published) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING", values);
  if (!result.rowCount) throw new Error(editing ? "Offering could not be found." : "That catalog URL is already in use.");
}

export async function removeEditorialPackage(slug: string) {
  if (!offeringsWritable()) throw new Error("Catalog publishing is disabled in this deployment.");
  if (!databaseMode()) return local.change((items) => {
    const index = items.findIndex((item) => item.kind === "package" && item.slug === slug);
    if (index < 0) return false;
    items.splice(index, 1);
    return true;
  });

  const result = await pool(true).query(
    "DELETE FROM catalog.editorial_offerings WHERE kind = 'package' AND slug = $1",
    [slug],
  );
  return Boolean(result.rowCount);
}

export function offeringDetail(record: EditorialOffering): TherapyDetail {
  return {
    slug: record.slug, name: record.name, price: "", category: record.category,
    duration: record.duration || "Ask the centre", image: record.image ?? treatmentFallbackImage,
    imageAlt: record.image ? record.name : "", shortDescription: record.summary,
    overview: record.description.split(/\n\s*\n/), whatItIs: "", howItIsDone: [], whyItIsDone: "",
    suitableFor: "", whatToExpect: "", goodToKnow: "", relatedSlugs: [],
  };
}

export function offeringPackage(record: EditorialOffering): TreatmentPackage {
  return {
    ...offeringDetail(record), type: record.packageType, homeDescription: record.summary,
    catalogDescription: record.summary, summary: record.summary,
  };
}
