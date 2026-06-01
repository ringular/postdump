// Auth middleware — verifies Supabase JWT and injects req.userId
// Falls back to extracting userId from query/body/params when Supabase is not configured
import { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../supabase';

// Extend Express Request to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/**
 * Required — rejects with 401 if no valid auth present.
 * Use for routes that MUST be authenticated (e.g. modifying data).
 */
export function authRequired(req: Request, res: Response, next: NextFunction): void {
  (async () => {
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      // Supabase not configured — fall back to userId in query/body/params
      const userId =
        (req.query.userId as string) ||
        req.body?.userId ||
        req.params?.userId;

      if (!userId) {
        res.status(401).json({ error: 'Authentication required — missing userId' });
        return;
      }
      req.userId = userId;
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required — missing Bearer token' });
      return;
    }

    const token = authHeader.slice(7);
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }

    req.userId = user.id;
    next();
  })().catch(next);
}

/**
 * Optional — sets req.userId when auth is present, skips otherwise.
 * Use for routes that work both authenticated and unauthenticated (e.g. read endpoints).
 */
export function authOptional(req: Request, _res: Response, next: NextFunction): void {
  (async () => {
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      // Supabase not configured — try query/body/params
      const userId =
        (req.query.userId as string) ||
        req.body?.userId ||
        req.params?.userId;
      if (userId) req.userId = userId;
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return next();

    const token = authHeader.slice(7);
    try {
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) req.userId = user.id;
    } catch {
      // Ignore invalid tokens for optional auth
    }
    next();
  })().catch(next);
}
