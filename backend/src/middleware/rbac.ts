import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { forbidden } from '../utils/response';

/**
 * Role-based access control middleware.
 * Check if user has specific permission(s) in their role's permissions array.
 */
export const requirePermission = (...requiredPermissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return forbidden(res, 'Authentication required');
    }

    const userPermissions = req.user.permissions || [];

    // Super admin bypass
    if (userPermissions.includes('*')) {
      return next();
    }

    const hasPermission = requiredPermissions.some(perm => userPermissions.includes(perm));

    if (!hasPermission) {
      return forbidden(res, 'You do not have permission to perform this action');
    }

    next();
  };
};
