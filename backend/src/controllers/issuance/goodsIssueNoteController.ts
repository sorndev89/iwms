import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  goodsIssueNotes, 
  goodsIssueNoteItems as ginItems, 
  materialRequisitions, 
  mrItems,
  inventoryStock,
  users,
  warehouses,
  materials,
  units,
  locations,
  projectJobs
} from '../../db/schema';
import { eq, desc, like, and, sql, asc, aliasedTable, or, gte, lte } from 'drizzle-orm';
import { success, error, created, notFound } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { InventoryService } from '../../services/inventoryService';
import { AccountingService } from '../../services/accountingService';

const users_requester = aliasedTable(users, 'users_requester');

export class GoodsIssueNoteController {
  
  static async index(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || parseInt(req.query.perPage as string) || 10;
      const offset = (page - 1) * limit;
      
      const search = (req.query.search as string) || '';
      const warehouseId = req.query.warehouseId ? Number(req.query.warehouseId) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const conditions: any[] = [];

      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(
          or(
            like(goodsIssueNotes.ginNumber, keyword),
            like(materialRequisitions.mrfNumber, keyword)
          )
        );
      }

      if (warehouseId) conditions.push(eq(goodsIssueNotes.warehouseId, warehouseId));
      if (startDate) conditions.push(gte(goodsIssueNotes.issueDate, new Date(startDate)));
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        conditions.push(lte(goodsIssueNotes.issueDate, end));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const results = await db.select({
        id: goodsIssueNotes.id,
        ginNumber: goodsIssueNotes.ginNumber,
        mrId: goodsIssueNotes.mrId,
        warehouseId: goodsIssueNotes.warehouseId,
        issuedById: goodsIssueNotes.issuedById,
        issueDate: goodsIssueNotes.issueDate,
        status: goodsIssueNotes.status,
        createdAt: goodsIssueNotes.createdAt,
        mrNumber: materialRequisitions.mrfNumber,
        projectName: projectJobs.name,
        warehouseName: warehouses.name,
        issuerName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        totalValue: sql<number>`COALESCE(
          (select abs(sum(quantity * cost_at_time)) from inventory_transactions where reference_id = ${goodsIssueNotes.id} and reference_type = 'GIN'),
          (select sum(gi.issued_quantity * m.avg_cost) 
           from goods_issue_note_items gi
           join materials m on gi.material_id = m.id
           where gi.gin_id = ${goodsIssueNotes.id})
        )`
      })
      .from(goodsIssueNotes)
      .leftJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
      .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .leftJoin(users, eq(goodsIssueNotes.issuedById, users.id))
      .leftJoin(warehouses, eq(goodsIssueNotes.warehouseId, warehouses.id))
      .where(whereClause)
      .orderBy(desc(goodsIssueNotes.createdAt))
      .limit(limit)
      .offset(offset);

      const data = results.map(row => ({
        ...row,
        totalValue: Number(row.totalValue || 0),
        materialRequisition: {
          mrNumber: row.mrNumber,
          projectJob: { name: row.projectName }
        },
        warehouse: { name: row.warehouseName },
        issuedBy: { name: row.issuerName }
      }));

      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(goodsIssueNotes)
        .leftJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
        .where(whereClause);
      
      const total = Number(totalResult[0]?.count || 0);

