-- Simplified auth model: enforce unique phone identifiers and ensure marketing opt-in defaults remain
-- Run in Supabase SQL editor

-- Ensure phone numbers are unique when present (allows NULL for users without phone)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_phone_unique
  ON user_profiles (phone)
  WHERE phone IS NOT NULL;

-- Preserve allow_marketing_updates default for any future inserts
ALTER TABLE user_profiles
  ALTER COLUMN allow_marketing_updates SET DEFAULT FALSE;
