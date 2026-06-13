import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  goodsReceiptNotes, 
  goodsReceiptNoteItems, 
  purchaseOrders, 
  purchaseOrderItems,
  warehouses,
  users,
  inventoryStock,
  inventoryTransactions,
  materials,
  units,
  locations,
  suppliers
} from '../../db/schema';
import { eq, and, sql, like, or, desc, gte, lte } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { AccountingService } from '../../services/accountingService';
import { AuditService } from '../../utils/audit';

export class GoodsReceiptNoteController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = (req.query.search as string) || '';
      const warehouseId = req.query.warehouseId ? Number(req.query.warehouseId) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const conditions: any[] = [];

      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(
          or(
            like(goodsReceiptNotes.grnNumber, keyword),
            like(purchaseOrders.poNumber, keyword)
          )
        );
      }

      if (warehouseId) conditions.push(eq(goodsReceiptNotes.warehouseId, warehouseId));
      if (startDate) conditions.push(gte(goodsReceiptNotes.receiptDate, new Date(startDate)));
      if (endDate) conditions.push(lte(goodsReceiptNotes.receiptDate, new Date(endDate)));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      
      const results = await db.select({
        id: goodsReceiptNotes.id,
        grnNumber: goodsReceiptNotes.grnNumber,
        poId: goodsReceiptNotes.poId,
        warehouseId: goodsReceiptNotes.warehouseId,
        receiptDate: goodsReceiptNotes.receiptDate,
        status: goodsReceiptNotes.status,
        notes: goodsReceiptNotes.notes,
        receivedBy: goodsReceiptNotes.receivedBy,
        createdAt: goodsReceiptNotes.createdAt,
        updatedAt: goodsReceiptNotes.updatedAt,
        totalAmount: sql<number>`(select sum(quantity * unit_price) from goods_receipt_note_items where goods_receipt_note_id = ${goodsReceiptNotes.id})`,
        poNumber: purchaseOrders.poNumber,
        supplierName: suppliers.name,
        warehouseName: warehouses.name,
        warehouseCode: warehouses.code,
        receiverUsername: users.username
      })
      .from(goodsReceiptNotes)
      .leftJoin(purchaseOrders, eq(goodsReceiptNotes.poId, purchaseOrders.id))
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .leftJoin(warehouses, eq(goodsReceiptNotes.warehouseId, warehouses.id))
      .leftJoin(users, eq(goodsReceiptNotes.receivedBy, users.id))
      .where(whereClause)
      .orderBy(desc(goodsReceiptNotes.receiptDate), desc(goodsReceiptNotes.createdAt))
      .limit(perPage)
      .offset(offset);

      const data = results.map(row => ({
        ...row,
        po: {
          id: row.poId,
          poNumber: row.poNumber,
          supplier: {
            name: row.supplierName
          }
        },
        warehouse: {
          id: row.warehouseId,
          name: row.warehouseName,
          code: row.warehouseCode
        },
        receiver: {
          username: row.receiverUsername
        }
      }));

      const totalCountRaw = await db.select({ count: sql<number>`count(*)` })
        .from(goodsReceiptNotes)
        .leftJoin(purchaseOrders, eq(goodsReceiptNotes.poId, purchaseOrders.id))
        .where(whereClause);
      
      const totalCount = Number(totalCountRaw[0]?.count || 0);
      
      return paginated(res, data, totalCount, page, perPage);
    } catch (err) {
      console.error('GRN index error:', err);
      return error(res, 'Failed to fetch receipts');
    }
  }

  static async store(req: Request, res: Response) {
    const transaction = await db.transaction(async (tx) => {
      try {
        const { poId, warehouseId, receiptDate, notes, items, receivedBy } = req.body;
        const receivedByUserId = Number(receivedBy || (req as any).user?.id);

        if (!receivedByUserId) {
          throw new Error('Missing receiver user');
        }

        // 1. Generate Formatted GRN Number (GRN-YYYYMM-XXXX)
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const prefix = `GRN-${year}${month}-`;
        
        const lastGrnData = await tx.select({ grnNumber: goodsReceiptNotes.grnNumber })
          .from(goodsReceiptNotes)
          .where(like(goodsReceiptNotes.grnNumber, `${prefix}%`))
          .orderBy(desc(goodsReceiptNotes.grnNumber))
          .limit(1);

        const lastGrn = lastGrnData[0];

        let newNumber = '0001';
        if (lastGrn) {
          const lastSeq = parseInt(lastGrn.grnNumber.split('-').pop() || '0');
          newNumber = String(lastSeq + 1).padStart(4, '0');
        }
        const grnNumber = `${prefix}${newNumber}`;

        // 2. Create GRN Header
        const [grnResult] = await tx.insert(goodsReceiptNotes).values({
          grnNumber,
          poId,
          warehouseId,
          receiptDate: new Date(receiptDate),
          status: 'completed',
          notes,
          receivedBy: receivedByUserId
        });

        const grnId = grnResult.insertId;

        // Load PO Items for cost reference
        const poItems = await tx.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));

        // 3. Process Items
        for (const item of items) {
          const poItem = poItems.find(pi => pi.materialId === item.materialId);
          const unitCost = poItem?.unitPrice || '0';

          await tx.insert(goodsReceiptNoteItems).values({
            goodsReceiptNoteId: grnId,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: unitCost,
            unitId: item.unitId,
            locationId: item.locationId,
            lotNumber: item.lotNumber,
            remark: item.remark
          });

          // Update or Create Stock
          const stockData = await tx.select().from(inventoryStock).where(and(
            eq(inventoryStock.materialId, item.materialId),
            eq(inventoryStock.warehouseId, warehouseId),
            eq(inventoryStock.locationId, item.locationId),
            item.lotNumber ? eq(inventoryStock.lotNumber, item.lotNumber) : sql`${inventoryStock.lotNumber} IS NULL`
          )).limit(1);

          const existingStock = stockData[0];
          let stockId: number;

          if (existingStock) {
            stockId = existingStock.id;
            await tx.update(inventoryStock)
              .set({ 
                currentQuantity: Number(existingStock.currentQuantity) + Number(item.quantity),
                unitCost: unitCost,
                updatedAt: new Date()
              })
              .where(eq(inventoryStock.id, stockId));
          } else {
            const [stockResult] = await tx.insert(inventoryStock).values({
              materialId: item.materialId,
              warehouseId,
              locationId: item.locationId,
              currentQuantity: item.quantity,
              lotNumber: item.lotNumber || null,
              unitCost: unitCost
            });
            stockId = stockResult.insertId;
          }

          // Create Inventory Transaction
          await tx.insert(inventoryTransactions).values({
            stockId,
            materialId: item.materialId,
            warehouseId,
            transactionType: 'IN',
            quantity: item.quantity,
            costAtTime: unitCost,
            referenceType: 'GRN',
            referenceId: grnId,
            referenceNumber: grnNumber,
            userId: receivedByUserId,
            transactionDatetime: new Date()
          });
        }

        await tx.update(purchaseOrders).set({ status: 'completed' }).where(eq(purchaseOrders.id, poId));
        await AccountingService.postGrnEntry(tx, grnId);

        return grnId;
      } catch (err) {
        console.error('GRN Store transaction error:', err);
        tx.rollback();
        throw err;
      }
    });

    // Get full data for logging
    const grnHeader = await db.select().from(goodsReceiptNotes).where(eq(goodsReceiptNotes.id, transaction)).limit(1);
    const grnItems = await db.select().from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, transaction));
    const logData = { ...grnHeader[0], items: grnItems };

    // Log the action
    await AuditService.log(req, {
      action: 'create',
      tableName: 'goods_receipt_notes',
      recordId: transaction,
      newValues: logData,
      description: `ຮັບເຄື່ອງເຂົ້າສາງ (GRN): ${grnHeader[0]?.grnNumber}`
    });

    return created(res, { id: transaction }, 'ຮັບເຄື່ອງເຂົ້າສາງສຳເລັດ');
  }

  static async show(req: Request, res: Response) {
    try {
      const grnId = Number(req.params.id);
      
      const grnData = await db.select({
        id: goodsReceiptNotes.id,
        grnNumber: goodsReceiptNotes.grnNumber,
        poId: goodsReceiptNotes.poId,
        warehouseId: goodsReceiptNotes.warehouseId,
        receiptDate: goodsReceiptNotes.receiptDate,
        status: goodsReceiptNotes.status,
        notes: goodsReceiptNotes.notes,
        receivedBy: goodsReceiptNotes.receivedBy,
        createdAt: goodsReceiptNotes.createdAt,
        updatedAt: goodsReceiptNotes.updatedAt,
        po: {
          id: purchaseOrders.id,
          poNumber: purchaseOrders.poNumber,
        },
        warehouse: {
          id: warehouses.id,
          name: warehouses.name,
        },
        receiver: {
          username: users.username,
        }
      })
      .from(goodsReceiptNotes)
      .leftJoin(purchaseOrders, eq(goodsReceiptNotes.poId, purchaseOrders.id))
      .leftJoin(warehouses, eq(goodsReceiptNotes.warehouseId, warehouses.id))
      .leftJoin(users, eq(goodsReceiptNotes.receivedBy, users.id))
      .where(eq(goodsReceiptNotes.id, grnId))
      .limit(1);

      if (!grnData.length) return notFound(res);
      const grn = grnData[0] as any;

      const items = await db.select({
        id: goodsReceiptNoteItems.id,
        materialId: goodsReceiptNoteItems.materialId,
        quantity: goodsReceiptNoteItems.quantity,
        unitPrice: goodsReceiptNoteItems.unitPrice,
        unitId: goodsReceiptNoteItems.unitId,
        locationId: goodsReceiptNoteItems.locationId,
        lotNumber: goodsReceiptNoteItems.lotNumber,
        remark: goodsReceiptNoteItems.remark,
        material: {
          id: materials.id,
          nameLa: materials.nameLa,
          nameEn: materials.nameEn,
        },
        unit: {
          id: units.id,
          name: units.name,
        },
        location: {
          id: locations.id,
          name: locations.name,
        }
      })
      .from(goodsReceiptNoteItems)
      .leftJoin(materials, eq(goodsReceiptNoteItems.materialId, materials.id))
      .leftJoin(units, eq(goodsReceiptNoteItems.unitId, units.id))
      .leftJoin(locations, eq(goodsReceiptNoteItems.locationId, locations.id))
      .where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, grnId));

      grn.items = items;
      return success(res, grn);
    } catch (err) {
      console.error('GRN Show error:', err);
      return error(res);
    }
  }

  static async update(req: Request, res: Response) {
    const grnId = Number(req.params.id);
    const result = await db.transaction(async (tx) => {
      try {
        const { poId, warehouseId, receiptDate, notes, items, receivedBy } = req.body;
        const receivedByUserId = Number(receivedBy || (req as any).user?.id);

        if (!receivedByUserId) {
          throw new Error('Missing receiver user');
        }

        // Get old values
        const oldGrnHeaderRows = await tx.select().from(goodsReceiptNotes).where(eq(goodsReceiptNotes.id, grnId)).limit(1);
        const oldGrnHeader = oldGrnHeaderRows[0];
        if (!oldGrnHeader) throw new Error('Receipt not found');

        const oldItems = await tx.select().from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, grnId));
        const oldFullData = { ...oldGrnHeader, items: oldItems };

        // 1. Revert previous stock movements
        for (const oldItem of oldItems) {
          const stockData = await tx.select().from(inventoryStock).where(and(
            eq(inventoryStock.materialId, oldItem.materialId),
            eq(inventoryStock.warehouseId, oldGrnHeader.warehouseId),
            eq(inventoryStock.locationId, oldItem.locationId),
            oldItem.lotNumber ? eq(inventoryStock.lotNumber, oldItem.lotNumber) : sql`${inventoryStock.lotNumber} IS NULL`
          )).limit(1);

          const stock = stockData[0];
          if (stock) {
            await tx.update(inventoryStock)
              .set({ 
                currentQuantity: Number(stock.currentQuantity) - Number(oldItem.quantity),
                updatedAt: new Date() 
              })
              .where(eq(inventoryStock.id, stock.id));

            await tx.insert(inventoryTransactions).values({
              stockId: stock.id,
              materialId: oldItem.materialId,
              warehouseId: oldGrnHeader.warehouseId,
              transactionType: 'REVERSAL_IN',
              quantity: -Number(oldItem.quantity),
              costAtTime: stock.unitCost,
              referenceType: 'GRN',
              referenceId: grnId,
              referenceNumber: `${oldGrnHeader.grnNumber}-REV`,
              userId: receivedByUserId,
              transactionDatetime: new Date()
            });
          }
        }

        await tx.delete(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, grnId));

        await tx.update(goodsReceiptNotes)
          .set({
            poId,
            warehouseId,
            receiptDate: new Date(receiptDate),
            notes,
            receivedBy: receivedByUserId,
            updatedAt: new Date()
          })
          .where(eq(goodsReceiptNotes.id, grnId));

        const poItems = await tx.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));

        for (const item of items) {
          const poItem = poItems.find(pi => pi.materialId === item.materialId);
          const unitCost = poItem?.unitPrice || '0';

          await tx.insert(goodsReceiptNoteItems).values({
            goodsReceiptNoteId: grnId,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: unitCost,
            unitId: item.unitId,
            locationId: item.locationId,
            lotNumber: item.lotNumber,
            remark: item.remark
          });

          const stockData = await tx.select().from(inventoryStock).where(and(
            eq(inventoryStock.materialId, item.materialId),
            eq(inventoryStock.warehouseId, warehouseId),
            eq(inventoryStock.locationId, item.locationId),
            item.lotNumber ? eq(inventoryStock.lotNumber, item.lotNumber) : sql`${inventoryStock.lotNumber} IS NULL`
          )).limit(1);

          const existingStock = stockData[0];
          let stockId: number;
          if (existingStock) {
            stockId = existingStock.id;
            await tx.update(inventoryStock)
              .set({ 
                currentQuantity: Number(existingStock.currentQuantity) + Number(item.quantity),
                unitCost: unitCost,
                updatedAt: new Date()
              })
              .where(eq(inventoryStock.id, stockId));
          } else {
            const [stockResult] = await tx.insert(inventoryStock).values({
              materialId: item.materialId,
              warehouseId,
              locationId: item.locationId,
              currentQuantity: item.quantity,
              lotNumber: item.lotNumber || null,
              unitCost: unitCost
            });
            stockId = stockResult.insertId;
          }

          await tx.insert(inventoryTransactions).values({
            stockId,
            materialId: item.materialId,
            warehouseId,
            transactionType: 'IN',
            quantity: item.quantity,
            costAtTime: unitCost,
            referenceType: 'GRN',
            referenceId: grnId,
            referenceNumber: oldGrnHeader.grnNumber,
            userId: receivedByUserId,
            transactionDatetime: new Date()
          });
        }

        await AccountingService.postGrnEntry(tx, grnId);
        return grnId;
      } catch (err) {
        tx.rollback();
        throw err;
      }
    });

    // Get new values for logging
    const newGrnHeader = await db.select().from(goodsReceiptNotes).where(eq(goodsReceiptNotes.id, result)).limit(1);
    const newGrnItems = await db.select().from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, result));
    const newFullData = { ...newGrnHeader[0], items: newGrnItems };

    // Log the action
    await AuditService.log(req, {
      action: 'update',
      tableName: 'goods_receipt_notes',
      recordId: result,
      oldValues: (req as any).old_grn_data, // We should have captured this
      newValues: newFullData,
      description: `ອັບເດດການຮັບເຄື່ອງ: ${newGrnHeader[0]?.grnNumber}`
    });

    return success(res, { id: result }, 'ອັບເດດການຮັບເຄື່ອງສຳເລັດ');
  }

  static async destroy(req: Request, res: Response) {
    const grnId = Number(req.params.id);
    await db.transaction(async (tx) => {
      try {
        const grnHeaderData = await tx.select().from(goodsReceiptNotes).where(eq(goodsReceiptNotes.id, grnId)).limit(1);
        const grn = grnHeaderData[0];
        if (!grn) throw new Error('Receipt not found');

        const items = await tx.select().from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, grnId));

        for (const item of items) {
          const stockData = await tx.select().from(inventoryStock).where(and(
            eq(inventoryStock.materialId, item.materialId),
            eq(inventoryStock.warehouseId, grn.warehouseId),
            eq(inventoryStock.locationId, item.locationId),
            item.lotNumber ? eq(inventoryStock.lotNumber, item.lotNumber) : sql`${inventoryStock.lotNumber} IS NULL`
          )).limit(1);

          const stock = stockData[0];
          if (stock) {
            await tx.update(inventoryStock)
              .set({ 
                currentQuantity: Number(stock.currentQuantity) - Number(item.quantity),
                updatedAt: new Date() 
              })
              .where(eq(inventoryStock.id, stock.id));

            await tx.insert(inventoryTransactions).values({
              stockId: stock.id,
              materialId: item.materialId,
              warehouseId: grn.warehouseId,
              transactionType: 'REVERSAL_IN',
              quantity: -Number(item.quantity),
              costAtTime: stock.unitCost,
              referenceType: 'GRN',
              referenceId: grnId,
              referenceNumber: `${grn.grnNumber}-DEL`,
              userId: grn.receivedBy,
              transactionDatetime: new Date()
            });
          }
        }

        // Log the action (Before deleting)
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'goods_receipt_notes',
          recordId: grnId,
          oldValues: { ...grn, items },
          description: `ລຶບລາຍການຮັບເຄື່ອງ: ${grn.grnNumber}`
        });

        await tx.delete(goodsReceiptNotes).where(eq(goodsReceiptNotes.id, grnId));
        await tx.update(purchaseOrders).set({ status: 'approved' }).where(eq(purchaseOrders.id, grn.poId));

      } catch (err) {
        tx.rollback();
        throw err;
      }
    });

    return success(res, null, 'ລຶບລາຍການຮັບເຄື່ອງສຳເລັດ');
  }
}
