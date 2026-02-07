import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAuth, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';
import { insertWishlistItemSchema } from '../../shared/schema';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const isAuthenticated = await requireAuth(req, res);
    if (!isAuthenticated) return;

    const supabase = getSupabaseAdmin();
    const userId = req.user!.id;

    // GET /api/wishlist - Get user's wishlist with product details
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('wishlist')
        .select(`
          id,
          product_id,
          created_at,
          products (*)
        `)
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      // Transform to match expected format
      const items = (data || []).map((item: any) => ({
        ...item,
        productId: item.product_id,
        userId,
        product: item.products
      }));

      return res.status(200).json(items);
    }

    // POST /api/wishlist - Add item to wishlist
    if (req.method === 'POST') {
      const { productId } = req.body;

      if (!productId) {
        return res.status(400).json({ message: 'Product ID is required' });
      }

      // Check if already in wishlist
      const { data: existing } = await supabase
        .from('wishlist')
        .select('id')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .single();

      if (existing) {
        return res.status(400).json({ message: 'Item already in wishlist' });
      }

      const { data, error } = await supabase
        .from('wishlist')
        .insert({
          user_id: userId,
          product_id: productId
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return res.status(201).json(data);
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
