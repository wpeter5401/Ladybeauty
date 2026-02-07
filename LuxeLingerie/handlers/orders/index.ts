import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAuth, tryAuth, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();

    // GET /api/orders - Get authenticated user's orders
    if (req.method === 'GET') {
      const isAuthenticated = await requireAuth(req, res);
      if (!isAuthenticated) return;
      const userId = req.user!.id;

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      return res.status(200).json(data || []);
    }

    // POST /api/orders - Create new order (guest or authenticated)
    if (req.method === 'POST') {
      const authUser = await tryAuth(req);
      const userId = authUser?.id || null;

      const {
        items,
        totalAmount,
        shippingAddress,
        paymentMethod,
        paymentStatus,
        phone,
        notes,
        mpesaReceiptNumber,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
      } = req.body;

      if (!items || !totalAmount || !paymentMethod) {
        return res.status(400).json({ message: 'Missing required order information' });
      }

      if (!userId && !phone && !(shippingAddress?.phone || customerPhone)) {
        return res.status(400).json({ message: 'Phone number is required for guest orders' });
      }

      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      const resolvedName = customerName || shippingAddress?.name || null;
      const resolvedPhone = customerPhone || shippingAddress?.phone || phone || null;
      const resolvedEmail = customerEmail || shippingAddress?.email || null;
      const resolvedDeliveryAddress = deliveryAddress || shippingAddress || null;

      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          status: 'pending',
          total_amount: totalAmount,
          items,
          shipping_address: shippingAddress,
          delivery_address: resolvedDeliveryAddress,
          customer_name: resolvedName,
          customer_email: resolvedEmail,
          customer_phone: resolvedPhone,
          guest_phone: userId ? null : resolvedPhone,
          payment_method: paymentMethod,
          payment_status: paymentStatus || 'pending',
          mpesa_receipt_number: mpesaReceiptNumber || null,
          phone: resolvedPhone,
          notes,
          user_id: userId
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return res.status(201).json({
        orderNumber: data.order_number,
        trackingId: data.guest_order_tracking_id,
        order: data,
      });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
