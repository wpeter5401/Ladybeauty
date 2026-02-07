import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAdmin, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';
import { insertBannerSchema } from '../../shared/schema';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  const supabase = getSupabaseAdmin();

  try {
    // GET /api/banners - Get all banners (public)
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .or('is_active.eq.true,is_active.is.null')
        .order('order', { ascending: true });

      if (error) {
        throw error;
      }

      return res.status(200).json(data || []);
    }

    // POST /api/banners - Create banner (admin only)
    if (req.method === 'POST') {
      const isAuthorized = await requireAdmin(req, res);
      if (!isAuthorized) return;

      const bannerData = insertBannerSchema.parse(req.body);

      const { data, error } = await supabase
        .from('banners')
        .insert([bannerData])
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
