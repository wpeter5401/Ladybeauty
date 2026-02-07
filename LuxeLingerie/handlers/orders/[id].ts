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

    if (req.method !== 'GET') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { id } = req.query;
    const orderId = parseInt(id as string);

    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // In production, verify user owns this order
    // if (data.user_id !== req.user!.id) {
    //   return res.status(403).json({ message: 'Access denied' });
    // }

    return res.status(200).json(data);
  } catch (error) {
    handleError(error, res);
  }
}
