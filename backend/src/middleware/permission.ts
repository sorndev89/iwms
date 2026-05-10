import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { roles } from '../db/schema';
import { eq } from 'drizzle-orm';
import { error } from '../utils/response';

export const checkPermission = (requiredPermission: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;
      if (!user || !user.roleId) {
        return error(res, 'Unauthorized: No role assigned', 401);
      }

      // 1. Get role with permissions JSON
      const [role] = await db.select({
        permissions: roles.permissions
      })
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);

      if (!role) {
        return error(res, 'Unauthorized: Role not found', 401);
      }

      let permissions: string[] = [];
      try {
        if (typeof role.permissions === 'string') {
          permissions = JSON.parse(role.permissions);
        } else if (Array.isArray(role.permissions)) {
          permissions = role.permissions as string[];
        }
      } catch (e) {
        console.error('Failed to parse permissions:', e);
        permissions = [];
      }
      
      const hasPermission = permissions.some(p => {
        if (p === '*') return true;
        if (p.endsWith('.*')) {
          const prefix = p.split('.*')[0];
          return requiredPermission.startsWith(prefix);
        }
        return p === requiredPermission;
      });

      if (!hasPermission) {
        return error(res, `Forbidden: Missing permission [${requiredPermission}]`, 403);
      }

      next();
    } catch (err) {
      console.error('Permission check error:', err);
      return error(res, 'Internal Server Error during permission check', 500);
    }
  };
};
