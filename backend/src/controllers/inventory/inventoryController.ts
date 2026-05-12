import { Request, Response } from 'express';
import { db } from '../../db';
import { inventoryStock, materials, warehouses, locations, units, inventoryTransactions, users, categories } from '../../db/schema';
import { eq, and, sql, desc, asc } from 'drizzle-orm';
import { success, error, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';

export class InventoryController {
  /**
   * Get all live stock levels with material and warehouse details
   */
  static async getStock(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const { materialId, material_id, warehouseId, warehouse_id, locationId, location_id, categoryId, category_id, search } = req.query;
      
      const whereClause = [];
      const mId = materialId || material_id;
      const wId = warehouseId || warehouse_id;
      const lId = locationId || location_id;
      const cId = categoryId || category_id;

      if (mId) whereClause.push(eq(inventoryStock.materialId, parseInt(mId as string)));
      if (wId) whereClause.push(eq(inventoryStock.warehouseId, parseInt(wId as string)));
      if (lId) whereClause.push(eq(inventoryStock.locationId, parseInt(lId as string)));
      if (cId) whereClause.push(eq(materials.categoryId, parseInt(cId as string)));
      
      if (search) {
        whereClause.push(sql`(
          ${materials.nameLa} LIKE ${'%' + search + '%'} OR 
          ${materials.nameEn} LIKE ${'%' + search + '%'} OR 
          ${materials.barcode} LIKE ${'%' + search + '%'}
        )`);
      }

      const where = whereClause.length > 0 ? and(...whereClause) : undefined;

      const isGrouped = req.query.isGrouped === 'true';

      const sortMapping: any = {
        id: inventoryStock.id,
        currentQuantity: isGrouped ? sql`SUM(${inventoryStock.currentQuantity})` : inventoryStock.currentQuantity,
        materialName: materials.nameLa,
        warehouseName: warehouses.name,
        updatedAt: inventoryStock.updatedAt,
      };

      const sortColumn = sortMapping[sortBy] || (isGrouped ? materials.id : inventoryStock.id);
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      let results;
      let totalCount;

      if (isGrouped) {
        results = await db.select({
          materialId: inventoryStock.materialId,
          currentQuantity: sql<number>`SUM(${inventoryStock.currentQuantity})`,
          updatedAt: sql`MAX(${inventoryStock.updatedAt})`,
          materialId_inner: materials.id,
          materialNameLa: materials.nameLa,
          materialNameEn: materials.nameEn,
          materialImage: materials.image,
          materialBarcode: materials.barcode,
          materialAvgCost: materials.avgCost,
          materialReorderPoint: materials.reorderPoint,
          materialCostingMethod: materials.costingMethod,
          materialRequiresLotNumber: materials.requiresLotNumber,
          materialTrackExpiryDate: materials.trackExpiryDate,
          categoryId: categories.id,
          categoryName: categories.name,
          unitId: units.id,
          unitName: units.name,
          unitAbbreviation: units.abbreviation,
        })
        .from(inventoryStock)
        .leftJoin(materials, eq(inventoryStock.materialId, materials.id))
        .leftJoin(categories, eq(materials.categoryId, categories.id))
        .leftJoin(units, eq(materials.unitId, units.id))
        .where(where)
        .groupBy(inventoryStock.materialId, materials.id, categories.id, units.id)
        .limit(perPage)
        .offset(offset)
        .orderBy(order);

        const [totalResult] = await db.select({ count: sql<number>`count(distinct ${inventoryStock.materialId})` })
          .from(inventoryStock)
          .leftJoin(materials, eq(inventoryStock.materialId, materials.id))
          .where(where);
        totalCount = Number(totalResult?.count || 0);
      } else {
        results = await db.select({
          id: inventoryStock.id,
          materialId: inventoryStock.materialId,
          warehouseId: inventoryStock.warehouseId,
          locationId: inventoryStock.locationId,
          currentQuantity: inventoryStock.currentQuantity,
          lotNumber: inventoryStock.lotNumber,
          expiryDate: inventoryStock.expiryDate,
          unitCost: inventoryStock.unitCost,
          createdAt: inventoryStock.createdAt,
          updatedAt: inventoryStock.updatedAt,
          materialId_inner: materials.id,
          materialNameLa: materials.nameLa,
          materialNameEn: materials.nameEn,
          materialImage: materials.image,
          materialBarcode: materials.barcode,
          materialAvgCost: materials.avgCost,
          materialReorderPoint: materials.reorderPoint,
          materialCostingMethod: materials.costingMethod,
          materialRequiresLotNumber: materials.requiresLotNumber,
          materialTrackExpiryDate: materials.trackExpiryDate,
          categoryId: categories.id,
          categoryName: categories.name,
          unitId: units.id,
          unitName: units.name,
          unitAbbreviation: units.abbreviation,
          warehouseName: warehouses.name,
          locationName: locations.name
        })
        .from(inventoryStock)
        .leftJoin(materials, eq(inventoryStock.materialId, materials.id))
        .leftJoin(categories, eq(materials.categoryId, categories.id))
        .leftJoin(units, eq(materials.unitId, units.id))
        .leftJoin(warehouses, eq(inventoryStock.warehouseId, warehouses.id))
        .leftJoin(locations, eq(inventoryStock.locationId, locations.id))
        .where(where)
        .limit(perPage)
        .offset(offset)
        .orderBy(order);

        const [totalResult] = await db.select({ count: sql<number>`count(*)` })
          .from(inventoryStock)
          .leftJoin(materials, eq(inventoryStock.materialId, materials.id))
          .where(where);
        totalCount = Number(totalResult?.count || 0);
      }

      const data = results.map(row => ({
        id: (row as any).id || row.materialId,
        materialId: row.materialId,
        warehouseId: (row as any).warehouseId,
        locationId: (row as any).locationId,
        currentQuantity: row.currentQuantity,
        lotNumber: (row as any).lotNumber,
        expiryDate: (row as any).expiryDate,
        updatedAt: row.updatedAt,
        material: {
          id: row.materialId_inner,
          nameLa: row.materialNameLa,
          nameEn: row.materialNameEn,
          image: row.materialImage,
          barcode: row.materialBarcode,
          avgCost: row.materialAvgCost,
          reorderPoint: row.materialReorderPoint,
          costingMethod: row.materialCostingMethod,
          requiresLotNumber: row.materialRequiresLotNumber,
          trackExpiryDate: row.materialTrackExpiryDate,
          category: {
            id: row.categoryId,
            name: row.categoryName
          },
          unit: {
            id: row.unitId,
            name: row.unitName,
            abbreviation: row.unitAbbreviation
          }
        },
        warehouse: (row as any).warehouseName ? {
          id: (row as any).warehouseId,
          name: (row as any).warehouseName
        } : null,
        location: (row as any).locationName ? {
          id: (row as any).locationId,
          name: (row as any).locationName
        } : null
      }));

      return paginated(res, data, totalCount, page, perPage);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  /**
   * Get all inventory transactions with material and user details
   */
  static async getTransactions(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const { materialId, material_id, warehouseId, warehouse_id, type, search, dateFrom, dateTo } = req.query;
      const conditions = [];

      const mId = materialId || material_id;
      const wId = warehouseId || warehouse_id;

      if (mId) conditions.push(eq(inventoryTransactions.materialId, parseInt(mId as string)));
      if (wId) conditions.push(eq(inventoryTransactions.warehouseId, parseInt(wId as string)));
      if (type) conditions.push(eq(inventoryTransactions.transactionType, type as any));
      
      if (search) {
        conditions.push(sql`${inventoryTransactions.referenceNumber} LIKE ${'%' + search + '%'}`);
      }

      if (dateFrom) {
        conditions.push(sql`DATE(${inventoryTransactions.transactionDatetime}) >= ${dateFrom}`);
      }
      if (dateTo) {
        conditions.push(sql`DATE(${inventoryTransactions.transactionDatetime}) <= ${dateTo}`);
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const results = await db.select({
        id: inventoryTransactions.id,
        stockId: inventoryTransactions.stockId,
        materialId: inventoryTransactions.materialId,
        warehouseId: inventoryTransactions.warehouseId,
        transactionType: inventoryTransactions.transactionType,
        quantity: inventoryTransactions.quantity,
        costAtTime: inventoryTransactions.costAtTime,
        referenceType: inventoryTransactions.referenceType,
        referenceId: inventoryTransactions.referenceId,
        referenceNumber: inventoryTransactions.referenceNumber,
        userId: inventoryTransactions.userId,
        transactionDatetime: inventoryTransactions.transactionDatetime,
        createdAt: inventoryTransactions.createdAt,
        updatedAt: inventoryTransactions.updatedAt,
        materialNameLa: materials.nameLa,
        materialBarcode: materials.barcode,
        username: users.username,
        warehouseName: warehouses.name
      })
      .from(inventoryTransactions)
      .leftJoin(materials, eq(inventoryTransactions.materialId, materials.id))
      .leftJoin(users, eq(inventoryTransactions.userId, users.id))
      .leftJoin(warehouses, eq(inventoryTransactions.warehouseId, warehouses.id))
      .where(where)
      .limit(perPage)
      .offset(offset)
      .orderBy(desc(inventoryTransactions.id));

      const data = results.map(row => ({
        ...row,
        material: {
          nameLa: row.materialNameLa,
          barcode: row.materialBarcode
        },
        user: {
          username: row.username
        },
        stock: {
          warehouse: {
            name: row.warehouseName
          }
        }
      }));

      const [totalResult] = await db.select({ count: sql<number>`count(*)` })
        .from(inventoryTransactions)
        .where(where);

      return paginated(res, data, Number(totalResult?.count || 0), page, perPage);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  /**
   * Get Inventory Dashboard Summary Metrics
   */
  static async getSummary(req: Request, res: Response) {
    try {
      // 1. Total Stock Value & Items
      const stockValueResult = await db.select({
        totalValue: sql<number>`SUM(${inventoryStock.currentQuantity} * ${inventoryStock.unitCost})`,
        totalItems: sql<number>`COUNT(DISTINCT ${inventoryStock.materialId})`
      })
      .from(inventoryStock);

      // 2. Low Stock Count
      // We need to compare total material quantity vs reorderPoint
      const lowStockResult = await db.select({
        count: sql<number>`count(*)`
      })
      .from(db.select({
        materialId: inventoryStock.materialId,
        totalQty: sql`SUM(${inventoryStock.currentQuantity})`,
        reorderPoint: materials.reorderPoint
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .groupBy(inventoryStock.materialId, materials.id)
      .having(sql`SUM(${inventoryStock.currentQuantity}) <= ${materials.reorderPoint}`)
      .as('low_stock_query'));

      // 3. Warehouse Summary
      const warehouseSummary = await db.select({
        id: warehouses.id,
        name: warehouses.name,
        itemCount: sql<number>`COUNT(DISTINCT ${inventoryStock.materialId})`,
        totalValue: sql<number>`SUM(${inventoryStock.currentQuantity} * ${inventoryStock.unitCost})`
      })
      .from(warehouses)
      .leftJoin(inventoryStock, eq(warehouses.id, inventoryStock.warehouseId))
      .groupBy(warehouses.id, warehouses.name);

      // 4. Recent Transactions (Last 10)
      const recentTransactions = await db.select({
        id: inventoryTransactions.id,
        materialName: materials.nameLa,
        type: inventoryTransactions.transactionType,
        quantity: inventoryTransactions.quantity,
        date: inventoryTransactions.transactionDatetime,
        refNumber: inventoryTransactions.referenceNumber
      })
      .from(inventoryTransactions)
      .leftJoin(materials, eq(inventoryTransactions.materialId, materials.id))
      .orderBy(desc(inventoryTransactions.id))
      .limit(10);

      return success(res, {
        totalStockValue: Number(stockValueResult[0]?.totalValue || 0),
        totalItems: Number(stockValueResult[0]?.totalItems || 0),
        lowStockCount: Number(lowStockResult[0]?.count || 0),
        warehouseSummary: warehouseSummary.map(w => ({
          ...w,
          totalValue: Number(w.totalValue || 0),
          itemCount: Number(w.itemCount || 0)
        })),
        recentTransactions
      });
    } catch (err: any) {
      return error(res, 'Failed to fetch inventory summary');
    }
  }
}
