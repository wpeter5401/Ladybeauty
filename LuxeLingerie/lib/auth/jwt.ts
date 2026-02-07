import { getSupabaseAdmin } from '../db/supabase';

export interface AuthUser {
  id: string;
  email?: string;
  phone?: string;
  isAdmin: boolean;
}

/**
 * Verify JWT token and return user information
 */
export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    console.log('[JWT] Verifying token...');
    const supabase = getSupabaseAdmin();
    
    // Verify the JWT token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      console.warn('[JWT] Token verification failed:', error?.message || 'No user returned');
      return null;
    }

    console.log(`[JWT] Token verified for user: ${user.id}`);

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.warn('[JWT] Profile lookup error:', profileError.message);
    }

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      isAdmin: profile?.is_admin || false
    };
  } catch (error) {
    console.error('[JWT] Token verification exception:', error);
    return null;
  }
}

/**
 * Extract Bearer token from Authorization header
 */
export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}
