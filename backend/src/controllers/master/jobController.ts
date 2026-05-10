import { Request, Response } from 'express';
import { db } from '../../db';
import { projectJobs, accounts, materialRequisitions, jobAttachments } from '../../db/schema';
import { eq, and, sql, desc, or, like, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';

export class JobController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = (req.query.search as string) || '';

      const conditions: any[] = [];
      conditions.push(isNull(projectJobs.deletedAt));

      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(
          or(
            like(projectJobs.jobNumber, keyword),
            like(projectJobs.name, keyword),
            like(projectJobs.description, keyword)
          )
        );
      }

      const whereClause = and(...conditions);

      const data = await db.select({
        id: projectJobs.id,
        jobNumber: projectJobs.jobNumber,
        name: projectJobs.name,
        description: projectJobs.description,
        status: projectJobs.status,
        startDate: projectJobs.startDate,
        endDate: projectJobs.endDate,
        expenseAccountId: projectJobs.expenseAccountId,
        expenseAccount: {
          code: accounts.code,
          nameLa: accounts.nameLa
        },
        createdAt: projectJobs.createdAt
      })
      .from(projectJobs)
      .leftJoin(accounts, eq(projectJobs.expenseAccountId, accounts.id))
      .where(whereClause)
      .orderBy(desc(projectJobs.createdAt))
      .limit(perPage)
      .offset(offset);

      const totalCount = await db.select({ count: sql<number>`count(*)` })
        .from(projectJobs)
        .where(whereClause);

      return paginated(res, data, Number(totalCount[0]?.count || 0), page, perPage);
    } catch (err: any) {
      return error(res, 'Failed to fetch project jobs');
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { jobNumber, name, description, status, startDate, endDate, expenseAccountId } = req.body;
      
      const [result] = await db.insert(projectJobs).values({
        jobNumber,
        name,
        description,
        status: status || 'active',
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        expenseAccountId
      });

      return created(res, { id: result.insertId }, 'ສ້າງຂໍ້ມູນວຽກສຳເລັດ');
    } catch (err: any) {
      return error(res, 'Failed to create project job');
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const [data] = await db.select({
        id: projectJobs.id,
        jobNumber: projectJobs.jobNumber,
        name: projectJobs.name,
        description: projectJobs.description,
        status: projectJobs.status,
        startDate: projectJobs.startDate,
        endDate: projectJobs.endDate,
        expenseAccountId: projectJobs.expenseAccountId,
        createdAt: projectJobs.createdAt,
        updatedAt: projectJobs.updatedAt,
        expenseAccount: accounts
      })
      .from(projectJobs)
      .leftJoin(accounts, eq(projectJobs.expenseAccountId, accounts.id))
      .where(eq(projectJobs.id, id))
      .limit(1);

      if (!data) return notFound(res);
      return success(res, data);
    } catch (err: any) {
      console.error('Job Show Error:', err);
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { jobNumber, name, description, status, startDate, endDate, expenseAccountId } = req.body;
      
      await db.update(projectJobs)
        .set({
          jobNumber,
          name,
          description,
          status,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          expenseAccountId,
          updatedAt: sql`NOW()`
        })
        .where(eq(projectJobs.id, id));

      return success(res, null, 'ອັບເດດຂໍ້ມູນວຽກສຳເລັດ');
    } catch (err: any) {
      return error(res);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [mrCount, attachCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(materialRequisitions).where(eq(materialRequisitions.jobId, id)),
        db.select({ count: sql<number>`count(*)` }).from(jobAttachments).where(eq(jobAttachments.jobId, id)),
      ]);
      
      const refs = {
        requisitions: Number(mrCount[0]?.count || 0),
        attachments: Number(attachCount[0]?.count || 0),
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

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(projectJobs).set({ deletedAt: sql`NOW()` }).where(eq(projectJobs.id, id));
          return success(res, null, 'ປິດການໃຊ້ງານວຽກສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await db.delete(projectJobs).where(eq(projectJobs.id, id));
          return success(res, null, 'ລຶບວຽກສຳເລັດ');
        }
      }

      if (force) {
        await db.delete(projectJobs).where(eq(projectJobs.id, id));
        return success(res, null, 'ລຶບວຽກສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ວຽກນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await db.delete(projectJobs).where(eq(projectJobs.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy job error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete job');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(projectJobs).set({ deletedAt: sql`NOW()` }).where(eq(projectJobs.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານວຽກສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete job');
    }
  }
}
