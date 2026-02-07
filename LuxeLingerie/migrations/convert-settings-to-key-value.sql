-- Migration: normalize settings table to key/value storage
-- Run in Supabase SQL editor. Creates key/value rows from legacy column data, removes column-only rows, and drops legacy manual-payment columns.

BEGIN;

-- 1) Capture the legacy column-shaped row (if any). Guard column presence to avoid 42703.
WITH legacy AS (
  SELECT *
  FROM settings
  WHERE key IS NULL
  ORDER BY id DESC
  LIMIT 1
)
-- 2) Upsert manualPayment from column fields to key/value (only if those columns exist)
INSERT INTO settings (key, value, updated_at)
SELECT
  'manualPayment',
  jsonb_strip_nulls(
    jsonb_build_object(
      'enabled', true,
      'mpesaPaybill', l.mpesa_paybill,
      'mpesaTill', l.mpesa_till,
      'mpesaPhone', l.mpesa_phone,
      'accountName', l.mpesa_account_name
    )
  ),
  NOW()
FROM legacy l
WHERE (SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns c
        WHERE c.table_name = 'settings'
          AND c.column_name IN ('mpesa_paybill','mpesa_till','mpesa_phone','mpesa_account_name')
      ))
  AND (
    l.mpesa_paybill IS NOT NULL OR
    l.mpesa_till IS NOT NULL OR
    l.mpesa_phone IS NOT NULL OR
    l.mpesa_account_name IS NOT NULL
  )
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = EXCLUDED.updated_at;

-- 3) Remove the legacy row(s) with NULL key now that data is migrated
DELETE FROM settings
WHERE key IS NULL;

-- 4) (Optional but recommended) drop legacy manual-payment columns so future inserts stay key/value only
ALTER TABLE settings
  DROP COLUMN IF EXISTS mpesa_paybill,
  DROP COLUMN IF EXISTS mpesa_till,
  DROP COLUMN IF EXISTS mpesa_phone,
  DROP COLUMN IF EXISTS mpesa_account_name;

COMMIT;
