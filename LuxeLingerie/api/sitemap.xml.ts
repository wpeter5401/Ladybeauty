import type { VercelRequest, VercelResponse } from "@vercel/node";
import cors from "./_middleware/cors.js";
import { handleError } from "../lib/middleware/error";
import { getSeoEntities, buildSitemapEntries } from "../lib/services/seo";
import { SEO_DOMAIN } from "../shared/seo";

const getDomain = (req: VercelRequest) => {
  const host = (req.headers["x-forwarded-host"] || req.headers.host) as string | undefined;
  const proto = (req.headers["x-forwarded-proto"] as string | undefined) || "https";
  return host ? `${proto}://${host}` : SEO_DOMAIN;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (cors(req, res)) return;

  try {
    if (req.method !== "GET") {
      return res.status(405).send("Method not allowed");
    }

    const domain = getDomain(req);
    const { products } = await getSeoEntities();
    const entries = buildSitemapEntries(products, domain);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      entries.map((entry) => {
        return `  <url>\n    <loc>${entry.loc}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`;
      }).join("\n") +
      `\n</urlset>`;

    res.setHeader("Content-Type", "application/xml");
    return res.status(200).send(xml);
  } catch (error) {
    handleError(error, res);
  }
}
