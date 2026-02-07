import type { VercelResponse } from '@vercel/node';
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

    const { id } = req.query;
    const orderId = parseInt(id as string, 10);

    if (Number.isNaN(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const supabase = getSupabaseAdmin();

    if (req.method === 'PUT') {
      const { status, payment_status, mpesa_receipt_number, notes } = req.body || {};

      const updates: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (status) updates.status = status;
      if (payment_status) updates.payment_status = payment_status;
      if (mpesa_receipt_number) updates.mpesa_receipt_number = mpesa_receipt_number;
      if (notes !== undefined) updates.notes = notes;

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', orderId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return res.status(200).json(data);
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
