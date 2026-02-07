-- ============================================
-- ADD GUEST USER SUPPORT
-- ============================================
-- Run this migration in Supabase SQL Editor
-- This adds guest checkout and order tracking capabilities
-- Created: February 5, 2026

-- ============================================
-- STEP 1: ADD GUEST COLUMNS TO ORDERS TABLE
-- ============================================

-- Add columns for guest order tracking
ALTER TABLE orders 
  ADD COLUMN IF NOT EXISTS guest_phone TEXT,
  ADD COLUMN IF NOT EXISTS guest_order_tracking_id UUID DEFAULT gen_random_uuid();

-- ============================================
-- STEP 2: CREATE INDEXES FOR GUEST LOOKUPS
-- ============================================

-- Index for fast guest order lookup by phone
CREATE INDEX IF NOT EXISTS idx_orders_guest_phone 
  ON orders(guest_phone)
  WHERE guest_phone IS NOT NULL;

-- Index for order tracking ID (used in SMS links)
CREATE INDEX IF NOT EXISTS idx_orders_guest_tracking_id 
  ON orders(guest_order_tracking_id)
  WHERE guest_order_tracking_id IS NOT NULL;

-- Composite index for guest lookup (phone + order_number)
CREATE INDEX IF NOT EXISTS idx_orders_guest_lookup 
  ON orders(guest_phone, order_number)
  WHERE guest_phone IS NOT NULL;

-- ============================================
-- STEP 3: UPDATE RLS POLICIES FOR GUEST ACCESS
-- ============================================

-- Drop existing "Users can view own orders" policy if it exists
DROP POLICY IF EXISTS "Users can view own orders" ON orders;

-- New policy: Users can view their own orders OR guest orders with matching phone
CREATE POLICY "Users can view own orders or guest orders"
  ON orders FOR SELECT
  USING (
    -- Authenticated users see their orders
    (auth.uid() = user_id)
    OR
    -- Admins see all orders
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Note: Guest order lookup will use service role (bypass RLS)
-- via api/orders/guest-lookup.ts endpoint with phone validation

-- ============================================
-- STEP 4: UPDATE ORDERS TABLE TO ALLOW NULL USER_ID
-- ============================================

-- Ensure user_id can be NULL for guest orders
-- (Already configured in original schema: ON DELETE SET NULL)
-- This is just for documentation and verification

COMMENT ON COLUMN orders.user_id IS 'User ID if authenticated, NULL for guest orders';
COMMENT ON COLUMN orders.guest_phone IS 'Phone number for guest orders (used for order tracking without auth)';
COMMENT ON COLUMN orders.guest_order_tracking_id IS 'Unique tracking ID for guest orders (included in SMS links)';

-- ============================================
-- STEP 5: ADD VALIDATION CHECK (OPTIONAL)
-- ============================================

-- Ensure either user_id OR guest_phone is present (not both NULL)
-- Comment out if you want to allow orders with neither

ALTER TABLE orders 
  DROP CONSTRAINT IF EXISTS orders_user_or_guest_check;

ALTER TABLE orders 
  ADD CONSTRAINT orders_user_or_guest_check 
  CHECK (
    user_id IS NOT NULL OR guest_phone IS NOT NULL
  );

-- ============================================
-- STEP 6: UPDATE EXISTING ORDERS (BACKFILL)
-- ============================================

-- Backfill guest_order_tracking_id for existing orders without one
UPDATE orders 
SET guest_order_tracking_id = gen_random_uuid()
WHERE guest_order_tracking_id IS NULL;

-- Backfill guest_phone from phone column where user_id is NULL
UPDATE orders 
SET guest_phone = phone
WHERE user_id IS NULL 
  AND guest_phone IS NULL 
  AND phone IS NOT NULL;

-- ============================================
-- STEP 7: CREATE HELPER FUNCTION (OPTIONAL)
-- ============================================

-- Function to lookup guest order by phone + order number
-- This is used by the guest-lookup API endpoint
CREATE OR REPLACE FUNCTION lookup_guest_order(
  p_phone TEXT,
  p_order_number TEXT
)
RETURNS TABLE (
  id INT,
  order_number TEXT,
  status TEXT,
  total_amount INT,
  items JSONB,
  shipping_address JSONB,
  payment_method TEXT,
  payment_status TEXT,
  phone TEXT,
  guest_phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  -- Normalize phone number (remove spaces, ensure +254 prefix)
  p_phone := REGEXP_REPLACE(p_phone, '[^0-9+]', '', 'g');
  
  -- Handle Kenyan phone number formats
  IF p_phone ~ '^0[17]' THEN
    p_phone := '+254' || SUBSTRING(p_phone FROM 2);
  ELSIF p_phone ~ '^[17]' THEN
    p_phone := '+254' || p_phone;
  ELSIF NOT p_phone ~ '^\+' THEN
    p_phone := '+' || p_phone;
  END IF;

  RETURN QUERY
  SELECT 
    o.id,
    o.order_number,
    o.status,
    o.total_amount,
    o.items,
    o.shipping_address,
    o.payment_method,
    o.payment_status,
    o.phone,
    o.guest_phone,
    o.notes,
    o.created_at,
    o.updated_at
  FROM orders o
  WHERE o.order_number = p_order_number
    AND (o.guest_phone = p_phone OR o.phone = p_phone);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION lookup_guest_order TO anon, authenticated;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check new columns exist
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'orders'
  AND column_name IN ('guest_phone', 'guest_order_tracking_id')
ORDER BY column_name;

-- Check indexes exist
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'orders'
  AND indexname LIKE 'idx_orders_guest%'
ORDER BY indexname;

-- Count orders by type
SELECT 
  CASE 
    WHEN user_id IS NOT NULL THEN 'Authenticated'
    WHEN guest_phone IS NOT NULL THEN 'Guest'
    ELSE 'Unknown'
  END as order_type,
  COUNT(*) as count
FROM orders
GROUP BY 
  CASE 
    WHEN user_id IS NOT NULL THEN 'Authenticated'
    WHEN guest_phone IS NOT NULL THEN 'Guest'
    ELSE 'Unknown'
  END;

SELECT '✅ Guest support migration completed successfully!' as status;

-- ============================================
-- ROLLBACK (if needed)
-- ============================================
-- Uncomment and run these if you need to rollback:

-- DROP FUNCTION IF EXISTS lookup_guest_order;
-- DROP INDEX IF EXISTS idx_orders_guest_lookup;
-- DROP INDEX IF EXISTS idx_orders_guest_tracking_id;
-- DROP INDEX IF EXISTS idx_orders_guest_phone;
-- ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_user_or_guest_check;
-- ALTER TABLE orders DROP COLUMN IF EXISTS guest_order_tracking_id;
-- ALTER TABLE orders DROP COLUMN IF EXISTS guest_phone;

