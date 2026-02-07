import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../../api/_middleware/cors.js';
import { handleError } from '../../../lib/middleware/error';
import { requireAdmin, type AuthRequest } from '../../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../../lib/db/supabase';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const isAuthorized = await requireAdmin(req, res);
    if (!isAuthorized) return;

    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('orders')
        .select('*, user_profiles!inner(username, phone)')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      return res.status(200).json(data || []);
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
