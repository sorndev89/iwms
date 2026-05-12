import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { users, roles } from '../db/schema';
import { eq, or, sql } from 'drizzle-orm';
import { env } from '../config/env';
import { success, error, unauthorized } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

export class AuthController {

  /**
   * POST /api/auth/login
   */
  static async login(req: Request, res: Response) {
    try {
      const { email, password, remember } = req.body;

      if (!email || !password) {
        return error(res, 'ກະລຸນາປ້ອນຂໍ້ມູນບັນຊີ ແລະ ລະຫັດຜ່ານ', 422);
      }

      // 1. Smart Normalization
      const identity = email.trim();
      const phoneIdentity = identity.replace(/\D/g, '');

      // 2. Standard Join for MariaDB compatibility
      const results = await db.select({
        user: users,
        role: roles
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(or(
        eq(users.email, identity),
        eq(users.username, identity),
        eq(users.phoneNumber, identity),
        phoneIdentity.length > 5 ? eq(users.phoneNumber, phoneIdentity) : undefined
      ))
      .limit(1);

      const result = results[0];

      if (!result || !result.user) {
        return unauthorized(res, 'ຂໍ້ມູນບັນຊີ ຫຼື ລະຫັດຜ່ານ ບໍ່ຖືກຕ້ອງ');
      }

      const user = result.user;
      const role = result.role;

      if (user.status !== 'active') {
        return error(res, 'ບັນຊີຂອງທ່ານຖືກລະງັບການໃຊ້ງານ', 403);
      }

      // 3. Verify password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return unauthorized(res, 'ຂໍ້ມູນບັນຊີ ຫຼື ລະຫັດຜ່ານ ບໍ່ຖືກຕ້ອງ');
      }

      // 4. Parse permissions
      let permissions: string[] = [];
      if (role && role.permissions) {
        permissions = typeof role.permissions === 'string' 
          ? JSON.parse(role.permissions) 
          : (Array.isArray(role.permissions) ? role.permissions : []);
      }

      // 5. Generate JWT token - 30 days if remember is true
      const expiresIn = remember ? '30d' : (env.jwt.expiresIn || '1d');
      const refreshExpiresIn = remember ? '60d' : (env.jwt.refreshExpiresIn || '7d');

      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          warehouseId: user.warehouseId,
          permissions,
        },
        env.jwt.secret as jwt.Secret,
        { expiresIn: expiresIn as any }
      );

      const refreshToken = jwt.sign(
        { id: user.id },
        env.jwt.secret as jwt.Secret,
        { expiresIn: refreshExpiresIn as any }
      );

      return success(res, {
        token,
        refreshToken,
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          email: user.email,
          gender: user.gender,
          phoneNumber: user.phoneNumber,
          status: user.status,
          role: {
            ...role,
            permissions: permissions // Use the already parsed permissions array
          },
          warehouseId: user.warehouseId,
        },
      }, 'ເຂົ້າສູ່ລະບົບສຳເລັດ');

    } catch (err: any) {
      // For production, keep this generic. For debug, you can log err.message
      console.error('Login error:', err);
      return error(res, 'ເກີດຂໍ້ຜິດພາດໃນການເຂົ້າສູ່ລະບົບ');
    }
  }

  /**
   * GET /api/auth/me
   */
  static async me(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return unauthorized(res);

      const results = await db.select({
        user: users,
        role: roles
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, req.user.id))
      .limit(1);

      const result = results[0];
      if (!result || !result.user) return unauthorized(res, 'User not found');

      const { password, ...userData } = result.user;
      const roleData = result.role;
      if (roleData && typeof roleData.permissions === 'string') {
        try {
          roleData.permissions = JSON.parse(roleData.permissions);
        } catch {
          roleData.permissions = [];
        }
      }

      return success(res, { ...userData, role: roleData });
    } catch (err) {
      return error(res, 'ເກີດຂໍ້ຜິດພາດ');
    }
  }

  static async refresh(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) return unauthorized(res, 'Refresh token is required');

      const decoded = jwt.verify(refreshToken, env.jwt.secret) as any;

      const results = await db.select({
        user: users,
        role: roles
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, decoded.id))
      .limit(1);

      const result = results[0];
      if (!result || !result.user) return unauthorized(res, 'User not found');

      const user = result.user;
      let permissions: string[] = [];
      if (result.role && result.role.permissions) {
        permissions = typeof result.role.permissions === 'string'
          ? JSON.parse(result.role.permissions)
          : (Array.isArray(result.role.permissions) ? result.role.permissions : []);
      }

      const newToken = jwt.sign(
        {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          warehouseId: user.warehouseId,
          permissions,
        },
        env.jwt.secret as jwt.Secret,
        { expiresIn: env.jwt.expiresIn as any }
      );

      return success(res, { token: newToken });
    } catch (err) {
      return unauthorized(res, 'Invalid refresh token');
    }
  }

  static async logout(req: Request, res: Response) {
    return success(res, null, 'ອອກຈາກລະບົບສຳເລັດ');
  }
  
  static async updateProfile(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return unauthorized(res);
      const { firstName, lastName, phoneNumber, gender } = req.body;
      
      if (!firstName) {
        return error(res, 'ກະລຸນາປ້ອນຊື່ຂອງທ່ານ', 422);
      }

      await db.update(users)
        .set({
          firstName,
          lastName,
          phoneNumber,
          gender
        })
        .where(eq(users.id, req.user.id));
        
      return success(res, null, 'ອັບເດດຂໍ້ມູນສ່ວນຕົວສຳເລັດ');
    } catch (err: any) {
      console.error('Update Profile Error Detail:', err);
      if (err.code === 'ER_DUP_ENTRY') {
        return error(res, 'ເບີໂທລະສັບ ຫຼື ອີເມວ ນີ້ມີໃນລະບົບແລ້ວ', 422);
      }
      return error(res, 'ບໍ່ສາມາດອັບເດດຂໍ້ມູນໄດ້');
    }
  }

  static async changePassword(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return unauthorized(res);
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return error(res, 'ກະລຸນາປ້ອນຂໍ້ມູນລະຫັດຜ່ານໃຫ້ຄົບຖ້ວນ', 422);
      }
      
      // Get current user
      const [user] = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
      if (!user) return unauthorized(res);
      
      // Verify current password
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return error(res, 'ລະຫັດຜ່ານປັດຈຸບັນບໍ່ຖືກຕ້ອງ', 422);
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      await db.update(users)
        .set({
          password: hashedPassword,
          updatedAt: new Date()
        })
        .where(eq(users.id, req.user.id));
        
      return success(res, null, 'ປ່ຽນລະຫັດຜ່ານສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
