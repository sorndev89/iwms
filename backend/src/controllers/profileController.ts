import { Request, Response } from 'express';
import { db } from '../db';
import { users, roles } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { success, error, notFound } from '../utils/response';
import bcrypt from 'bcryptjs';

export class ProfileController {
  static async show(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const [user] = await db.select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        phoneNumber: users.phoneNumber,
        gender: users.gender,
        profileImage: users.profileImage,
        status: users.status,
        roleName: roles.name,
        permissions: roles.permissions
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, userId))
      .limit(1);

      if (!user) return notFound(res, 'ບໍ່ພົບຜູ້ໃຊ້');
      return success(res, user);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { firstName, lastName, email, phoneNumber, gender, password, currentPassword } = req.body;

      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) return notFound(res);

      const updateData: any = {
        firstName,
        lastName,
        email,
        phoneNumber,
        gender,
        updatedAt: new Date()
      };

      if (password) {
        if (!currentPassword) return error(res, 'ກະລຸນາປ້ອນລະຫັດຜ່ານປັດຈຸບັນ', 400);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return error(res, 'ລະຫັດຜ່ານປັດຈຸບັນບໍ່ຖືກຕ້ອງ', 400);
        
        updateData.password = await bcrypt.hash(password, 10);
      }

      await db.update(users).set(updateData).where(eq(users.id, userId));

      return success(res, null, 'ອັບເດດໂປຣໄຟລສຳເລັດ');
    } catch (err: any) {
      console.error('Profile Update Error Detail:', err);
      if (err.code === 'ER_DUP_ENTRY') {
        if (err.message.includes('email')) return error(res, 'ອີເມວນີ້ມີໃນລະບົບແລ້ວ', 422);
        if (err.message.includes('phone_number')) return error(res, 'ເບີໂທລະສັບນີ້ມີໃນລະບົບແລ້ວ', 422);
      }
      return error(res, 'ບໍ່ສາມາດອັບເດດຂໍ້ມູນໄດ້: ' + err.message);
    }
  }

  static async uploadAvatar(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const file = (req as any).file;
      if (!file) return error(res, 'ບໍ່ພົບໄຟລທີ່ອັບໂຫຼດ', 400);

      const filePath = `/uploads/avatars/${file.filename}`;
      await db.update(users).set({ profileImage: filePath }).where(eq(users.id, userId));

      return success(res, { path: filePath }, 'ອັບໂຫຼດຮູບໂປຣໄຟລສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
