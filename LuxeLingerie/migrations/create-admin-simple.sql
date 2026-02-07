-- Simple Admin Creation (Alternative Method)
-- This assumes you already created user via Supabase Dashboard

-- Option 1: If user already exists, just promote to admin
UPDATE user_profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users 
  WHERE email = 'lydia@ladybeauty.com' 
  LIMIT 1
);

-- Option 2: If user doesn't have profile yet, create it
INSERT INTO user_profiles (id, username, is_admin)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'lydia@ladybeauty.com' LIMIT 1),
  'lydia',
  true
)
ON CONFLICT (id) 
DO UPDATE SET is_admin = true, username = 'lydia';

-- Verify
SELECT 
  u.email,
  up.username,
  up.is_admin
FROM auth.users u
JOIN user_profiles up ON up.id = u.id
WHERE u.email = 'lydia@ladybeauty.com';
