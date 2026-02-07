// Test profile insertion directly
import { getSupabaseAdmin } from '../lib/db/supabase';

async function testProfileInsertion() {
  const supabase = getSupabaseAdmin();
  
  const testUserId = 'test-user-' + Date.now();
  
  console.log('🧪 Testing profile insertion with admin client...');
  console.log('Test user ID:', testUserId);
  
  // Test 1: Try to insert
  console.log('\n1️⃣ Attempting insert...');
  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      id: testUserId,
      username: 'testuser',
      phone: '+254712345678',
      allow_marketing_updates: false,
      is_admin: false,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('❌ Insert error:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
  } else {
    console.log('✅ Insert successful:', data);
  }

  // Test 2: Try to read it back
  console.log('\n2️⃣ Reading back...');
  const { data: readData, error: readError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', testUserId)
    .maybeSingle();

  if (readError) {
    console.error('❌ Read error:', readError);
  } else {
    console.log('✅ Read successful:', readData);
  }

  // Test 3: Check Supabase connection
  console.log('\n3️⃣ Testing raw query...');
  const { data: rawData, error: rawError } = await supabase
    .rpc('count', { table_name: 'user_profiles' })
    .maybeSingle();

  if (rawError) {
    console.warn('⚠️ RPC not available (expected), but connection works');
  } else {
    console.log('✅ RPC works:', rawData);
  }

  console.log('\n✅ Test complete!');
}

testProfileInsertion().catch(console.error);
