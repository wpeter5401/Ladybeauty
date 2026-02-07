-- ============================================
-- Checkout-driven identity fields
-- Created: February 5, 2026
-- ============================================

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS customer_phone TEXT,
  ADD COLUMN IF NOT EXISTS delivery_address JSONB;

CREATE INDEX IF NOT EXISTS idx_orders_customer_phone
  ON orders(customer_phone)
  WHERE customer_phone IS NOT NULL;

COMMENT ON COLUMN orders.customer_name IS 'Customer name captured at checkout';
COMMENT ON COLUMN orders.customer_email IS 'Customer email captured at checkout (optional)';
COMMENT ON COLUMN orders.customer_phone IS 'Customer phone captured at checkout';
COMMENT ON COLUMN orders.delivery_address IS 'Normalized delivery address details';