      return success(res, {
        data,
        meta: { total, page, limit }
      });
    } catch (err: any) {
      console.error('GIN Index Error:', err);
      return error(res, err.message);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { mrId, warehouseId, issueDate, status, items } = req.body;
      const userId = (req as any).user?.id;

      if (!userId) return error(res, 'User not authenticated');
      if (warehouseId == null) return error(res, 'Warehouse is required');

      const ginNumber = await GoodsIssueNoteController.generateGinNumber();

      const result = await db.transaction(async (tx) => {
        // Create Header
        const [insertedGin] = await tx.insert(goodsIssueNotes).values({
          ginNumber,
          mrId,
          warehouseId,
          issuedById: userId,
          issueDate: new Date(issueDate),
          status: status || 'issued'
        });

        const ginId = insertedGin.insertId;

        // Process Items with Auto-Deduction Logic
        for (const item of items) {
          let remainingQty = Number(item.issuedQuantity);

          // Find all available stocks for this material in this warehouse
          const availableStocks = await tx.select()
            .from(inventoryStock)
            .where(and(
              eq(inventoryStock.materialId, item.materialId),
              eq(inventoryStock.warehouseId, warehouseId),
              sql`${inventoryStock.currentQuantity} > 0`
            ))
            .orderBy(asc(inventoryStock.createdAt)); // FIFO

          // Check total availability
          const totalAvailable = availableStocks.reduce((sum: number, s: any) => sum + Number(s.currentQuantity), 0);
          if (totalAvailable < remainingQty) {
            throw new Error(`ວັດສະດຸ ID: ${item.materialId} ມີສະຕ໋ອກບໍ່ພຽງພໍໃນສາງນີ້ (ມີພຽງ: ${totalAvailable})`);
          }

          // Deduct from locations one by one
          for (const stock of availableStocks) {
            if (remainingQty <= 0) break;

            const currentStockQty = Number(stock.currentQuantity);
            const takeQty = Math.min(remainingQty, currentStockQty);

            // a. Create GIN Item for this specific location
            await tx.insert(ginItems).values({
              ginId,
              materialId: item.materialId,
              issuedQuantity: takeQty,
              locationId: stock.locationId
            });

            // b. Record Movement
            await InventoryService.recordMovement(tx, {
              materialId: item.materialId,
              warehouseId: warehouseId as number,
              locationId: stock.locationId as number,
              quantity: -takeQty,
              transactionType: 'OUT',
              referenceId: ginId,
              referenceNumber: ginNumber,
              referenceType: 'GIN',
              unitCost: Number(stock.unitCost || 0),
              userId: userId as number,
              lotNumber: stock.lotNumber ?? undefined
            });

            remainingQty -= takeQty;
          }
        }

        // Update MR status
        await tx.update(materialRequisitions)
          .set({ status: 'issued' })
          .where(eq(materialRequisitions.id, mrId));

        // 4. Post Accounting Entry
        await AccountingService.postGinEntry(tx, ginId);

        return ginId;
      });

      // Get full data for logging
      const ginHeader = await db.select().from(goodsIssueNotes).where(eq(goodsIssueNotes.id, result)).limit(1);
      const itemsData = await db.select().from(ginItems).where(eq(ginItems.ginId, result));
      const logData = { ...ginHeader[0], items: itemsData };

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'goods_issue_notes',
        recordId: result,
        newValues: logData,
        description: `ເບີກຈ່າຍສິນຄ້າ (GIN): ${ginHeader[0]?.ginNumber}`
      });

      return success(res, { id: result }, 'ເບີກຈ່າຍສິນຄ້າສຳເລັດ');
    } catch (err: any) {
      console.error('GIN Store Error:', err);
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { mrId, warehouseId, issueDate, status, items } = req.body;
      const userId = (req as any).user?.id;

      const [oldGin] = await db.select().from(goodsIssueNotes).where(eq(goodsIssueNotes.id, id)).limit(1);
      if (!oldGin) return notFound(res);

      const oldItems = await db.select().from(ginItems).where(eq(ginItems.ginId, id));
      const oldFullData = { ...oldGin, items: oldItems };

      await db.transaction(async (tx) => {
        const oldItems = await tx.select().from(ginItems).where(eq(ginItems.ginId, id));

        // 1. Revert Old Stock Movements
        if (oldGin.warehouseId == null) throw new Error('Original GIN missing warehouse info');
        for (const item of oldItems) {
          await InventoryService.recordMovement(tx, {
            materialId: item.materialId,
            warehouseId: oldGin.warehouseId,
            locationId: item.locationId as number,
            quantity: item.issuedQuantity, // Add back
            transactionType: 'REVERSAL_OUT',
            referenceId: id,
            referenceNumber: oldGin.ginNumber ?? '',
            referenceType: 'GIN',
            unitCost: 0,
            userId: userId as number
          });
        }

        // 2. Update Header
        await tx.update(goodsIssueNotes).set({
          mrId,
          warehouseId,
          issueDate: new Date(issueDate),
          status: status || 'issued',
          updatedAt: new Date()
        }).where(eq(goodsIssueNotes.id, id));

        // 3. Process New Items with Auto-Deduction
        await tx.delete(ginItems).where(eq(ginItems.ginId, id));
        
        for (const item of items) {
          let remainingQty = Number(item.issuedQuantity);
          const availableStocks = await tx.select()
            .from(inventoryStock)
            .where(and(
              eq(inventoryStock.materialId, item.materialId),
              eq(inventoryStock.warehouseId, warehouseId),
              sql`${inventoryStock.currentQuantity} > 0`
            ))
            .orderBy(asc(inventoryStock.createdAt));

          const totalAvailable = availableStocks.reduce((sum: number, s: any) => sum + Number(s.currentQuantity), 0);
          if (totalAvailable < remainingQty) {
            throw new Error(`ວັດສະດຸ ID: ${item.materialId} ສາງບໍ່ພຽງພໍ (ມີພຽງ: ${totalAvailable})`);
          }

          for (const stock of availableStocks) {
            if (remainingQty <= 0) break;
            const takeQty = Math.min(remainingQty, Number(stock.currentQuantity));
            
            await tx.insert(ginItems).values({
              ginId: id,
              materialId: item.materialId,
              issuedQuantity: takeQty,
              locationId: stock.locationId
            });

            await InventoryService.recordMovement(tx, {
              materialId: item.materialId,
              warehouseId: warehouseId as number,
              locationId: stock.locationId as number,
              quantity: -takeQty,
              transactionType: 'OUT',
              referenceId: id,
              referenceNumber: oldGin.ginNumber ?? '',
              referenceType: 'GIN',
              unitCost: Number(stock.unitCost || 0),
              userId: userId as number,
              lotNumber: stock.lotNumber ?? undefined
            });
            remainingQty -= takeQty;
          }
        }

        // 4. Post Accounting Entry
        await AccountingService.postGinEntry(tx, id);
      });

      // Get new values
      const [newGin] = await db.select().from(goodsIssueNotes).where(eq(goodsIssueNotes.id, id)).limit(1);
      const newItems = await db.select().from(ginItems).where(eq(ginItems.ginId, id));
      const newFullData = { ...newGin, items: newItems };

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'goods_issue_notes',
        recordId: id,
        oldValues: oldFullData,
        newValues: newFullData,
        description: `ອັບເດດໃບເບີກຈ່າຍ: ${newGin?.ginNumber}`
      });

      return success(res, null, 'ແກ້ໄຂໃບເບີກຈ່າຍສຳເລັດ');
    } catch (err: any) {
      console.error('GIN Update Error:', err);
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      const [gin] = await db.select({
        id: goodsIssueNotes.id,
        ginNumber: goodsIssueNotes.ginNumber,
        issueDate: goodsIssueNotes.issueDate,
        status: goodsIssueNotes.status,
        mrId: goodsIssueNotes.mrId,
        warehouseId: goodsIssueNotes.warehouseId,
        issuedById: goodsIssueNotes.issuedById,
        warehouse: warehouses,
        issuedBy: users,
        materialRequisition: materialRequisitions,
        requester: {
          id: users_requester.id,
          username: users_requester.username,
          firstName: users_requester.firstName,
          lastName: users_requester.lastName
        },
        job: projectJobs
      })
      .from(goodsIssueNotes)
      .leftJoin(warehouses, eq(goodsIssueNotes.warehouseId, warehouses.id))
      .leftJoin(users, eq(goodsIssueNotes.issuedById, users.id))
      .leftJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
      .leftJoin(users_requester, eq(materialRequisitions.requesterId, users_requester.id))
      .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .where(eq(goodsIssueNotes.id, id))
      .limit(1);

      if (!gin) return notFound(res, 'ບໍ່ພົບຂໍ້ມູນ');

      // Fetch GIN items with materials, units, and locations
      const ginItemsData = await db.select({
        id: ginItems.id,
        materialId: ginItems.materialId,
        issuedQuantity: ginItems.issuedQuantity,
        locationId: ginItems.locationId,
        material: materials,
        unit: units,
        location: locations
      })
      .from(ginItems)
      .leftJoin(materials, eq(ginItems.materialId, materials.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .leftJoin(locations, eq(ginItems.locationId, locations.id))
      .where(eq(ginItems.ginId, id));

      // Fetch MR items separately to get requested quantities
      const mrItemsData = await db.select()
        .from(mrItems)
        .where(eq(mrItems.mrId, gin.mrId as number));

      const itemsWithExtra = ginItemsData.map(item => {
        const mrItem = mrItemsData.find(m => m.materialId === item.materialId);
        return {
          ...item,
          material: {
            ...item.material,
            unit: item.unit
          },
          requestedQty: mrItem ? Number(mrItem.requestedQty) : 0
        };
      });

      const formattedGin = {
        ...gin,
        materialRequisition: {
          ...(gin.materialRequisition as any),
          job: gin.job,
          requester: gin.requester
        },
        items: itemsWithExtra
      };

      return success(res, formattedGin);
    } catch (err: any) {
      console.error('GIN Show Error:', err);
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const userId = (req as any).user?.id;

      const [gin] = await db.select().from(goodsIssueNotes).where(eq(goodsIssueNotes.id, id)).limit(1);
      if (!gin) return notFound(res);

      await db.transaction(async (tx) => {
        const items = await tx.select().from(ginItems).where(eq(ginItems.ginId, id));

        if (gin.warehouseId == null) throw new Error('GIN missing warehouse info');
        for (const item of items) {
          await InventoryService.recordMovement(tx, {
            materialId: item.materialId,
            warehouseId: gin.warehouseId as number,
            locationId: item.locationId as number,
            quantity: item.issuedQuantity,
            transactionType: 'REVERSAL_OUT',
            referenceId: gin.id,
            referenceNumber: gin.ginNumber ?? '',
            referenceType: 'GIN',
            userId: userId as number
          });
        }

        // Log the action (Before deleting)
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'goods_issue_notes',
          recordId: id,
          oldValues: { ...gin, items },
          description: `ລຶບລາຍການເບີກຈ່າຍ: ${gin.ginNumber}`
        });

        await tx.delete(ginItems).where(eq(ginItems.ginId, id));
        await tx.delete(goodsIssueNotes).where(eq(goodsIssueNotes.id, id));

        if (gin.mrId) {
          await tx.update(materialRequisitions).set({ status: 'approved' }).where(eq(materialRequisitions.id, gin.mrId));
        }
      });

      return success(res, null, 'ລຶບໃບເບີກຈ່າຍ ແລະ ຄືນສາງສຳເລັດ');
    } catch (err: any) {
      console.error('GIN Delete Error:', err);
      return error(res, err.message);
    }
  }

  private static async generateGinNumber(): Promise<string> {
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const prefix = `GIN-${yearMonth}-`;
    const [lastDoc] = await db.select({ ginNumber: goodsIssueNotes.ginNumber })
      .from(goodsIssueNotes)
      .where(like(goodsIssueNotes.ginNumber, `${prefix}%`))
      .orderBy(desc(goodsIssueNotes.ginNumber))
      .limit(1);
    let nextNum = 1;
    if (lastDoc && lastDoc.ginNumber) {
      nextNum = parseInt(lastDoc.ginNumber.split('-').pop() || '0') + 1;
    }
    return `${prefix}${String(nextNum).padStart(4, '0')}`;
  }
}
