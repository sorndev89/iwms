import { Request, Response } from 'express';
import { db } from '../../db';
import { companies, settings } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { success, error } from '../../utils/response';

export class SystemController {
  
  static async getCompany(req: Request, res: Response) {
    try {
      const data = await db.query.companies.findFirst();
      return success(res, data || {
        name: 'ລັດວິສາຫະກິດ ນ້ຳປະປາ',
        address: '',
        phone: '',
        logo: null
      });
    } catch (err) {
      console.error('Get company error:', err);
      return error(res);
    }
  }

  static async updateCompany(req: Request, res: Response) {
    try {
      const data = req.body;
      const current = await db.query.companies.findFirst();

      if (current) {
        await db.update(companies)
          .set({ 
            name: data.name,
            address: data.address,
            phone: data.phone,
            email: data.email,
            logo: data.logo,
            taxId: data.taxId,
            updatedAt: new Date() 
          })
          .where(eq(companies.id, current.id));
      } else {
        await db.insert(companies).values({
          name: data.name,
          address: data.address,
          phone: data.phone,
          email: data.email,
          logo: data.logo,
          taxId: data.taxId
        });
      }

      return success(res, null, 'ອັບເດດຂໍ້ມູນສຳນັກງານສຳເລັດ');
    } catch (err) {
      console.error('Update company error:', err);
      return error(res);
    }
  }

  // Generic Settings
  static async getSettings(req: Request, res: Response) {
    try {
      const all = await db.select().from(settings);
      const mapped = all.reduce((acc: any, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});
      return success(res, mapped);
    } catch (err) {
      return error(res);
    }
  }

  static async updateSettings(req: Request, res: Response) {
    try {
      const data = req.body;
      for (const [key, value] of Object.entries(data)) {
        const existing = await db.query.settings.findFirst({ where: eq(settings.key, key) });
        if (existing) {
          await db.update(settings).set({ value: String(value), updatedAt: new Date() }).where(eq(settings.key, key));
        } else {
          await db.insert(settings).values({ key, value: String(value) });
        }
      }
      return success(res, null, 'ບັນທຶກການຕັ້ງຄ່າສຳເລັດ');
    } catch (err) {
      return error(res);
    }
  }
}
