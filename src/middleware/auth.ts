import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  userRole?: string;
}

const DEFAULT_PRIMARY_ADMIN = 'techgadgetsk@gmail.com';

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const email = (req.user.email ?? '').toLowerCase().trim();
    const uid = req.user.uid;
    const displayName = typeof req.user.name === 'string' ? req.user.name : '';

    const primaryAdmin = (
      process.env['ADMIN_EMAIL'] || DEFAULT_PRIMARY_ADMIN
    )
      .toLowerCase()
      .trim();

    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    let role = existingRows[0]?.role ?? 'viewer';

    if (email && email === primaryAdmin) {
      role = 'admin';
    } else if (role === 'viewer') {
      // If no admin exists yet in DB at all, first signed-in user can claim admin in preview
      const adminCountRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'admin'));
      if ((adminCountRes[0]?.count ?? 0) === 0) {
        role = 'admin';
      }
    }

    await db
      .insert(users)
      .values({ uid, email, displayName, role })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName, role },
      });

    if (role !== 'admin' && role !== 'agent') {
      res.status(403).json({
        error: 'Forbidden: Administrator or sales agent access required.',
      });
      return;
    }

    req.userRole = role;
    next();
  } catch (error) {
    console.error('Admin role verification error:', error);
    res.status(500).json({ error: 'Failed to verify administrator permissions.' });
  }
};
