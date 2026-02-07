import { supabase } from './supabaseClient';

/**
 * Test Supabase connection and configuration
 */
export async function testSupabaseConnection() {
  console.log('🔍 Testing Supabase connection...');
  
  const results = {
    configured: false,
    connected: false,
    authenticated: false,
    tablesAccessible: false,
    errors: [] as string[]
  };

  // Check if Supabase is configured
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    results.errors.push('Missing environment variables');
    console.error('❌ Supabase not configured');
    return results;
  }
  
  results.configured = true;
  console.log('✅ Supabase configured');
  console.log('   URL:', import.meta.env.VITE_SUPABASE_URL);

  try {
    // Test 1: Basic connection (check health)
    const { data: healthCheck, error: healthError } = await supabase
      .from('products')
      .select('count')
      .limit(1);
    
    if (healthError) {
      results.errors.push(`Connection error: ${healthError.message}`);
      console.error('❌ Connection failed:', healthError.message);
      return results;
    }

    results.connected = true;
    console.log('✅ Connected to Supabase');

    // Test 2: Check if tables exist
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id')
      .limit(1);

    if (productsError) {
      if (productsError.code === '42P01') {
        results.errors.push('Tables not created. Run migration SQL first.');
        console.error('❌ Tables do not exist. Please run supabase-migration.sql');
      } else {
        results.errors.push(`Database error: ${productsError.message}`);
        console.error('❌ Database error:', productsError.message);
      }
      return results;
    }

    results.tablesAccessible = true;
    console.log('✅ Tables accessible');

    // Test 3: Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.log('ℹ️ Not authenticated (this is okay for public access)');
    } else if (user) {
      results.authenticated = true;
      console.log('✅ User authenticated:', user.email);
    } else {
      console.log('ℹ️ No active session (this is okay)');
    }

    // Test 4: Check RLS policies
    const { data: settings, error: settingsError } = await supabase
      .from('settings')
      .select('*')
      .limit(1);

    if (settingsError) {
      console.warn('⚠️ RLS policies may need configuration:', settingsError.message);
    } else {
      console.log('✅ RLS policies working');
    }

    console.log('\n📊 Connection Test Summary:');
    console.log('   Configured:', results.configured ? '✅' : '❌');
    console.log('   Connected:', results.connected ? '✅' : '❌');
    console.log('   Tables Accessible:', results.tablesAccessible ? '✅' : '❌');
    console.log('   Authenticated:', results.authenticated ? '✅' : 'ℹ️ (not required)');

    return results;

  } catch (error: any) {
    // Ignore AbortError (caused by React StrictMode unmounting)
    if (error?.name === 'AbortError') {
      console.log('⚠️ Connection test aborted (React StrictMode)');
      return results;
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    results.errors.push(message);
    console.error('❌ Connection failed:', message);
    return results;
  }
}

/**
 * Quick check if Supabase is ready
 */
export async function isSupabaseReady(): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('products')
      .select('id')
      .limit(1);
    
    return !error || error.code !== '42P01'; // 42P01 = table doesn't exist
  } catch (e: any) {
    // Ignore AbortError
    if (e?.name === 'AbortError') return true;
    return false;
  }
}
