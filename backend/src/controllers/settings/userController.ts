import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../../db';
import { users } from '../../db/schema';
import { eq, like, or, count } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';

export class UserController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = req.query.search as string;

      let where = undefined;
      if (search) {
        where = or(
          like(users.firstName, `%${search}%`),
          like(users.lastName, `%${search}%`),
          like(users.email, `%${search}%`),
          like(users.username, `%${search}%`)
        );
      }

      const [data, total] = await Promise.all([
        db.query.users.findMany({
          where,
          limit: perPage,
          offset,
          with: { role: true, warehouse: true },
          columns: { password: false } // ບໍ່ສົ່ງ password ອອກໄປ
        }),
        db.select({ count: count() }).from(users).where(where),
      ]);

      return paginated(res, data, Number(total[0]?.count || 0), page, perPage);
    } catch (err) {
      return error(res, 'Failed to fetch users');
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { password, ...userData } = req.body;
      const hashedPassword = await bcrypt.hash(password, 10);

      const [result] = await db.insert(users).values({
        firstName: userData.first_name || userData.firstName,
        lastName: userData.last_name || userData.lastName,
        username: userData.username,
        gender: userData.gender,
        phoneNumber: userData.phone_number || userData.phoneNumber,
        email: userData.email,
        password: hashedPassword,
        roleId: userData.role_id || userData.roleId,
        warehouseId: userData.warehouse_id || userData.warehouseId,
        status: userData.status || 'active',
      });

      const newUser = await db.query.users.findFirst({
        where: eq(users.id, result.insertId),
        with: { role: true }
      });
      return created(res, newUser);
    } catch (err: any) {
      if (err.code === 'ER_DUP_ENTRY') return error(res, 'ອີເມວ, ຊື່ຜູ້ໃຊ້ ຫຼື ເບີໂທ ນີ້ມີໃນລະບົບແລ້ວ', 409);
      return error(res, 'Failed to create user');
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { password, ...userData } = req.body;
      
      const updateData: any = {
        firstName: userData.first_name || userData.firstName,
        lastName: userData.last_name || userData.lastName,
        username: userData.username,
        gender: userData.gender,
        phoneNumber: userData.phone_number || userData.phoneNumber,
        email: userData.email,
        roleId: userData.role_id || userData.roleId,
        warehouseId: userData.warehouse_id || userData.warehouseId,
        status: userData.status,
      };

      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      await db.update(users).set(updateData).where(eq(users.id, id));
      return success(res, null, 'Updated successfully');
    } catch (err) {
      return error(res, 'Failed to update user');
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      await db.delete(users).where(eq(users.id, Number(req.params.id)));
      return success(res, null, 'Deleted successfully');
    } catch (err) {
      return error(res, 'Failed to delete user');
    }
  }
}
