import { Request, Response } from 'express';
import { db } from '../../db';
import { branches, materialRequisitions } from '../../db/schema';
import { eq, like, count, sql, asc, desc, and, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class BranchController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;
      
      const conditions: any[] = [];
      conditions.push(isNull(branches.deletedAt));

      if (search) {
        conditions.push(like(branches.name, `%${search}%`));
      }

      const where = and(...conditions);

      const sortMapping: any = {
        id: branches.id,
        name: branches.name,
        code: branches.code,
        isActive: branches.isActive,
        createdAt: branches.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || branches.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, totalResult] = await Promise.all([
        db.select().from(branches).where(where).limit(perPage).offset(offset).orderBy(order),
        db.select({ count: sql<number>`count(*)` }).from(branches).where(where),
      ]);
      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err: any) { 
      return error(res, `Failed to fetch branches: ${err.message}`); 
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const [branch] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);
      if (!branch) return notFound(res);
      
      return success(res, branch);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, code, address, phone, isActive } = req.body;
      
      const [result] = await db.insert(branches).values({ 
        name, 
        code: code || null, 
        address, 
        phone, 
        isActive: isActive !== undefined ? isActive : true
      });

      const newId = (result as any).insertId;
      const [newBranch] = await db.select().from(branches).where(eq(branches.id, newId)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'branches',
        recordId: newId,
        newValues: newBranch,
        description: `ເພີ່ມສາຂາໃໝ່: ${newBranch?.name} (${newBranch?.code})`
      });

      return created(res, newBranch);
    } catch (err: any) { 
      return error(res, `Failed to create branch: ${err.message}`); 
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, code, address, phone, isActive } = req.body;
      const id = Number(req.params.id);

      const [oldBranch] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);

      await db.update(branches)
        .set({ 
          name, 
          code: code || null, 
          address, 
          phone, 
          isActive: isActive !== undefined ? isActive : true 
        })
        .where(eq(branches.id, id));

      const [updated] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'branches',
        recordId: id,
        oldValues: oldBranch,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນສາຂາ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err: any) { 
      return error(res, `Failed to update branch: ${err.message}`); 
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [mrCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(materialRequisitions).where(eq(materialRequisitions.branchId, id)),
      ]);
      
      const refs = {
        requisitions: Number(mrCount[0]?.count || 0),
      };

      const hasRefs = refs.requisitions > 0;
      const checkOnly = req.query.checkOnly === 'true';

      if (checkOnly) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: hasRefs ? 'ພົບຂໍ້ມູນທີ່ຕິດພັນ' : 'ບໍ່ມີຂໍ້ມູນຕິດພັນ'
        }, 'FOUND_REFERENCES');
      }

      const [branch] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);

      if (auto) {
        if (hasRefs) {
          await db.update(branches).set({ deletedAt: sql`NOW()` }).where(eq(branches.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'branches',
            recordId: id,
            oldValues: branch,
            description: `ປິດການໃຊ້ງານສາຂາ (Soft Delete): ${branch?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານສາຂາສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'branches',
            recordId: id,
            oldValues: branch,
            description: `ລຶບສາຂາ (Hard Delete): ${branch?.name}`
          });
          await db.delete(branches).where(eq(branches.id, id));
          return success(res, null, 'ລຶບສາຂາສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'branches',
          recordId: id,
          oldValues: branch,
          description: `ລຶບສາຂາຖາວອນ (Force Delete): ${branch?.name}`
        });
        await db.delete(branches).where(eq(branches.id, id));
        return success(res, null, 'ລຶບສາຂາສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ສາຂານີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່ (ໃບສະເໜີເບີກ), ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'branches',
        recordId: id,
        oldValues: branch,
        description: `ລຶບສາຂາ: ${branch?.name}`
      });
      await db.delete(branches).where(eq(branches.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Branch Destroy Error:', err);
      return error(res, `Failed to delete branch: ${err.message}`);
    }
  }
}
