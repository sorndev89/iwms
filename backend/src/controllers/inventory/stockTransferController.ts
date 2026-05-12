import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  stockTransfers, 
  stockTransferItems, 
  inventoryStock, 
  inventoryTransactions,
  materials,
  warehouses,
  users,
  units,
  locations
} from '../../db/schema';
import { eq, and, sql, desc, aliasedTable, like } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { InventoryService } from '../../services/inventoryService';
import { AuditService } from '../../utils/audit';

export class StockTransferController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const { fromWarehouseId, toWarehouseId, search, status } = req.query;

      const conditions: any[] = [];
      if (fromWarehouseId) conditions.push(eq(stockTransfers.fromWarehouseId, Number(fromWarehouseId)));
      if (toWarehouseId) conditions.push(eq(stockTransfers.toWarehouseId, Number(toWarehouseId)));
      if (status) conditions.push(eq(stockTransfers.status, status as string));
      
      if (search) {
        conditions.push(like(stockTransfers.transferNumber, `%${search}%`));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const fromWh = aliasedTable(warehouses, 'from_wh');
      const toWh = aliasedTable(warehouses, 'to_wh');

      const data = await db.select({
        id: stockTransfers.id,
        transferNumber: stockTransfers.transferNumber,
        transferDate: stockTransfers.transferDate,
        status: stockTransfers.status,
        notes: stockTransfers.notes,
        fromWarehouse: { name: fromWh.name },
        toWarehouse: { name: toWh.name },
        user: { username: users.username },
        createdAt: stockTransfers.createdAt
      })
      .from(stockTransfers)
      .leftJoin(fromWh, eq(stockTransfers.fromWarehouseId, fromWh.id))
      .leftJoin(toWh, eq(stockTransfers.toWarehouseId, toWh.id))
      .leftJoin(users, eq(stockTransfers.userId, users.id))
      .where(whereClause)
      .orderBy(desc(stockTransfers.createdAt))
      .limit(perPage)
      .offset(offset);

      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(stockTransfers)
        .where(whereClause);

      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err: any) {
      return error(res, 'Failed to fetch transfers');
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { fromWarehouseId, toWarehouseId, transferDate, notes, items } = req.body;
      const userId = (req as any).user?.id;

      if (!fromWarehouseId || !toWarehouseId || !items || items.length === 0) {
        return error(res, 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ');
      }

      if (fromWarehouseId === toWarehouseId) {
        return error(res, 'ບໍ່ສາມາດໂອນຍ້າຍລະຫວ່າງສາງດຽວກັນໄດ້');
      }

      const date = new Date(transferDate);
      const prefix = `TRF-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-`;
      
      const result = await db.transaction(async (tx) => {
        // 1. Generate Transfer Number
        const lastTrf = await tx.select({ transferNumber: stockTransfers.transferNumber })
          .from(stockTransfers)
          .where(like(stockTransfers.transferNumber, `${prefix}%`))
          .orderBy(desc(stockTransfers.transferNumber))
          .limit(1)
          .then(res => res[0]);

        let newNumber = '0001';
        if (lastTrf) {
          const lastSeq = parseInt(lastTrf.transferNumber.split('-').pop() || '0');
          newNumber = String(lastSeq + 1).padStart(4, '0');
        }
        const transferNumber = `${prefix}${newNumber}`;

        // 2. Create Header
        const [insertedTransfer] = await tx.insert(stockTransfers).values({
          transferNumber,
          fromWarehouseId,
          toWarehouseId,
          transferDate: new Date(transferDate),
          userId,
          notes,
          status: 'completed'
        });

        const transferId = insertedTransfer.insertId;

        // 3. Process Items
        for (const item of items) {
          // a. Get Source Stock Detail (to carry over unitCost, lot, etc)
          const sourceStocks = await tx.select()
            .from(inventoryStock)
            .where(and(
              eq(inventoryStock.materialId, item.materialId),
              eq(inventoryStock.warehouseId, fromWarehouseId),
              eq(inventoryStock.locationId, item.fromLocationId)
            ))
            .limit(1);

          const stock = sourceStocks[0];
          if (!stock || Number(stock.currentQuantity) < item.quantity) {
             throw new Error(`ວັດສະດຸ ID ${item.materialId} ໃນສາງຕົ້ນທາງມີບໍ່ພຽງພໍ`);
          }

          // b. Record Movement OUT from Source
          await InventoryService.recordMovement(tx, {
            materialId: item.materialId,
            warehouseId: fromWarehouseId,
            locationId: item.fromLocationId,
            quantity: -item.quantity,
            transactionType: 'OUT',
            referenceId: transferId,
            referenceNumber: transferNumber,
            referenceType: 'TRANSFER',
            userId,
            unitCost: Number(stock.unitCost || 0),
            lotNumber: stock.lotNumber ?? undefined,
            expiryDate: stock.expiryDate ? stock.expiryDate.toISOString() : undefined
          });

          // c. Record Movement IN to Destination
          await InventoryService.recordMovement(tx, {
            materialId: item.materialId,
            warehouseId: toWarehouseId,
            locationId: item.toLocationId,
            quantity: item.quantity,
            transactionType: 'IN',
            referenceId: transferId,
            referenceNumber: transferNumber,
            referenceType: 'TRANSFER',
            userId,
            unitCost: Number(stock.unitCost || 0),
            lotNumber: stock.lotNumber ?? undefined,
            expiryDate: stock.expiryDate ? stock.expiryDate.toISOString() : undefined
          });

          // d. Create Transfer Item Record
          await tx.insert(stockTransferItems).values({
            transferId,
            materialId: item.materialId,
            quantity: item.quantity,
            fromLocationId: item.fromLocationId,
            toLocationId: item.toLocationId
          });
        }

        return { id: transferId, transferNumber };
      });

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'stock_transfers',
        recordId: result.id,
        newValues: result,
        description: `ໂອນຍ້າຍສິນຄ້າລະຫວ່າງສາງ: ${result.transferNumber}`
      });

      return created(res, result, 'ບັນທຶກການໂອນຍ້າຍສຳເລັດ');
    } catch (err: any) {
      console.error('Transfer Error:', err);
      return error(res, err.message || 'ເກີດຂໍ້ຜິດພາດໃນການໂອນຍ້າຍ');
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const fromWh = aliasedTable(warehouses, 'from_wh');
      const toWh = aliasedTable(warehouses, 'to_wh');

      const [transfer] = await db.select({
        id: stockTransfers.id,
        transferNumber: stockTransfers.transferNumber,
        transferDate: stockTransfers.transferDate,
        status: stockTransfers.status,
        notes: stockTransfers.notes,
        createdAt: stockTransfers.createdAt,
        fromWarehouse: fromWh,
        toWarehouse: toWh,
        user: { username: users.username }
      })
      .from(stockTransfers)
      .leftJoin(fromWh, eq(stockTransfers.fromWarehouseId, fromWh.id))
      .leftJoin(toWh, eq(stockTransfers.toWarehouseId, toWh.id))
      .leftJoin(users, eq(stockTransfers.userId, users.id))
      .where(eq(stockTransfers.id, id))
      .limit(1);

      if (!transfer) return notFound(res);

      const fromLoc = aliasedTable(locations, 'from_loc');
      const toLoc = aliasedTable(locations, 'to_loc');
      const u = aliasedTable(units, 'u');

      const itemRows = await db.select({
        id: stockTransferItems.id,
        materialId: stockTransferItems.materialId,
        quantity: stockTransferItems.quantity,
        fromLocationId: stockTransferItems.fromLocationId,
        toLocationId: stockTransferItems.toLocationId,
        material: materials,
        unit: u,
        fromLocation: fromLoc,
        toLocation: toLoc
      })
      .from(stockTransferItems)
      .innerJoin(materials, eq(stockTransferItems.materialId, materials.id))
      .leftJoin(u, eq(materials.unitId, u.id))
      .leftJoin(fromLoc, eq(stockTransferItems.fromLocationId, fromLoc.id))
      .leftJoin(toLoc, eq(stockTransferItems.toLocationId, toLoc.id))
      .where(eq(stockTransferItems.transferId, id));

      const items = itemRows.map(row => ({
        ...row,
        material: {
          ...row.material,
          unit: row.unit
        }
      }));

      return success(res, { ...transfer, items });
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    const id = Number(req.params.id);
    const userId = (req as any).user?.id;

    try {
      await db.transaction(async (tx) => {
        const [transfer] = await tx.select().from(stockTransfers).where(eq(stockTransfers.id, id)).limit(1);
        const items = await tx.select().from(stockTransferItems).where(eq(stockTransferItems.transferId, id));

        if (!transfer) throw new Error('Transfer record not found');
        if (transfer.status === 'cancelled') throw new Error('Transfer already cancelled');

        for (const item of items) {
           // Revert Destination (OUT)
           await InventoryService.recordMovement(tx, {
              materialId: item.materialId,
              warehouseId: transfer.toWarehouseId,
              locationId: item.toLocationId,
              quantity: -item.quantity,
              transactionType: 'OUT',
              referenceId: id,
              referenceNumber: `${transfer.transferNumber}-REV`,
              referenceType: 'REVERSAL_TRANSFER',
              userId
           });

           // Revert Source (IN)
           await InventoryService.recordMovement(tx, {
              materialId: item.materialId,
              warehouseId: transfer.fromWarehouseId,
              locationId: item.fromLocationId,
              quantity: item.quantity,
              transactionType: 'IN',
              referenceId: id,
              referenceNumber: `${transfer.transferNumber}-REV`,
              referenceType: 'REVERSAL_TRANSFER',
              userId
           });
        }

        // We usually don't delete documents, we update status
        await tx.update(stockTransfers)
          .set({ status: 'cancelled', updatedAt: new Date() })
          .where(eq(stockTransfers.id, id));

        // Log the action
        await AuditService.log(req, {
          action: 'update',
          tableName: 'stock_transfers',
          recordId: id,
          description: `ຍົກເລີກການໂອນຍ້າຍສິນຄ້າ: ${transfer.transferNumber}`
        });
      });

      return success(res, null, 'ຍົກເລີກການໂອນຍ້າຍສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
