import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  inventoryAdjustments, 
  adjustmentItems, 
  inventoryStock, 
  inventoryTransactions,
  materials,
  warehouses,
  users,
  units
} from '../../db/schema';
import { eq, and, sql, desc, aliasedTable } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { InventoryService } from '../../services/inventoryService';
import { AuditService } from '../../utils/audit';
import { AccountingService } from '../../services/accountingService';

export class AdjustmentController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const { warehouseId, search, dateFrom, dateTo } = req.query;

      const conditions: any[] = [];
      if (warehouseId) {
        conditions.push(eq(inventoryAdjustments.warehouseId, Number(warehouseId)));
      }
      
      if (search) {
        conditions.push(sql`(
          ${inventoryAdjustments.adjustmentNumber} LIKE ${'%' + search + '%'} OR 
          ${inventoryAdjustments.notes} LIKE ${'%' + search + '%'}
        )`);
      }

      if (dateFrom) {
        conditions.push(sql`DATE(${inventoryAdjustments.adjustDate}) >= ${dateFrom}`);
      }
      if (dateTo) {
        conditions.push(sql`DATE(${inventoryAdjustments.adjustDate}) <= ${dateTo}`);
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const data = await db.select({
        id: inventoryAdjustments.id,
        adjustmentNumber: inventoryAdjustments.adjustmentNumber,
        adjustDate: inventoryAdjustments.adjustDate,
        status: inventoryAdjustments.status,
        notes: inventoryAdjustments.notes,
        warehouse: { name: warehouses.name },
        user: { username: users.username }
      })
      .from(inventoryAdjustments)
      .leftJoin(warehouses, eq(inventoryAdjustments.warehouseId, warehouses.id))
      .leftJoin(users, eq(inventoryAdjustments.userId, users.id))
      .where(whereClause)
      .orderBy(desc(inventoryAdjustments.createdAt))
      .limit(perPage)
      .offset(offset);

      const totalCount = await db.select({ count: sql<number>`count(*)` })
        .from(inventoryAdjustments)
        .where(whereClause);

      return paginated(res, data, Number(totalCount[0]?.count || 0), page, perPage);
    } catch (err) {
      return error(res, 'Failed to fetch adjustments');
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { warehouseId, adjustDate, notes, items } = req.body;
      const userId = (req as any).user?.id;

      if (!warehouseId || !items || items.length === 0) {
        return error(res, 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ');
      }

      const date = new Date(adjustDate);
      const prefix = `ADJ-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-`;
      
      const result = await db.transaction(async (tx) => {
        const lastAdj = await tx.select({ adjustmentNumber: inventoryAdjustments.adjustmentNumber })
          .from(inventoryAdjustments)
          .where(sql`${inventoryAdjustments.adjustmentNumber} LIKE ${prefix + '%'}`)
          .orderBy(desc(inventoryAdjustments.adjustmentNumber))
          .limit(1)
          .then(res => res[0]);

        let newNumber = '0001';
        if (lastAdj) {
          const lastSeq = parseInt(lastAdj.adjustmentNumber.split('-').pop() || '0');
          newNumber = String(lastSeq + 1).padStart(4, '0');
        }
        const adjustmentNumber = `${prefix}${newNumber}`;

        const [insertedAdjustment] = await tx.insert(inventoryAdjustments).values({
          adjustmentNumber,
          warehouseId,
          adjustDate: new Date(adjustDate),
          userId,
          notes,
          status: 'completed'
        });

        const adjustmentId = insertedAdjustment.insertId;

        for (const item of items) {
          const stockId = await InventoryService.recordMovement(tx, {
            materialId: item.materialId,
            warehouseId,
            locationId: item.locationId,
            quantity: item.quantity,
            transactionType: 'ADJ',
            referenceId: adjustmentId,
            referenceNumber: adjustmentNumber,
            userId
          });

          const stocks = await tx.select().from(inventoryStock).where(eq(inventoryStock.id, stockId)).limit(1);
          const stock = stocks[0];

          await tx.insert(adjustmentItems).values({
            adjustmentId,
            stockId,
            materialId: item.materialId,
            locationId: item.locationId,
            systemQty: Number(stock.currentQuantity) - item.quantity,
            physicalQty: Number(stock.currentQuantity),
            variance: item.quantity
          });
        }

        // 5. Post Accounting Entry
        await AccountingService.postAdjustmentEntry(tx, adjustmentId);

        return { id: adjustmentId, adjustmentNumber };
      });

      // Get full data for logging
      const fullDataRows = await db.select().from(inventoryAdjustments).where(eq(inventoryAdjustments.id, result.id)).limit(1);
      const itemsData = await db.select().from(adjustmentItems).where(eq(adjustmentItems.adjustmentId, result.id));
      const logData = { ...fullDataRows[0], items: itemsData };

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'inventory_adjustments',
        recordId: result.id,
        newValues: logData,
        description: `ປັບປຸງຍອດສະຕັອກ: ${result.adjustmentNumber}`
      });

      return created(res, result, 'ບັນທຶກການປັບປຸງສະຕັອກສຳເລັດ');
    } catch (err: any) {
      console.error('Adjustment Error:', err);
      return error(res, err.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ');
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const [adjustment] = await db.select({
        id: inventoryAdjustments.id,
        adjustmentNumber: inventoryAdjustments.adjustmentNumber,
        adjustDate: inventoryAdjustments.adjustDate,
        status: inventoryAdjustments.status,
        notes: inventoryAdjustments.notes,
        createdAt: inventoryAdjustments.createdAt,
        warehouse: warehouses,
        user: { username: users.username }
      })
      .from(inventoryAdjustments)
      .leftJoin(warehouses, eq(inventoryAdjustments.warehouseId, warehouses.id))
      .leftJoin(users, eq(inventoryAdjustments.userId, users.id))
      .where(eq(inventoryAdjustments.id, id))
      .limit(1);

      if (!adjustment) return notFound(res);

      const u = aliasedTable(units, 'u');
      const itemRows = await db.select({
        id: adjustmentItems.id,
        adjustmentId: adjustmentItems.adjustmentId,
        stockId: adjustmentItems.stockId,
        materialId: adjustmentItems.materialId,
        locationId: adjustmentItems.locationId,
        systemQty: adjustmentItems.systemQty,
        physicalQty: adjustmentItems.physicalQty,
        variance: adjustmentItems.variance,
        material_id: materials.id,
        material_nameLa: materials.nameLa,
        material_nameEn: materials.nameEn,
        material_barcode: materials.barcode,
        unit_id: u.id,
        unit_name: u.name
      })
      .from(adjustmentItems)
      .innerJoin(materials, eq(adjustmentItems.materialId, materials.id))
      .leftJoin(u, eq(materials.unitId, u.id))
      .where(eq(adjustmentItems.adjustmentId, id));

      const items = itemRows.map(row => ({
        id: row.id,
        adjustmentId: row.adjustmentId,
        stockId: row.stockId,
        materialId: row.materialId,
        locationId: row.locationId,
        systemQty: row.systemQty,
        physicalQty: row.physicalQty,
        variance: row.variance,
        material: {
          id: row.material_id,
          nameLa: row.material_nameLa,
          nameEn: row.material_nameEn,
          barcode: row.material_barcode,
          unit: row.unit_id ? {
            id: row.unit_id,
            name: row.unit_name
          } : null
        }
      }));

      return success(res, { ...adjustment, items });
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    const adjId = Number(req.params.id);
    await db.transaction(async (tx) => {
      try {
        const [adj] = await tx.select().from(inventoryAdjustments).where(eq(inventoryAdjustments.id, adjId)).limit(1);
        const items = await tx.select().from(adjustmentItems).where(eq(adjustmentItems.adjustmentId, adjId));

        if (!adj) throw new Error('Adjustment not found');

        for (const item of items) {
          if (!item.stockId) continue;

          const [stock] = await tx.select().from(inventoryStock).where(eq(inventoryStock.id, Number(item.stockId))).limit(1);

          if (stock) {
            await tx.update(inventoryStock)
              .set({ currentQuantity: Number(item.systemQty) })
              .where(eq(inventoryStock.id, Number(item.stockId)));

            await tx.insert(inventoryTransactions).values({
              stockId: Number(item.stockId),
              materialId: item.materialId,
              warehouseId: adj.warehouseId!,
              transactionType: 'REVERSAL_OUT',
              quantity: -Number(item.variance),
              costAtTime: stock.unitCost,
              referenceType: 'REVERSAL_ADJ',
              referenceId: adjId,
              referenceNumber: `${adj.adjustmentNumber}-REV`,
              userId: adj.userId,
              transactionDatetime: new Date()
            });
          }
        }

        // Log the action (Before deleting)
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'inventory_adjustments',
          recordId: adjId,
          oldValues: adj,
          description: `ລຶບ/ຍົກເລີກການປັບປຸງສະຕັອກ: ${adj.adjustmentNumber}`
        });

        await tx.delete(inventoryAdjustments).where(eq(inventoryAdjustments.id, adjId));
      } catch (err) {
        tx.rollback();
        throw err;
      }
    });

    return success(res, null, 'ລຶບລາຍການປັບປຸງສະຕັອກສຳເລັດ');
  }
}
