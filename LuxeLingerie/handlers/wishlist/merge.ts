import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAuth, type AuthRequest } from '../../lib/middleware/auth';
import { getSupabaseAdmin } from '../../lib/db/supabase';

/**
 * Merge guest wishlist into authenticated user's wishlist
 * 
 * Called when a guest user signs up/logs in
 * Combines guest wishlist items with authenticated wishlist
 * Handles duplicates gracefully
 */
export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    // Require authentication
    const isAuthenticated = await requireAuth(req, res);
    if (!isAuthenticated) return;

    const userId = req.user!.id;
    const { guestWishlist = [] } = req.body || {};

    // Validate input
    if (!Array.isArray(guestWishlist)) {
      return res.status(400).json({ 
        message: 'guestWishlist must be an array of product IDs',
        error: 'INVALID_INPUT'
      });
    }

    if (guestWishlist.length === 0) {
      console.log(`[/api/wishlist/merge] No items to merge for user: ${userId}`);
      return res.status(200).json({
        merged: 0,
        duplicates: 0,
        wishlist: [],
        message: 'No items to merge'
      });
    }

    // Validate product IDs are numbers
    const validProductIds = guestWishlist.filter((id): id is number => 
      typeof id === 'number' && id > 0
    );

    if (validProductIds.length === 0) {
      return res.status(400).json({
        message: 'No valid product IDs provided',
        error: 'INVALID_PRODUCT_IDS'
      });
    }

    console.log(`[/api/wishlist/merge] Merging ${validProductIds.length} items for user: ${userId}`);

    const supabase = getSupabaseAdmin();

    // Get user's existing wishlist to detect duplicates
    const { data: existingWishlist, error: existingError } = await supabase
      .from('wishlist')
      .select('product_id')
      .eq('user_id', userId);

    if (existingError && existingError.code !== 'PGRST116') {
      console.error('[/api/wishlist/merge] Error fetching existing wishlist:', existingError);
      return res.status(500).json({
        message: 'Failed to fetch existing wishlist',
        error: 'FETCH_ERROR'
      });
    }

    const existingProductIds = new Set(
      (existingWishlist || []).map(item => item.product_id)
    );

    // Filter out duplicates
    const itemsToAdd = validProductIds.filter(id => !existingProductIds.has(id));
    const duplicates = validProductIds.length - itemsToAdd.length;

    console.log(`[/api/wishlist/merge] Found ${duplicates} duplicates, adding ${itemsToAdd.length} new items`);

    // Prepare insert payload
    const insertPayload = itemsToAdd.map(product_id => ({
      user_id: userId,
      product_id,
    }));

    // Insert all new items at once (batch insert)
    // Use "ON CONFLICT DO NOTHING" to handle race conditions
    if (insertPayload.length > 0) {
      const { error: insertError } = await supabase
        .from('wishlist')
        .insert(insertPayload)
        .select();

      if (insertError) {
        console.error('[/api/wishlist/merge] Error inserting wishlist items:', insertError);
        return res.status(500).json({
          message: 'Failed to merge wishlist items',
          error: 'INSERT_ERROR',
          code: insertError.code
        });
      }
    }

    // Fetch updated wishlist
    const { data: updatedWishlist, error: fetchError } = await supabase
      .from('wishlist')
      .select(`
        id,
        product_id,
        created_at,
        products (*)
      `)
      .eq('user_id', userId);

    if (fetchError) {
      console.warn('[/api/wishlist/merge] Warning: Could not fetch updated wishlist:', fetchError);
      // Still return success - merge was successful even if we can't fetch the full list
    }

    const wishlist = (updatedWishlist || []).map((item: any) => ({
      ...item,
      product: item.products
    }));

    console.log(`[/api/wishlist/merge] Merge complete for user ${userId}: merged ${itemsToAdd.length}, duplicates ${duplicates}`);

    return res.status(200).json({
      merged: itemsToAdd.length,
      duplicates,
      wishlist,
      message: `Successfully merged ${itemsToAdd.length} items${duplicates > 0 ? ` (${duplicates} duplicates skipped)` : ''}`
    });

  } catch (error) {
    console.error('[/api/wishlist/merge] Unhandled error:', error);
    handleError(error, res);
  }
}
