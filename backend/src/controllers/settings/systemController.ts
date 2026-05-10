import { Request, Response } from 'express';
import { db } from '../../db';
import { settings } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { success, error } from '../../utils/response';

export class SystemController {
  
  static async getSettings(req: Request, res: Response) {
    try {
      const data = await db.query.settings.findFirst();
      return success(res, data);
    } catch (err) {
      return error(res);
    }
  }

  static async updateSettings(req: Request, res: Response) {
    try {
      const data = req.body;
      const current = await db.query.settings.findFirst();

      if (current) {
        await db.update(settings)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(settings.id, current.id));
      } else {
        await db.insert(settings).values(data);
      }

      return success(res, null, 'ອັບເດດຂໍ້ມູນລະບົບສຳເລັດ');
    } catch (err) {
      return error(res);
    }
  }
}
