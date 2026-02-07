import type { VercelRequest, VercelResponse } from "@vercel/node";
import cors from "../../api/_middleware/cors.js";
import { handleError } from "../../lib/middleware/error";
import { getSeoEntities } from "../../lib/services/seo";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (cors(req, res)) return;

  try {
    if (req.method !== "GET") {
      return res.status(405).json({ message: "Method not allowed" });
    }

    const entities = await getSeoEntities();
    return res.status(200).json({
      categories: entities.categories,
      moods: entities.moods,
      colors: entities.colors,
      sizes: entities.sizes,
      locations: entities.locations,
    });
  } catch (error) {
    handleError(error, res);
  }
}
