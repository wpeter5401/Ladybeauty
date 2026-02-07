import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Singleton pattern for Supabase client
let supabaseClient: SupabaseClient | null = null;

/**
 * Get or create Supabase client with service role key (for server-side operations)
 * Use this for admin operations that bypass RLS
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseClient) {
    // Check both uppercase and lowercase versions (Vercel can display them differently)
    const supabaseUrl = 
      process.env.SUPABASE_URL ?? 
      process.env.supabase_url ?? 
      process.env.VITE_SUPABASE_URL;
    
    // Accept a wide set of env var names to avoid production misconfig (Vercel often shows *_KEY)
    const supabaseServiceKey =
      process.env.SUPABASE_SERVICE_ROLE ??
      process.env.supabase_service_role ??
      process.env.VITE_SUPABASE_SERVICE_ROLE ??
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      process.env.supabase_service_role_key ??
      process.env.SUPABASE_SERVICE_KEY ??
      process.env.supabase_service_key ??
      process.env.SUPABASE_SERVICE_TOKEN ??
      process.env.supabase_service_token ??
      process.env.SUPABASE_SERVICE_API_KEY ??
      process.env.supabase_service_api_key ??
      process.env.SUPABASE_SERVICE_ROLE_SECRET ??
      process.env.supabase_service_role_secret;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing Supabase environment variables:');
      console.error('SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
      console.error('SUPABASE_SERVICE_ROLE:', supabaseServiceKey ? '✅ Set' : '❌ Missing');
      console.error('Available env keys:', Object.keys(process.env).filter(k => k.toLowerCase().includes('supabase')));
      throw new Error('Missing Supabase environment variables for admin client');
    }

    if (process.env.NODE_ENV !== 'production') {
      console.log('✅ Supabase Admin client initialized:', supabaseUrl);
    }

    supabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }

  return supabaseClient;
}

/**
 * Create a Supabase client for authenticated user operations
 * This respects RLS policies
 */
export function getSupabaseUser(accessToken?: string): SupabaseClient {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  // If access token is provided, set it for the client
  if (accessToken) {
    client.auth.setSession({
      access_token: accessToken,
      refresh_token: ''
    });
  }

  return client;
}
