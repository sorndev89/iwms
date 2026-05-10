import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { unauthorized } from '../utils/response';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    roleId: number;
    warehouseId?: number;
    permissions?: string[];
  };
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Access token is required');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.jwt.secret) as any;
    req.user = {
      id: decoded.id,
      email: decoded.email,
      roleId: decoded.roleId,
      warehouseId: decoded.warehouseId,
      permissions: decoded.permissions,
    };
    next();
  } catch (err) {
    return unauthorized(res, 'Invalid or expired token');
  }
};
