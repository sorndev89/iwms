import { Request, Response } from 'express';
import { db } from '../../db';
import { accounts, categories, purchaseOrders, projectJobs, journalEntryLines } from '../../db/schema';
import { eq, like, and, or, sql, asc, desc, isNull } from 'drizzle-orm';
import { success, error, paginated, notFound, created } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';
import { AccountingService } from '../../services/accountingService';

export class AccountController {
  static async summary(req: Request, res: Response) {
    try {
      const summary = await AccountingService.getFinancialSummary();
      return success(res, summary);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = req.query.search as string;
      const type = req.query.type as string;

      const conditions: any[] = [];
      conditions.push(isNull(accounts.deletedAt));

      if (search) {
        conditions.push(or(
          like(accounts.nameLa, `%${search}%`),
          like(accounts.nameEn, `%${search}%`),
          like(accounts.code, `%${search}%`)
        ));
      }
      if (type) conditions.push(eq(accounts.type, type));

      const where = and(...conditions);
      
      const data = await db.select({
        id: accounts.id,
        code: accounts.code,
        nameLa: accounts.nameLa,
        nameEn: accounts.nameEn,
        type: accounts.type,
        parentId: accounts.parentId,
        isActive: accounts.isActive,
        notes: accounts.notes,
        createdAt: accounts.createdAt,
        balance: sql<number>`
          COALESCE(SUM(
            CASE 
              WHEN ${accounts.type} IN ('asset', 'expense') THEN 
                CAST(${journalEntryLines.debit} AS DECIMAL(15,2)) - CAST(${journalEntryLines.credit} AS DECIMAL(15,2))
              ELSE 
                CAST(${journalEntryLines.credit} AS DECIMAL(15,2)) - CAST(${journalEntryLines.debit} AS DECIMAL(15,2))
            END
          ), 0)
        `.mapWith(Number)
      })
      .from(accounts)
      .leftJoin(journalEntryLines, eq(accounts.id, journalEntryLines.accountId))
      .where(where)
      .groupBy(accounts.id)
      .limit(perPage === -1 ? 99999 : perPage)
      .offset(offset)
      .orderBy(asc(accounts.code));

      const totalResult = await db.select({ count: sql<number>`count(*)` }).from(accounts).where(where);

      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async tree(req: Request, res: Response) {
    try {
      const allAccounts = await db.select().from(accounts).where(isNull(accounts.deletedAt)).orderBy(asc(accounts.code));
      
      const buildTree = (items: any[], parentId: number | null = null): any[] => {
        return items
          .filter(item => item.parentId === parentId)
          .map(item => ({
            ...item,
            children: buildTree(items, item.id)
          }));
      };

      const treeData = buildTree(allAccounts);
      return success(res, treeData);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { code, nameLa, name_la, nameEn, name_en, type, parentId, parent_id } = req.body;
      const [result] = await db.insert(accounts).values({
        code,
        nameLa: nameLa || name_la,
        nameEn: nameEn || name_en,
        type,
        parentId: parentId || parent_id,
        createdAt: sql`NOW()`,
        updatedAt: sql`NOW()`
      });
      const [newAccount] = await db.select().from(accounts).where(eq(accounts.id, result.insertId)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'accounts',
        recordId: result.insertId,
        newValues: newAccount,
        description: `ເພີ່ມບັນຊີໃໝ່: ${newAccount?.nameLa} (${newAccount?.code})`
      });

      return created(res, { id: result.insertId }, 'ສ້າງບັນຊີສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const rows = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
      if (rows.length === 0) return notFound(res);
      
      const account: any = rows[0];
      if (account.parentId) {
        const parentRows = await db.select().from(accounts).where(eq(accounts.id, account.parentId)).limit(1);
        account.parent = parentRows[0] || null;
      } else {
        account.parent = null;
      }
      
      return success(res, account);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { code, nameLa, name_la, nameEn, name_en, type, parentId, parent_id } = req.body;
      const [oldAccount] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);

      await db.update(accounts)
        .set({ 
          code,
          nameLa: nameLa || name_la,
          nameEn: nameEn || name_en,
          type,
          parentId: parentId || parent_id,
          updatedAt: sql`NOW()`
        })
        .where(eq(accounts.id, id));

      const [updated] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'accounts',
        recordId: id,
        oldValues: oldAccount,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນບັນຊີ: ${updated?.nameLa}`
      });

      return success(res, null, 'ອັບເດດບັນຊີສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [childCount, catCount, poCount, jobCount, journalCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(accounts).where(and(eq(accounts.parentId, id), isNull(accounts.deletedAt))),
        db.select({ count: sql<number>`count(*)` }).from(categories).where(eq(categories.accountId, id)),
        db.select({ count: sql<number>`count(*)` }).from(purchaseOrders).where(or(eq(purchaseOrders.debitAccountId, id), eq(purchaseOrders.creditAccountId, id))),
        db.select({ count: sql<number>`count(*)` }).from(projectJobs).where(eq(projectJobs.expenseAccountId, id)),
        db.select({ count: sql<number>`count(*)` }).from(journalEntryLines).where(eq(journalEntryLines.accountId, id)),
      ]);
      
      const refs = {
        subAccounts: Number(childCount[0]?.count || 0),
        categories: Number(catCount[0]?.count || 0),
        purchaseOrders: Number(poCount[0]?.count || 0),
        jobs: Number(jobCount[0]?.count || 0),
        journals: Number(journalCount[0]?.count || 0),
      };

      const hasRefs = Object.values(refs).some(v => v > 0);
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

      const [account] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(accounts).set({ deletedAt: sql`NOW()` }).where(eq(accounts.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'accounts',
            recordId: id,
            oldValues: account,
            description: `ປິດການໃຊ້ງານບັນຊີ (Soft Delete): ${account?.nameLa}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານບັນຊີສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'accounts',
            recordId: id,
            oldValues: account,
            description: `ລຶບບັນຊີ (Hard Delete): ${account?.nameLa}`
          });
          await db.delete(accounts).where(eq(accounts.id, id));
          return success(res, null, 'ລຶບບັນຊີສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'accounts',
          recordId: id,
          oldValues: account,
          description: `ລຶບບັນຊີຖາວອນ (Force Delete): ${account?.nameLa}`
        });
        await db.delete(accounts).where(eq(accounts.id, id));
        return success(res, null, 'ລຶບບັນຊີສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ບັນຊີນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'accounts',
        recordId: id,
        oldValues: account,
        description: `ລຶບບັນຊີ: ${account?.nameLa}`
      });
      await db.delete(accounts).where(eq(accounts.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy account error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, err.message);
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(accounts).set({ deletedAt: sql`NOW()` }).where(eq(accounts.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານບັນຊີສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
