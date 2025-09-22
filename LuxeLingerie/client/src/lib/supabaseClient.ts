import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dtsfysvxixrhjyaxxede.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0c2Z5c3Z4aXhyaGp5YXh4ZWRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTAyNTI0MTMsImV4cCI6MjA2NTgyODQxM30.DXMP_AfAlih_qC6KuNFEpNX8Y-D24T-_RnBL-vV_FSY';

// Validate environment variables
if (!supabaseUrl || supabaseUrl === 'YOUR_SUPABASE_URL') {
  console.error('VITE_SUPABASE_URL is not configured. Please set it in your .env file.');
}

if (!supabaseAnonKey || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
  console.error('VITE_SUPABASE_ANON_KEY is not configured. Please set it in your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey); 