import { createClient } from '@supabase/supabase-js';

let supabaseClient = null;

export function getSupabaseAdmin() {
  if (!supabaseClient) {
    const supabaseUrl =
      process.env.SUPABASE_URL ||
      process.env.supabase_url ||
      process.env.VITE_SUPABASE_URL;

    const supabaseServiceKey =
      process.env.SUPABASE_SERVICE_ROLE ||
      process.env.supabase_service_role ||
      process.env.VITE_SUPABASE_SERVICE_ROLE ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.supabase_service_role_key ||
      process.env.SUPABASE_SERVICE_KEY ||
      process.env.supabase_service_key ||
      process.env.SUPABASE_SERVICE_TOKEN ||
      process.env.supabase_service_token ||
      process.env.SUPABASE_SERVICE_API_KEY ||
      process.env.supabase_service_api_key ||
      process.env.SUPABASE_SERVICE_ROLE_SECRET ||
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
        persistSession: false,
      },
    });
  }

  return supabaseClient;
}

export function getSupabaseUser(accessToken) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  if (accessToken) {
    client.auth.setSession({
      access_token: accessToken,
      refresh_token: '',
    });
  }

  return client;
}

export default { getSupabaseAdmin, getSupabaseUser };
