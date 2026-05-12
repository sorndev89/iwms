import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  cycleCounts, 
  cycleCountItems, 
  cycleCountAttachments,
  inventoryStock,
  materials,
  warehouses,
  users
} from '../../db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';
import fs from 'fs';
import path from 'path';
import { InventoryService } from '../../services/inventoryService';

export class CycleCountController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const { warehouseId, status, search } = req.query;

      const conditions: any[] = [];
      if (warehouseId) conditions.push(eq(cycleCounts.warehouseId, Number(warehouseId)));
      if (status) conditions.push(eq(cycleCounts.status, status as string));
      
      if (search) {
        conditions.push(sql`(
          ${cycleCounts.countCode} LIKE ${'%' + search + '%'} OR 
          ${cycleCounts.notes} LIKE ${'%' + search + '%'}
        )`);
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const data = await db.select({
        id: cycleCounts.id,
        countCode: cycleCounts.countCode,
        countDate: cycleCounts.countDate,
        scope: cycleCounts.scope,
        status: cycleCounts.status,
        notes: cycleCounts.notes,
        warehouse: { name: warehouses.name },
        user: { username: users.username }
      })
      .from(cycleCounts)
      .leftJoin(warehouses, eq(cycleCounts.warehouseId, warehouses.id))
      .leftJoin(users, eq(cycleCounts.userId, users.id))
      .where(whereClause)
      .orderBy(desc(cycleCounts.createdAt))
      .limit(perPage)
      .offset(offset);

      const totalCount = await db.select({ count: sql<number>`count(*)` })
        .from(cycleCounts)
        .where(whereClause);

      return paginated(res, data, Number(totalCount[0]?.count || 0), page, perPage);
    } catch (err) {
      return error(res, 'Failed to fetch cycle counts');
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const transaction = await db.transaction(async (tx) => {
        try {
          const { warehouseId, countDate, scope, scopeDetails, notes, userId, status } = req.body;

          // 1. Generate Count Code (CC-YYYYMM-XXXX)
          const date = new Date(countDate);
          const prefix = `CC-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-`;
          
          const [lastSeqResult] = await tx.select({ count: sql<number>`count(*)` }).from(cycleCounts);
          const countCode = `${prefix}${String(lastSeqResult.count + 1).padStart(4, '0')}`;

          // 2. Create Header
          const [ccResult] = await tx.insert(cycleCounts).values({
            countCode,
            warehouseId,
            countDate: new Date(countDate),
            scope,
            scopeDetails,
            status: status || 'pending',
            notes,
            userId
          });
          const ccId = ccResult.insertId;

          // Note: Items generation logic would go here based on scope
          // For now, assume it's manual or partially automated later

          return ccId;
        } catch (err) {
          tx.rollback();
          throw err;
        }
      });

      const [newCC] = await db.select().from(cycleCounts).where(eq(cycleCounts.id, transaction)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'cycle_counts',
        recordId: transaction,
        newValues: newCC,
        description: `ສ້າງລາຍການກວດນັບໃໝ່: ${newCC?.countCode}`
      });

      return created(res, { id: transaction }, 'ສ້າງລາຍການກວດນັບສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const [cc] = await db.select({
        id: cycleCounts.id,
        countCode: cycleCounts.countCode,
        countDate: cycleCounts.countDate,
        scope: cycleCounts.scope,
        scopeDetails: cycleCounts.scopeDetails,
        status: cycleCounts.status,
        notes: cycleCounts.notes,
        createdAt: cycleCounts.createdAt,
        updatedAt: cycleCounts.updatedAt,
        warehouse: warehouses,
        user: {
          username: users.username
        }
      })
      .from(cycleCounts)
      .leftJoin(warehouses, eq(cycleCounts.warehouseId, warehouses.id))
      .leftJoin(users, eq(cycleCounts.userId, users.id))
      .where(eq(cycleCounts.id, id))
      .limit(1);

      if (!cc) return notFound(res);

      const attachments = await db.select()
        .from(cycleCountAttachments)
        .where(eq(cycleCountAttachments.cycleCountId, id));

      return success(res, { ...cc, attachments });
    } catch (err: any) {
      console.error('CycleCount Show Error:', err);
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    const ccId = Number(req.params.id);
    try {
      const { status, notes } = req.body;
      const [oldCC] = await db.select().from(cycleCounts).where(eq(cycleCounts.id, ccId)).limit(1);

      await db.update(cycleCounts)
        .set({ status, notes, updatedAt: new Date() })
        .where(eq(cycleCounts.id, ccId));
      
      const [newCC] = await db.select().from(cycleCounts).where(eq(cycleCounts.id, ccId)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'cycle_counts',
        recordId: ccId,
        oldValues: oldCC,
        newValues: newCC,
        description: `ອັບເດດສະຖານະການກວດນັບ: ${newCC?.countCode} ເປັນ ${status}`
      });

      return success(res, null, 'ອັບເດດສະຖານະສຳເລັດ');
    } catch (err) {
      return error(res);
    }
  }

  static async addItems(req: Request, res: Response) {
    try {
      const ccId = Number(req.params.id);
      const { items } = req.body; // Array of { materialId, stockId, systemQuantity, countedQuantity }

      await db.transaction(async (tx) => {
        // Delete existing items for this CC if any (or update logic)
        await tx.delete(cycleCountItems).where(eq(cycleCountItems.cycleCountId, ccId));
        
        if (items && items.length > 0) {
          const itemValues = items.map((item: any) => ({
            cycleCountId: ccId,
            materialId: item.materialId,
            stockId: item.stockId,
            locationId: item.locationId,
            systemQty: Number(item.systemQuantity),
            countedQty: Number(item.countedQuantity),
            variance: Number(item.countedQuantity) - Number(item.systemQuantity)
          }));
          await tx.insert(cycleCountItems).values(itemValues);
        }
      });

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'cycle_counts',
        recordId: ccId,
        newValues: { itemsCount: items?.length || 0 },
        description: `ບັນທຶກລາຍການກວດນັບ (${items?.length || 0} ລາຍການ)`
      });

      return success(res, null, 'ບັນທຶກລາຍການກວດນັບສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async finalize(req: Request, res: Response) {
    try {
      const ccId = Number(req.params.id);
      const userId = (req as any).user?.id;

      const [cc] = await db.select().from(cycleCounts).where(eq(cycleCounts.id, ccId)).limit(1);
      if (!cc) return notFound(res);
      if (cc.status === 'completed') return error(res, 'ລາຍການນີ້ຖືກປິດການກວດນັບໄປແລ້ວ', 400);

      await db.transaction(async (tx) => {
        const items = await tx.select().from(cycleCountItems).where(eq(cycleCountItems.cycleCountId, ccId));

        for (const item of items) {
          const variance = Number(item.variance);
          // Skip items with no stock reference or zero variance
          if (variance === 0 || !item.stockId) continue;

          // item.stockId is now narrowed to number (not null)
          const [stock] = await tx.select().from(inventoryStock)
            .where(eq(inventoryStock.id, item.stockId))
            .limit(1);

          if (stock) {
            await InventoryService.recordMovement(tx, {
              materialId: item.materialId,
              warehouseId: cc.warehouseId,
              locationId: stock.locationId,
              quantity: variance,
              transactionType: 'ADJ',
              referenceId: cc.id,
              referenceNumber: cc.countCode,
              userId
            });
          }
        }

        // Update status
        await tx.update(cycleCounts)
          .set({ status: 'completed', updatedAt: new Date() })
          .where(eq(cycleCounts.id, ccId));
      });

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'cycle_counts',
        recordId: ccId,
        newValues: { status: 'completed' },
        description: `ຢືນຢັນ ແລະ ປິດການກວດນັບສາງ: ${cc?.countCode}`
      });

      return success(res, null, 'ປິດການກວດນັບ ແລະ ປັບປຸງສາງສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  // Attachment upload would be handled by a separate middleware/route
  static async uploadAttachment(req: Request, res: Response) {
    // Placeholder logic for when multer is available
    return success(res, null, 'Upload logic pending multer installation');
  }
}
