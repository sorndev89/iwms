import { Request, Response } from 'express';
import { db } from '../../db';
import { roles } from '../../db/schema';
import { eq, like, count } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';

export class RoleController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = req.query.search as string;
      let where = search ? like(roles.name, `%${search}%`) : undefined;

      const [data, total] = await Promise.all([
        db.select().from(roles).where(where).limit(perPage).offset(offset),
        db.select({ count: count() }).from(roles).where(where),
      ]);
      return paginated(res, data, Number(total[0]?.count || 0), page, perPage);
    } catch (err) { return error(res, 'Failed to fetch roles'); }
  }

  static async show(req: Request, res: Response) {
    try {
      const [result] = await db.select().from(roles).where(eq(roles.id, Number(req.params.id)));
      if (!result) return notFound(res);
      return success(res, result);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, permissions } = req.body;
      const [result] = await db.insert(roles).values({ name, permissions });
      const [newRole] = await db.select().from(roles).where(eq(roles.id, result.insertId));
      return created(res, newRole);
    } catch (err) { return error(res, 'Failed to create role'); }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, permissions } = req.body;
      await db.update(roles).set({ name, permissions }).where(eq(roles.id, Number(req.params.id)));
      const [updated] = await db.select().from(roles).where(eq(roles.id, Number(req.params.id)));
      return success(res, updated, 'Updated successfully');
    } catch (err) { return error(res, 'Failed to update role'); }
  }

  static async destroy(req: Request, res: Response) {
    try {
      await db.delete(roles).where(eq(roles.id, Number(req.params.id)));
      return success(res, null, 'Deleted successfully');
    } catch (err: any) {
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຜູ້ໃຊ້ຢູ່ໃນສິດທິນີ້', 409);
      return error(res, 'Failed to delete role');
    }
  }
}
