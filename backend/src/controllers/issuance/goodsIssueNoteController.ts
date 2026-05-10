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
import { eq, desc, like, and, sql, asc, aliasedTable } from 'drizzle-orm';
import { success, error, created, notFound } from '../../utils/response';
import { InventoryService } from '../../services/inventoryService';

const users_requester = aliasedTable(users, 'users_requester');

export class GoodsIssueNoteController {
  
  static async index(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const data = await db.select({
        id: goodsIssueNotes.id,
        ginNumber: goodsIssueNotes.ginNumber,
        mrId: goodsIssueNotes.mrId,
        warehouseId: goodsIssueNotes.warehouseId,
        issuedById: goodsIssueNotes.issuedById,
        issueDate: goodsIssueNotes.issueDate,
        status: goodsIssueNotes.status,
        createdAt: goodsIssueNotes.createdAt,
        materialRequisition: materialRequisitions,
        issuedBy: users,
        warehouse: warehouses,
      })
      .from(goodsIssueNotes)
      .leftJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
      .leftJoin(users, eq(goodsIssueNotes.issuedById, users.id))
      .leftJoin(warehouses, eq(goodsIssueNotes.warehouseId, warehouses.id))
      .orderBy(desc(goodsIssueNotes.createdAt))
      .limit(limit)
      .offset(offset);

      const totalResult = await db.select({ count: sql<number>`count(*)` }).from(goodsIssueNotes);
      const total = totalResult[0]?.count || 0;

      return success(res, {
        data,
        meta: { total, page, limit }
      });
    } catch (err: any) {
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
              userId: userId as number,
              lotNumber: stock.lotNumber ?? undefined // Ensure null becomes undefined
            });

            remainingQty -= takeQty;
          }
        }

        // Update MR status
        await tx.update(materialRequisitions)
          .set({ status: 'issued' })
          .where(eq(materialRequisitions.id, mrId));

        return ginId;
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
              userId: userId as number,
              lotNumber: stock.lotNumber ?? undefined
            });
            remainingQty -= takeQty;
          }
        }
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
            userId: userId as number
          });
        }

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
