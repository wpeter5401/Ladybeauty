import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { productService } from '../../lib/services/products';
import { requireAdmin } from '../../lib/middleware/auth';
import { insertProductSchema } from '../../shared/schema';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  const { id } = req.query;
  const productId = parseInt(id as string);

  if (isNaN(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    // GET /api/products/[id] - Get single product
    if (req.method === 'GET') {
      const product = await productService.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      return res.status(200).json(product);
    }

    // PUT /api/products/[id] - Update product (admin only)
    if (req.method === 'PUT') {
      const isAuthorized = await requireAdmin(req, res);
      if (!isAuthorized) return;

      const updates = insertProductSchema.partial().parse(req.body);
      const product = await productService.updateProduct(productId, updates);

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      return res.status(200).json(product);
    }

    // DELETE /api/products/[id] - Delete product (admin only)
    if (req.method === 'DELETE') {
      const isAuthorized = await requireAdmin(req, res);
      if (!isAuthorized) return;

      const success = await productService.deleteProduct(productId);

      if (!success) {
        return res.status(404).json({ message: 'Product not found' });
      }

      return res.status(200).json({ message: 'Product deleted successfully' });
    }

    // Method not allowed
    res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
