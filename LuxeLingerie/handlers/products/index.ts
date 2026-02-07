import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { productService } from '../../lib/services/products';
import { requireAdmin } from '../../lib/middleware/auth';
import { insertProductSchema } from '../../shared/schema';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    // GET /api/products - Get all products with filters
    if (req.method === 'GET') {
      try {
        const filters = {
          moods: req.query.moods ? (req.query.moods as string).split(',') : undefined,
          sizes: req.query.sizes ? (req.query.sizes as string).split(',') : undefined,
          colors: req.query.colors ? (req.query.colors as string).split(',') : undefined,
          category: req.query.category as string | undefined,
          priceRange: req.query.minPrice && req.query.maxPrice
            ? [parseInt(req.query.minPrice as string), parseInt(req.query.maxPrice as string)] as [number, number]
            : undefined,
          search: req.query.search as string | undefined,
          featured: req.query.featured === 'true' ? true : undefined,
        };

        const products = await productService.getProducts(filters);
        return res.status(200).json(products);
      } catch (filterError) {
        console.error('[Products Handler] GET error:', filterError instanceof Error ? filterError.message : filterError);
        console.error('[Products Handler] Stack:', filterError instanceof Error ? filterError.stack : '');
        throw filterError;
      }
    }

    // POST /api/products - Create new product (admin only)
    if (req.method === 'POST') {
      const isAuthorized = await requireAdmin(req, res);
      if (!isAuthorized) return;

      const productData = insertProductSchema.parse(req.body);
      const product = await productService.createProduct(productData);
      return res.status(201).json(product);
    }

    // Method not allowed
    res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
