import { Request, Response } from 'express';
import { db } from '../../db';
import { units, materials, goodsReceiptNoteItems } from '../../db/schema';
import { eq, like, count, sql, asc, desc, and, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class UnitController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;

      const conditions: any[] = [];
      conditions.push(isNull(units.deletedAt));

      if (search) {
        conditions.push(like(units.name, `%${search}%`));
      }

      const where = and(...conditions);

      const sortMapping: any = {
        id: units.id,
        name: units.name,
        abbreviation: units.abbreviation,
        createdAt: units.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || units.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, totalResult] = await Promise.all([
        db.select().from(units).where(where).limit(perPage).offset(offset).orderBy(order),
        db.select({ count: sql<number>`count(*)` }).from(units).where(where),
      ]);
      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err) { return error(res, 'Failed to fetch units'); }
  }

  static async show(req: Request, res: Response) {
    try {
      const [result] = await db.select().from(units).where(eq(units.id, Number(req.params.id)));
      if (!result) return notFound(res);
      return success(res, result);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, abbreviation } = req.body;
      const [result] = await db.insert(units).values({ name, abbreviation });
      const [newUnit] = await db.select().from(units).where(eq(units.id, result.insertId));
      
      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'units',
        recordId: result.insertId,
        newValues: newUnit,
        description: `ເພີ່ມຫົວໜ່ວຍໃໝ່: ${newUnit?.name} (${newUnit?.abbreviation})`
      });

      return created(res, newUnit);
    } catch (err) { return error(res, 'Failed to create unit'); }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, abbreviation } = req.body;
      const [oldUnit] = await db.select().from(units).where(eq(units.id, Number(req.params.id))).limit(1);

      await db.update(units).set({ name, abbreviation }).where(eq(units.id, Number(req.params.id)));
      const [updated] = await db.select().from(units).where(eq(units.id, Number(req.params.id)));

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'units',
        recordId: Number(req.params.id),
        oldValues: oldUnit,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນຫົວໜ່ວຍ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err) { return error(res, 'Failed to update unit'); }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [materialCount, grnItemCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(materials).where(eq(materials.unitId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.unitId, id)),
      ]);
      
      const refs = {
        materials: Number(materialCount[0]?.count || 0),
        grnItems: Number(grnItemCount[0]?.count || 0),
      };

      const hasRefs = refs.materials > 0 || refs.grnItems > 0;
      const checkOnly = req.query.checkOnly === 'true';

      // 1. Check Only Mode (New Prototype Requirement)
      if (checkOnly) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: hasRefs ? 'ພົບຂໍ້ມູນທີ່ຕິດພັນ' : 'ບໍ່ມີຂໍ້ມູນຕິດພັນ'
        }, 'FOUND_REFERENCES');
      }

      const [unit] = await db.select().from(units).where(eq(units.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(units).set({ deletedAt: sql`NOW()` }).where(eq(units.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'units',
            recordId: id,
            oldValues: unit,
            description: `ປິດການໃຊ້ງານຫົວໜ່ວຍ (Soft Delete): ${unit?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານຫົວໜ່ວຍສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'units',
            recordId: id,
            oldValues: unit,
            description: `ລຶບຫົວໜ່ວຍ (Hard Delete): ${unit?.name}`
          });
          await db.delete(units).where(eq(units.id, id));
          return success(res, null, 'ລຶບຫົວໜ່ວຍສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'units',
          recordId: id,
          oldValues: unit,
          description: `ລຶບຫົວໜ່ວຍຖາວອນ (Force Delete): ${unit?.name}`
        });
        await db.delete(units).where(eq(units.id, id));
        return success(res, null, 'ລຶບຫົວໜ່ວຍສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ຫົວໜ່ວຍນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'units',
        recordId: id,
        oldValues: unit,
        description: `ລຶບຫົວໜ່ວຍ: ${unit?.name}`
      });
      await db.delete(units).where(eq(units.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy unit error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete unit');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(units).set({ deletedAt: sql`NOW()` }).where(eq(units.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານຫົວໜ່ວຍສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete unit');
    }
  }
}
