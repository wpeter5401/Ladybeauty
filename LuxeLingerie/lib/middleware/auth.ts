import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyToken, extractBearerToken, type AuthUser } from '../auth/jwt';

export interface AuthRequest extends VercelRequest {
  user?: AuthUser;
}

/**
 * Middleware to require authentication
 */
export async function requireAuth(
  req: AuthRequest,
  res: VercelResponse
): Promise<boolean> {
  const token = extractBearerToken(req.headers.authorization as string);
  
  if (!token) {
    console.warn('[Auth Middleware] No token provided');
    res.status(401).json({ message: 'Authentication required', error: 'NO_TOKEN' });
    return false;
  }

  const user = await verifyToken(token);
  
  if (!user) {
    console.warn('[Auth Middleware] Token verification failed');
    res.status(401).json({ message: 'Invalid or expired token', error: 'INVALID_TOKEN' });
    return false;
  }

  console.log(`[Auth Middleware] Authentication successful for user: ${user.id}`);
  req.user = user;
  return true;
}

/**
 * Middleware to require admin access
 */
export async function requireAdmin(
  req: AuthRequest,
  res: VercelResponse
): Promise<boolean> {
  const isAuthenticated = await requireAuth(req, res);
  
  if (!isAuthenticated) {
    return false;
  }

  if (!req.user?.isAdmin) {
    res.status(403).json({ message: 'Admin access required' });
    return false;
  }

  return true;
}

/**
 * Optional authentication (does not block if missing/invalid)
 */
export async function tryAuth(req: AuthRequest): Promise<AuthUser | null> {
  const token = extractBearerToken(req.headers.authorization as string);
  if (!token) {
    return null;
  }

  const user = await verifyToken(token);
  if (!user) {
    return null;
  }

  req.user = user;
  return user;
}
