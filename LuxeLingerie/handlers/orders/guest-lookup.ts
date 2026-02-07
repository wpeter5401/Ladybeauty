import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { getSupabaseAdmin } from '../../lib/db/supabase';

/**
 * Guest order lookup endpoint
 * Allows guests to track orders without authentication
 * Requires phone number + order ID for security
 * 
 * Rate limited to prevent abuse
 */

// Simple in-memory rate limiting (production should use Redis)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(key: string, maxRequests = 5, windowMs = 60000): boolean {
  const now = Date.now();
  const limit = rateLimitMap.get(key);

  if (!limit || now > limit.resetTime) {
    // New window
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (limit.count >= maxRequests) {
    return false; // Rate limited
  }

  limit.count++;
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { phone, orderId } = req.body || {};

    // Validate input
    if (!phone || !orderId) {
      return res.status(400).json({
        message: 'Phone number and order ID are required',
        error: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Normalize phone number
    const normalizedPhone = phone.replace(/\D/g, '');
    if (normalizedPhone.length < 9) {
      return res.status(400).json({
        message: 'Invalid phone number',
        error: 'INVALID_PHONE'
      });
    }

    // Rate limit by phone (5 requests per minute)
    if (!checkRateLimit(`guest-lookup:${normalizedPhone}`, 5, 60000)) {
      return res.status(429).json({
        message: 'Too many requests. Please try again later.',
        error: 'RATE_LIMITED'
      });
    }

    console.log(`[/api/orders/guest-lookup] Looking up order: ${orderId} for phone: ${normalizedPhone}`);

    const supabase = getSupabaseAdmin();

    // Query order by ID and phone
    // Allow both guest_phone and user phone matching
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        customer_name,
        customer_email,
        customer_phone,
        delivery_address,
        total_amount,
        status,
        payment_method,
        items,
        created_at,
        updated_at,
        guest_phone,
        guest_order_tracking_id
      `)
      .or(`order_number.eq.${orderId},guest_order_tracking_id.eq.${orderId},id.eq.${orderId}`)
      .single();

    // Check for guest phone match
    if (error && error.code !== 'PGRST116') {
      console.error('[/api/orders/guest-lookup] Database error:', error);
      return res.status(500).json({
        message: 'Failed to lookup order',
        error: 'DATABASE_ERROR'
      });
    }

    if (!order) {
      console.warn(`[/api/orders/guest-lookup] Order not found: ${orderId}`);
      return res.status(404).json({
        message: 'Order not found. Please check the order ID and try again.',
        error: 'ORDER_NOT_FOUND'
      });
    }

    // Verify phone number matches (for security)
    const orderPhone = (order.guest_phone || order.customer_phone || '').replace(/\D/g, '');
    if (orderPhone !== normalizedPhone) {
      console.warn(`[/api/orders/guest-lookup] Phone mismatch for order: ${orderId}`);
      return res.status(403).json({
        message: 'Phone number does not match this order',
        error: 'PHONE_MISMATCH'
      });
    }

    // Format response
    const formattedOrder = {
      orderId: order.order_number || order.id,
      trackingId: order.guest_order_tracking_id,
      customerName: order.customer_name,
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone || order.guest_phone,
      deliveryAddress: order.delivery_address,
      items: order.items || [],
      totalAmount: order.total_amount,
      status: order.status,
      paymentMethod: order.payment_method,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      canEdit: false, // Guests cannot modify orders
      canTrack: true,
    };

    console.log(`[/api/orders/guest-lookup] Order found: ${orderId}, status: ${order.status}`);

    return res.status(200).json({
      order: formattedOrder,
      canTrack: true,
      message: 'Order found successfully'
    });

  } catch (error) {
    console.error('[/api/orders/guest-lookup] Unhandled error:', error);
    handleError(error, res);
  }
}
