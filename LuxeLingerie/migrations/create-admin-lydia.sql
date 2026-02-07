-- Create Admin User: Lydia
-- Run this in Supabase SQL Editor

-- Step 1: Create the auth user with email and password
-- Note: Supabase requires email for authentication
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'lydia@ladybeauty.com', -- Email for login
  crypt('selenahasastrongpassword', gen_salt('bf')), -- Hashed password
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"username":"lydia"}',
  NOW(),
  NOW(),
  '',
  '',
  '',
  ''
) RETURNING id;

-- Step 2: Get the user ID (you'll need this for the next step)
-- After running above, copy the UUID returned

-- Step 3: Create user profile and set as admin
-- Replace 'USER_ID_FROM_ABOVE' with actual UUID from previous INSERT
INSERT INTO user_profiles (
  id,
  username,
  is_admin,
  allow_marketing_updates,
  created_at,
  updated_at
) VALUES (
  (SELECT id FROM auth.users WHERE email = 'lydia@ladybeauty.com' LIMIT 1),
  'lydia',
  true,
  false,
  NOW(),
  NOW()
)
ON CONFLICT (id) 
DO UPDATE SET 
  is_admin = true,
  username = 'lydia';

-- Verify admin was created
SELECT 
  u.id,
  u.email,
  up.username,
  up.is_admin
FROM auth.users u
LEFT JOIN user_profiles up ON up.id = u.id
WHERE u.email = 'lydia@ladybeauty.com';

-- Expected result:
-- id: <some-uuid>
-- email: lydia@ladybeauty.com
-- username: lydia
-- is_admin: true
