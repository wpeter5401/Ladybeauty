import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAuth, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const isAuthenticated = await requireAuth(req, res);
    if (!isAuthenticated) return;

    if (req.method !== 'DELETE') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { productId } = req.query;
    const userId = req.user!.id;

    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required' });
    }

    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('wishlist')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', parseInt(productId as string));

    if (error) {
      throw error;
    }

    return res.status(200).json({ message: 'Removed from wishlist' });
  } catch (error) {
    handleError(error, res);
  }
}
