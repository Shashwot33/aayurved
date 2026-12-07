import { createHash } from "node:crypto";
import pg from "pg";
import { databaseOptions } from "../src/lib/db/config.ts";

const articles = [
  { title: "Ayurveda", slug: "getting-to-know-ayurveda", tags: ["Ayurveda", "Introduction"] },
  { title: "Dosha", slug: "the-three-doshas-in-ayurvedic-thought", tags: ["Ayurveda", "Doshas"] },
  { title: "Abhyanga", slug: "abhyanga-and-traditional-oil-massage", tags: ["Massage", "Abhyanga"] },
  { title: "Panchakarma", slug: "panchakarma-as-a-traditional-program", tags: ["Ayurveda", "Panchakarma"] },
  { title: "Shirodhara", slug: "shirodhara-a-traditional-forehead-treatment", tags: ["Ayurveda", "Shirodhara"] },
  { title: "Swedana", slug: "swedana-and-traditional-warmth-practices", tags: ["Ayurveda", "Steam"] },
  { title: "Turmeric", slug: "turmeric-in-food-and-tradition", tags: ["Herbs", "Turmeric"] },
  { title: "Withania somnifera", slug: "ashwagandha-traditional-use-and-caution", tags: ["Herbs", "Ashwagandha"] },
  { title: "Triphala", slug: "triphala-a-traditional-herbal-formulation", tags: ["Herbs", "Triphala"] },
  { title: "Tulsi", slug: "tulsi-in-traditional-use", tags: ["Herbs", "Tulsi"] },
  { title: "Dinacharya", slug: "dinacharya-a-traditional-daily-routine", tags: ["Ayurveda", "Daily routine"] },
  { title: "Acupuncture", slug: "acupuncture-a-traditional-practice", tags: ["Traditional practices", "Acupuncture"] },
];

type Summary = {
  title: string;
  extract: string;
  content_urls?: { desktop?: { page?: string } };
  type?: string;
};

function isSummary(value: unknown): value is Summary {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.title !== "string" ||
    typeof candidate.extract !== "string" ||
    candidate.type === "disambiguation"
  ) return false;
  const urls = candidate.content_urls;
  if (urls === undefined) return true;
  if (!urls || typeof urls !== "object") return false;
  const desktop = (urls as Record<string, unknown>).desktop;
  return desktop === undefined ||
    (!!desktop && typeof desktop === "object" &&
      ((desktop as Record<string, unknown>).page === undefined ||
        typeof (desktop as Record<string, unknown>).page === "string"));
}

async function fetchSummary(title: string): Promise<Summary> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
  const response = await fetch(url, {
    headers: { "User-Agent": "KanchanAyurvedaEditorialSeed/1.0 (content setup)" },
  });
  if (!response.ok) throw new Error(`Wikipedia returned HTTP ${response.status} for ${title}.`);
  const summary: unknown = await response.json();
  if (!isSummary(summary)) {
    throw new Error(`Wikipedia did not return a usable article for ${title}.`);
  }
  return summary;
}

function excerptFrom(text: string): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  return sentences.slice(0, 2).join(" ").trim().slice(0, 700);
}

async function main() {
  const pool = new pg.Pool({ ...databaseOptions("DATABASE_ADMIN_URL"), max: 1 });
  try {
    const records = [];
    for (const article of articles) {
      const summary = await fetchSummary(article.title);
      const sourceUrl =
        summary.content_urls?.desktop?.page ??
        `https://en.wikipedia.org/wiki/${encodeURIComponent(summary.title.replaceAll(" ", "_"))}`;
      const body = summary.extract.trim();
      const readMinutes = Math.max(1, Math.ceil(body.split(/\s+/).length / 220));
      const title = `${summary.title}: an introductory overview`;
      records.push({
        ...article,
        id: `wiki-${createHash("sha256").update(article.slug).digest("hex").slice(0, 20)}`,
        title,
        excerpt: excerptFrom(body),
        bodyMarkdown: `## Overview\n\n${body}\n\n## Further context\n\nThis article summarizes introductory material from the cited source. Traditional descriptions are not a diagnosis or a substitute for advice from a qualified health professional.\n\nGeneral information, not medical advice.`,
        readMinutes,
        sourceUrl,
      });
    }

    await pool.query("BEGIN");
    try {
      for (const record of records) {
        await pool.query(`
          INSERT INTO catalog.blog_posts (
            id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
            tags, source_name, source_url, license, image_credit, status, published_at
          ) VALUES ($1, $2, $3, $4, NULL, $5, $6, $7, 'Wikipedia', $8, 'CC BY-SA 4.0', NULL, 'draft', NULL)
          ON CONFLICT (slug) DO NOTHING
        `, [
          record.id,
          record.slug,
          record.title,
          record.excerpt,
          record.bodyMarkdown,
          record.readMinutes,
          record.tags,
          record.sourceUrl,
        ]);
      }
      await pool.query("COMMIT");
    } catch (error) {
      await pool.query("ROLLBACK");
      throw error;
    }
    console.info(`Seeded ${records.length} attributed draft articles.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Blog seed failed.", error);
  process.exitCode = 1;
});
