import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAdmin, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';
import { insertBannerSchema } from '../../shared/schema';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  const isAuthorized = await requireAdmin(req, res);
  if (!isAuthorized) return;

  const { id } = req.query;
  const bannerId = parseInt(id as string);

  if (isNaN(bannerId)) {
    return res.status(400).json({ message: 'Invalid banner ID' });
  }

  const supabase = getSupabaseAdmin();

  try {
    // PUT /api/banners/[id] - Update banner
    if (req.method === 'PUT') {
      const updates = insertBannerSchema.partial().parse(req.body);

      const { data, error } = await supabase
        .from('banners')
        .update(updates)
        .eq('id', bannerId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        return res.status(404).json({ message: 'Banner not found' });
      }

      return res.status(200).json(data);
    }

    // DELETE /api/banners/[id] - Delete banner
    if (req.method === 'DELETE') {
      const { error } = await supabase
        .from('banners')
        .delete()
        .eq('id', bannerId);

      if (error) {
        throw error;
      }

      return res.status(200).json({ message: 'Banner deleted successfully' });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
