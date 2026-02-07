-- Add manual payment support fields to settings table
ALTER TABLE settings 
  ADD COLUMN IF NOT EXISTS mpesa_paybill TEXT,
  ADD COLUMN IF NOT EXISTS mpesa_till TEXT,
  ADD COLUMN IF NOT EXISTS mpesa_phone TEXT,
  ADD COLUMN IF NOT EXISTS mpesa_account_name TEXT;

-- Add manual payment tracking fields to orders table
ALTER TABLE orders 
  ADD COLUMN IF NOT EXISTS mpesa_receipt_number TEXT,
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;

-- Update payment_method to support manual
-- No schema change needed, just documentation:
-- payment_method can now be: 'mpesa_auto', 'mpesa_manual', 'card', etc.

-- Update payment_status to support awaiting_confirmation
-- No schema change needed, just documentation:
-- payment_status can now be: 'pending', 'paid', 'failed', 'awaiting_confirmation'

-- Add index for order reconciliation
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_mpesa_receipt ON orders(mpesa_receipt_number);
