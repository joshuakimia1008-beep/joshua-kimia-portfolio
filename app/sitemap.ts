import type { MetadataRoute } from "next";
import { Query } from "node-appwrite";
import { tablesDB } from "@/lib/appwrite-server";

// Always generate the sitemap at request time so certificates created or
// deleted through the admin dashboard are reflected immediately.
export const dynamic = "force-dynamic";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://joshua-kimia-portfolio.vercel.app"
).replace(/\/+$/, "");

// Appwrite's maximum page size.
const PAGE_SIZE = 100;
// Safety guard against runaway loops (100 × 1,000 = 100,000 certificates).
const MAX_PAGES = 1000;

function toValidDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

async function getCertificationEntries(): Promise<MetadataRoute.Sitemap> {
  const databaseId = process.env.APPWRITE_DATABASE_ID;
  const tableId = process.env.APPWRITE_CERTIFICATIONS_TABLE_ID;

  if (!databaseId || !tableId) {
    console.warn(
      "Sitemap: Appwrite certifications environment variables are missing. Skipping certificate URLs.",
    );
    return [];
  }

  const entries: MetadataRoute.Sitemap = [];
  let cursor: string | undefined;

  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const queries = [Query.limit(PAGE_SIZE)];
      if (cursor) queries.push(Query.cursorAfter(cursor));

      const result = await tablesDB.listRows({
        databaseId,
        tableId,
        queries,
        total: false,
      });

      for (const row of result.rows) {
        entries.push({
          url: `${siteUrl}/certifications/${encodeURIComponent(row.$id)}`,
          lastModified:
            toValidDate(row.$updatedAt) ?? toValidDate(row.$createdAt),
          changeFrequency: "yearly",
          priority: 0.6,
        });
      }

      if (result.rows.length < PAGE_SIZE) break;
      cursor = result.rows[result.rows.length - 1].$id;
    }
  } catch (error) {
    console.warn(
      "Sitemap: Unable to fetch certifications from Appwrite. Returning available URLs only.",
      error,
    );
  }

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const certificationEntries = await getCertificationEntries();

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    ...certificationEntries,
  ];
}
