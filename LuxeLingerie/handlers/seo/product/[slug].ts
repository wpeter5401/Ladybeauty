import type { VercelRequest, VercelResponse } from "@vercel/node";
import cors from "../../../api/_middleware/cors.js";
import { handleError } from "../../../lib/middleware/error";
import { productService } from "../../../lib/services/products";
import {
  buildImageAlt,
  buildImageFilename,
  buildProductDescription,
  buildProductSchema,
  buildProductTitle,
  buildProductUrl,
  SEO_DOMAIN,
} from "../../../shared/seo";
import { buildProductInternalLinks } from "../../../lib/services/seo";

const getDomain = (req: VercelRequest) => {
  const host = (req.headers["x-forwarded-host"] || req.headers.host) as string | undefined;
  const proto = (req.headers["x-forwarded-proto"] as string | undefined) || "https";
  return host ? `${proto}://${host}` : SEO_DOMAIN;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (cors(req, res)) return;

  try {
    if (req.method !== "GET") {
      return res.status(405).json({ message: "Method not allowed" });
    }

    const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
    const match = slug?.match(/-(\d+)$/);
    const id = match ? Number(match[1]) : Number(req.query.id);

    if (!id) {
      return res.status(400).json({ message: "Invalid product identifier" });
    }

    const product = await productService.getProduct(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const domain = getDomain(req);
    const title = buildProductTitle(product);
    const description = buildProductDescription(product);
    const url = buildProductUrl(product, domain);
    const schema = buildProductSchema(product, domain);

    const images = (product.images || []).map((image, index) => ({
      url: image.startsWith("http") ? image : `${domain}${image.startsWith("/") ? "" : "/"}${image}`,
      alt: buildImageAlt(product, index),
      filename: buildImageFilename(product, index),
    }));

    const internalLinks = buildProductInternalLinks(product, domain);

    return res.status(200).json({
      meta: { title, description, url },
      schema,
      images,
      internalLinks,
    });
  } catch (error) {
    handleError(error, res);
  }
}
