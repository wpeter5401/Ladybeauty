import { createClient } from '@supabase/supabase-js';

// Supabase configuration from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Debug: Log environment check
console.log('🔧 Supabase Configuration Check:');
console.log('   URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
console.log('   Key:', supabaseAnonKey ? '✅ Set' : '❌ Missing');

// Validate environment variables
if (!supabaseUrl) {
  console.error('❌ VITE_SUPABASE_URL is missing from .env.local');
  throw new Error('VITE_SUPABASE_URL is required');
}

if (!supabaseAnonKey) {
  console.error('❌ VITE_SUPABASE_ANON_KEY is missing from .env.local');
  throw new Error('VITE_SUPABASE_ANON_KEY is required');
}

console.log('✅ Supabase client initialized:', supabaseUrl);

// Create Supabase client with optimal settings for frontend
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage
  }
}); 