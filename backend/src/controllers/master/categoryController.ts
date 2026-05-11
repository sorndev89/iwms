import { Request, Response } from 'express';
import { db } from '../../db';
import { categories, accounts, materials } from '../../db/schema';
import { eq, like, count, sql, asc, desc, and, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class CategoryController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;

      const conditions: any[] = [];
      conditions.push(isNull(categories.deletedAt));

      if (search) {
        conditions.push(like(categories.name, `%${search}%`));
      }

      const where = and(...conditions);

      // Mapping sort fields
      const sortMapping: any = {
        id: categories.id,
        name: categories.name,
        accountId: categories.accountId,
        account_id: categories.accountId,
        account_name: accounts.nameLa,
        createdAt: categories.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || categories.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      // Use Standard Join for MariaDB
      const data = await db.select({
        category: categories,
        account: accounts
      })
      .from(categories)
      .leftJoin(accounts, eq(categories.accountId, accounts.id))
      .where(where)
      .orderBy(order)
      .limit(perPage)
      .offset(offset);

      const [total] = await db.select({ count: count() }).from(categories).where(where);

      // Flatten response
      const flatData = data.map(row => ({
        ...row.category,
        account: row.account
      }));

      return paginated(res, flatData, Number(total?.count || 0), page, perPage);
    } catch (err) { 
      return error(res, 'Failed to fetch categories'); 
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const results = await db.select({
        category: categories,
        account: accounts
      })
      .from(categories)
      .leftJoin(accounts, eq(categories.accountId, accounts.id))
      .where(eq(categories.id, Number(req.params.id)))
      .limit(1);

      if (results.length === 0) return notFound(res, 'Category not found');
      
      const row = results[0];
      return success(res, { ...row.category, account: row.account });
    } catch (err) { 
      return error(res); 
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, accountId, account_id } = req.body;
      const [result] = await db.insert(categories).values({ 
        name, 
        accountId: (accountId || account_id) ? Number(accountId || account_id) : null 
      });

      const rows = await db.select({ category: categories, account: accounts })
        .from(categories)
        .leftJoin(accounts, eq(categories.accountId, accounts.id))
        .where(eq(categories.id, result.insertId))
        .limit(1);

      const newCategory = rows[0] ? { ...rows[0].category, account: rows[0].account } : null;

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'categories',
        recordId: result.insertId,
        newValues: newCategory,
        description: `ເພີ່ມໝວດໝູ່ໃໝ່: ${newCategory?.name}`
      });

      return created(res, newCategory);
    } catch (err) { 
      return error(res, 'Failed to create category'); 
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, accountId, account_id } = req.body;
      const [oldCategory] = await db.select().from(categories).where(eq(categories.id, Number(req.params.id))).limit(1);

      await db.update(categories).set({ 
        name, 
        accountId: (accountId || account_id) ? Number(accountId || account_id) : null 
      }).where(eq(categories.id, Number(req.params.id)));

      const rows = await db.select({ category: categories, account: accounts })
        .from(categories)
        .leftJoin(accounts, eq(categories.accountId, accounts.id))
        .where(eq(categories.id, Number(req.params.id)))
        .limit(1);

      const updated = rows[0] ? { ...rows[0].category, account: rows[0].account } : null;

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'categories',
        recordId: Number(req.params.id),
        oldValues: oldCategory,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນໝວດໝູ່: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err) { 
      return error(res, 'Failed to update category'); 
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references (Materials)
      const [materialCount] = await db.select({ count: sql<number>`count(*)` })
        .from(materials)
        .where(eq(materials.categoryId, id));
      
      const refs = {
        materials: Number(materialCount?.count || 0),
      };

      const hasRefs = refs.materials > 0;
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

      const [category] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(categories).set({ deletedAt: sql`NOW()` }).where(eq(categories.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'categories',
            recordId: id,
            oldValues: category,
            description: `ປິດການໃຊ້ງານໝວດໝູ່ (Soft Delete): ${category?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານໝວດໝູ່ສຳເລັດ (ເນື່ອງຈາກມີວັດສະດຸທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'categories',
            recordId: id,
            oldValues: category,
            description: `ລຶບໝວດໝູ່ (Hard Delete): ${category?.name}`
          });
          await db.delete(categories).where(eq(categories.id, id));
          return success(res, null, 'ລຶບໝວດໝູ່ສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'categories',
          recordId: id,
          oldValues: category,
          description: `ລຶບໝວດໝູ່ຖາວອນ (Force Delete): ${category?.name}`
        });
        await db.delete(categories).where(eq(categories.id, id));
        return success(res, null, 'ລຶບໝວດໝູ່ສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ໝວດໝູ່ນີ້ມີວັດສະດຸທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'categories',
        recordId: id,
        oldValues: category,
        description: `ລຶບໝວດໝູ່: ${category?.name}`
      });
      await db.delete(categories).where(eq(categories.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy category error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete category');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(categories).set({ deletedAt: sql`NOW()` }).where(eq(categories.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານໝວດໝູ່ສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete category');
    }
  }
}
