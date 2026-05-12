import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  materials, 
  categories, 
  units, 
  inventoryStock, 
  locations, 
  inventoryTransactions,
  purchaseOrderItems,
  mrItems,
  goodsIssueNoteItems,
  adjustmentItems,
  salesOrderItems
} from '../../db/schema';
import { eq, like, or, and, count, sql, asc, desc, sum, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { AuditService } from '../../utils/audit';

export class MaterialController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;
      const categoryId = req.query.categoryId || req.query.category_id;
      const warehouseId = req.query.warehouseId || req.query.warehouse_id;
      const filterByWarehouse = req.query.filterByWarehouse === 'true' || req.query.filter_by_warehouse === 'true';

      const conditions: any[] = [];
      conditions.push(isNull(materials.deletedAt));

      if (search) {
        const isNumeric = /^\d+$/.test(search);
        
        if (isNumeric && search.length >= 5) {
          // If it looks like a barcode, prioritize exact barcode match
          conditions.push(like(materials.barcode, `${search}%`));
        } else {
          // General search across multiple fields including joined tables
          conditions.push(
            or(
              like(materials.nameLa, `%${search}%`),
              like(materials.nameEn, `%${search}%`),
              like(materials.barcode, `%${search}%`),
              like(categories.name, `%${search}%`),
              like(units.name, `%${search}%`)
            )
          );
        }
      }
      if (categoryId) {
        conditions.push(eq(materials.categoryId, Number(categoryId)));
      }
      if (filterByWarehouse && warehouseId && !search) {
        // Only apply strict filter if no search is active
        conditions.push(sql`EXISTS (SELECT 1 FROM inventory_stock WHERE material_id = materials.id AND warehouse_id = ${Number(warehouseId)})`);
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      // Mapping sort columns
      const sortMapping: any = {
        id: materials.id,
        nameLa: materials.nameLa,
        name_la: materials.nameLa,
        nameEn: materials.nameEn,
        name_en: materials.nameEn,
        barcode: materials.barcode,
        categoryName: categories.name,
        category_name: categories.name,
        unitName: units.name,
        unit_name: units.name,
        avgCost: materials.avgCost,
        avg_cost: materials.avgCost,
        reorderPoint: materials.reorderPoint,
        reorder_point: materials.reorderPoint,
        createdAt: materials.createdAt,
        created_at: materials.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || materials.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, total] = await Promise.all([
        db.select({
          id: materials.id,
          nameLa: materials.nameLa,
          nameEn: materials.nameEn,
          barcode: materials.barcode,
          avgCost: materials.avgCost,
          image: materials.image,
          expiryDate: materials.expiryDate,
          categoryId: materials.categoryId,
          unitId: materials.unitId,
          categoryName: categories.name,
          unitName: units.name,
          unitAbbreviation: units.abbreviation,
          currentStock: warehouseId 
            ? sql<number>`COALESCE(SUM(${inventoryStock.currentQuantity}), 0)` 
            : sql<number>`0`
        })
        .from(materials)
        .leftJoin(categories, eq(materials.categoryId, categories.id))
        .leftJoin(units, eq(materials.unitId, units.id))
        .leftJoin(inventoryStock, warehouseId 
          ? and(
              eq(materials.id, inventoryStock.materialId),
              eq(inventoryStock.warehouseId, Number(warehouseId))
            )
          : eq(materials.id, -1) // No join if no warehouseId
        )
        .where(where)
        .groupBy(materials.id, categories.id, units.id)
        .orderBy(order)
        .limit(perPage)
        .offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(materials)
          .leftJoin(categories, eq(materials.categoryId, categories.id))
          .leftJoin(units, eq(materials.unitId, units.id))
          .where(where),
      ]);

      const mappedData = data.map((row: any) => ({
        ...row,
        category: { id: row.categoryId, name: row.categoryName },
        unit: { id: row.unitId, name: row.unitName, abbreviation: row.unitAbbreviation }
      }));

      return paginated(res, mappedData, Number(total[0]?.count || 0), page, perPage);
    } catch (err: any) {
      console.error('Materials index error:', err);
      return error(res, 'Failed to fetch materials');
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const results = await db.select({
        id: materials.id,
        nameLa: materials.nameLa,
        nameEn: materials.nameEn,
        barcode: materials.barcode,
        avgCost: materials.avgCost,
        image: materials.image,
        expiryDate: materials.expiryDate,
        category: {
          id: categories.id,
          name: categories.name
        },
        unit: {
          id: units.id,
          name: units.name,
          abbreviation: units.abbreviation
        },
      })
      .from(materials)
      .leftJoin(categories, eq(materials.categoryId, categories.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(eq(materials.id, Number(req.params.id)))
      .limit(1);

      if (results.length === 0) return notFound(res);

      const row = results[0];
      return success(res, row);
    } catch (err) {
      return error(res);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { 
        nameLa, name_la, 
        nameEn, name_en, 
        categoryId, category_id, 
        unitId, unit_id, 
        barcode, 
        avgCost, avg_cost, 
        reorderPoint, reorder_point, 
        requiresLotNumber, requires_lot_number, 
        costingMethod, costing_method, 
        trackExpiryDate, track_expiry_date,
        image,
        expiryDate, expiry_date,
        initialStock, initial_stock,
        warehouseId, warehouse_id,
        locationId, location_id
      } = req.body;

      const [result] = await db.insert(materials).values({
        nameLa: nameLa || name_la,
        nameEn: nameEn || name_en,
        categoryId: Number(categoryId || category_id),
        unitId: Number(unitId || unit_id),
        barcode: barcode || null,
        avgCost: (avgCost || avg_cost || '0').toString(),
        reorderPoint: Number(reorderPoint || reorder_point || 0),
        requiresLotNumber: requiresLotNumber !== undefined ? requiresLotNumber : (requires_lot_number !== undefined ? requires_lot_number : false),
        costingMethod: costingMethod || costing_method || 'weighted_average',
        trackExpiryDate: trackExpiryDate !== undefined ? trackExpiryDate : (track_expiry_date !== undefined ? track_expiry_date : false),
        image: image || null,
        expiryDate: (expiryDate || expiry_date) || null
      });

      const materialId = result.insertId;

      // Handle Initial Stock if provided
      const initialQty = Number(initialStock || initial_stock || 0);
      if (initialQty > 0 && (warehouseId || warehouse_id) && (locationId || location_id)) {
        const [stockResult] = await db.insert(inventoryStock).values({
          materialId,
          warehouseId: Number(warehouseId || warehouse_id),
          locationId: Number(locationId || location_id),
          currentQuantity: initialQty,
          unitCost: (avgCost || avg_cost || '0').toString()
        });

        await db.insert(inventoryTransactions).values({
          stockId: (stockResult as any).insertId,
          materialId,
          warehouseId: Number(warehouseId || warehouse_id),
          transactionType: 'IN',
          quantity: initialQty,
          costAtTime: (avgCost || avg_cost || '0').toString(),
          referenceType: 'INITIAL_STOCK',
          userId: 1, // Default user for now
          transactionDatetime: new Date()
        });
      }

      // Fetch back with joins
      const rows = await db.select({
        id: materials.id,
        nameLa: materials.nameLa,
        nameEn: materials.nameEn,
        barcode: materials.barcode,
        avgCost: materials.avgCost,
        image: materials.image,
        expiryDate: materials.expiryDate,
        category: {
          id: categories.id,
          name: categories.name
        },
        unit: {
          id: units.id,
          name: units.name,
          abbreviation: units.abbreviation
        }
      })
        .from(materials)
        .leftJoin(categories, eq(materials.categoryId, categories.id))
        .leftJoin(units, eq(materials.unitId, units.id))
        .where(eq(materials.id, materialId))
        .limit(1);

      const newMaterial = rows[0] || null;

      // Log the action
      if (newMaterial) {
        await AuditService.log(req, {
          action: 'create',
          tableName: 'materials',
          recordId: materialId,
          newValues: newMaterial,
          description: `ສ້າງວັດສະດຸໃໝ່: ${newMaterial.nameLa}`
        });
      }

      return created(res, newMaterial);
    } catch (err: any) {
      console.error('Create material error:', err);
      if (err?.code === 'ER_DUP_ENTRY') return error(res, 'ບາໂຄດ ຫຼື ຂໍ້ມູນນີ້ມີແລ້ວໃນລະບົບ', 409);
      return error(res, 'Failed to create material');
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { 
        nameLa, name_la, 
        nameEn, name_en, 
        categoryId, category_id, 
        unitId, unit_id, 
        barcode, 
        avgCost, avg_cost, 
        reorderPoint, reorder_point, 
        requiresLotNumber, requires_lot_number, 
        costingMethod, costing_method, 
        trackExpiryDate, track_expiry_date,
        image,
        expiryDate, expiry_date 
      } = req.body;

      // Get old values for logging
      const oldRows = await db.select().from(materials).where(eq(materials.id, Number(req.params.id))).limit(1);
      const oldData = oldRows[0];

      await db.update(materials).set({
        nameLa: nameLa || name_la,
        nameEn: nameEn || name_en,
        categoryId: Number(categoryId || category_id),
        unitId: Number(unitId || unit_id),
        barcode: barcode || null,
        avgCost: (avgCost || avg_cost || '0').toString(),
        reorderPoint: Number(reorderPoint || reorder_point || 0),
        requiresLotNumber: requiresLotNumber !== undefined ? requiresLotNumber : (requires_lot_number !== undefined ? requires_lot_number : false),
        costingMethod: costingMethod || costing_method || 'weighted_average',
        trackExpiryDate: trackExpiryDate !== undefined ? trackExpiryDate : (track_expiry_date !== undefined ? track_expiry_date : false),
        image: image || null,
        expiryDate: (expiryDate || expiry_date) || null,
        updatedAt: new Date(),
      }).where(eq(materials.id, Number(req.params.id)));

      const rows = await db.select({
        id: materials.id,
        nameLa: materials.nameLa,
        nameEn: materials.nameEn,
        barcode: materials.barcode,
        avgCost: materials.avgCost,
        image: materials.image,
        expiryDate: materials.expiryDate,
        category: {
          id: categories.id,
          name: categories.name
        },
        unit: {
          id: units.id,
          name: units.name,
          abbreviation: units.abbreviation
        }
      })
        .from(materials)
        .leftJoin(categories, eq(materials.categoryId, categories.id))
        .leftJoin(units, eq(materials.unitId, units.id))
        .where(eq(materials.id, Number(req.params.id)))
        .limit(1);

      const updated = rows[0] || null;

      // Log the action
      if (updated) {
        await AuditService.log(req, {
          action: 'update',
          tableName: 'materials',
          recordId: updated.id,
          oldValues: oldData,
          newValues: updated,
          description: `ແກ້ໄຂຂໍ້ມູນວັດສະດຸ: ${updated.nameLa}`
        });
      }

      return success(res, updated, 'ແກ້ໄຂສຳເລັດ');
    } catch (err) {
      console.error('Update material error:', err);
      return error(res, 'Failed to update material');
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true'; // Manual hard delete
      const auto = req.query.auto === 'true';   // Automatic decision
      
      // 1. Check for references
      const checkResults = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(inventoryStock).where(eq(inventoryStock.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(purchaseOrderItems).where(eq(purchaseOrderItems.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(mrItems).where(eq(mrItems.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsIssueNoteItems).where(eq(goodsIssueNoteItems.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(adjustmentItems).where(eq(adjustmentItems.materialId, id)),
        db.select({ count: sql<number>`count(*)` }).from(salesOrderItems).where(eq(salesOrderItems.materialId, id)),
      ]);

      const refs = {
        stock: Number(checkResults[0][0]?.count || 0),
        transactions: Number(checkResults[1][0]?.count || 0),
        purchaseOrders: Number(checkResults[2][0]?.count || 0),
        requisitions: Number(checkResults[3][0]?.count || 0),
        issueNotes: Number(checkResults[4][0]?.count || 0),
        adjustments: Number(checkResults[5][0]?.count || 0),
        salesOrders: Number(checkResults[6][0]?.count || 0),
      };

      const hasCriticalRefs = refs.purchaseOrders > 0 || refs.requisitions > 0 || refs.issueNotes > 0 || refs.adjustments > 0 || refs.salesOrders > 0;
      const hasAnyRefs = hasCriticalRefs || refs.stock > 0 || refs.transactions > 0;

      // 2. Handling Logic
      
      // AUTO MODE: Decide for the user
      if (auto) {
        if (hasCriticalRefs) {
          // If has real history, do Soft Delete
          await db.update(materials).set({ deletedAt: sql`NOW()` }).where(eq(materials.id, id));
          return success(res, null, 'ປິດການໃຊ້ງານວັດສະດຸສຳເລັດ (ເນື່ອງຈາກມີປະຫວັດການເຮັດວຽກແລ້ວ)');
        } else {
          // If no critical refs, Hard Delete (mistake cleanup)
          await db.transaction(async (tx) => {
            await tx.delete(inventoryTransactions).where(eq(inventoryTransactions.materialId, id));
            await tx.delete(inventoryStock).where(eq(inventoryStock.materialId, id));
            await tx.delete(materials).where(eq(materials.id, id));
          });
          return success(res, null, 'ລຶບວັດສະດຸ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງອອກຖາວອນແລ້ວ');
        }
      }

      if (force) {
        if (hasCriticalRefs) {
          return error(res, 'ບໍ່ສາມາດລຶບແບບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ. ແນະນຳໃຫ້ໃຊ້ Soft Delete.', 400);
        }

        await db.transaction(async (tx) => {
          await tx.delete(inventoryTransactions).where(eq(inventoryTransactions.materialId, id));
          await tx.delete(inventoryStock).where(eq(inventoryStock.materialId, id));
          await tx.delete(materials).where(eq(materials.id, id));
        });

        return success(res, null, 'ລຶບວັດສະດຸ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງອອກຖາວອນແລ້ວ');
      }

      if (hasAnyRefs || req.query.checkOnly === 'true') {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: !hasCriticalRefs,
          references: refs,
          message: hasCriticalRefs 
            ? 'ວັດສະດຸນີ້ມີປະຫວັດການເຮັດວຽກແລ້ວ, ແນະນຳໃຫ້ໃຊ້ Soft Delete ເພື່ອຮັກສາຂໍ້ມູນ' 
            : 'ວັດສະດຸນີ້ມີການບັນທຶກສະຕ໋ອກເບື້ອງຕົ້ນ, ທ່ານສາມາດເລືອກລຶບຖາວອນ ຫຼື Soft Delete ກໍໄດ້'
        }, 'FOUND_REFERENCES');
      }

      // No references at all, just delete
      await db.delete(materials).where(eq(materials.id, id));

      // Log the action
      await AuditService.log(req, {
        action: 'delete',
        tableName: 'materials',
        recordId: id,
        description: `ລຶບວັດສະດຸຖາວອນ (ID: ${id})`
      });

      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy material error:', err);
      // Fallback for foreign key errors if any were missed
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete material');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(materials).set({ deletedAt: sql`NOW()` }).where(eq(materials.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານວັດສະດຸສຳເລັດ (Soft Delete)');
    } catch (err: any) {
      return error(res, 'Failed to soft delete material');
    }
  }

  static async importBatch(req: Request, res: Response) {
    try {
      const { materials: materialList, warehouseId } = req.body;
      if (!Array.isArray(materialList)) return error(res, 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ');

      let successCount = 0;
      const errors: any[] = [];
      const userId = (req as any).user?.id || 1; // Fallback to 1 if user not in req

      // If warehouseId is provided, get the first location of that warehouse to use as default
      let defaultLocationId: number | null = null;
      if (warehouseId) {
        const warehouseLocations = await db.select().from(locations).where(eq(locations.warehouseId, Number(warehouseId))).limit(1);
        if (warehouseLocations.length > 0) {
          defaultLocationId = warehouseLocations[0].id;
        } else {
          // Create a default location if none exists
          const [locResult] = await db.insert(locations).values({
            warehouseId: Number(warehouseId),
            name: 'ສາງຫຼັກ',
            code: 'MAIN'
          });
          defaultLocationId = (locResult as any).insertId;
        }
      }

      for (let i = 0; i < materialList.length; i++) {
        const item = materialList[i];
        try {
          if (!item.name_la) throw new Error('ບໍ່ມີຊື່ພາສາລາວ');
          if (!item.category_id) throw new Error('ບໍ່ມີໝວດໝູ່');
          if (!item.unit_id) throw new Error('ບໍ່ມີຫົວໜ່ວຍ');

          const cleanCost = item.avg_cost?.toString().replace(/[^0-9.]/g, '') || '0';
          let materialId: number;

          // Check if material already exists by barcode
          let existingMaterial = null;
          if (item.barcode) {
            const rows = await db.select().from(materials).where(eq(materials.barcode, item.barcode)).limit(1);
            if (rows.length > 0) existingMaterial = rows[0];
          }

          if (existingMaterial) {
            // Update existing material
            await db.update(materials)
              .set({
                nameLa: item.name_la,
                nameEn: item.name_en || existingMaterial.nameEn,
                categoryId: Number(item.category_id),
                unitId: Number(item.unit_id),
                avgCost: cleanCost,
                reorderPoint: Number(item.reorder_point || existingMaterial.reorderPoint),
                requiresLotNumber: item.requires_lot_number !== undefined ? !!item.requires_lot_number : existingMaterial.requiresLotNumber,
                trackExpiryDate: item.track_expiry_date !== undefined ? !!item.track_expiry_date : existingMaterial.trackExpiryDate,
                costingMethod: item.costing_method || existingMaterial.costingMethod,
                expiryDate: item.expiry_date || existingMaterial.expiryDate
              })
              .where(eq(materials.id, existingMaterial.id));
            
            materialId = existingMaterial.id;
          } else {
            // Insert new material
            const [result] = await db.insert(materials).values({
              nameLa: item.name_la,
              nameEn: item.name_en || null,
              categoryId: Number(item.category_id),
              unitId: Number(item.unit_id),
              barcode: item.barcode || null,
              avgCost: cleanCost,
              reorderPoint: Number(item.reorder_point || 0),
              requiresLotNumber: !!item.requires_lot_number,
              trackExpiryDate: !!item.track_expiry_date,
              costingMethod: item.costing_method || 'weighted_average',
              expiryDate: item.expiry_date || null
            });
            materialId = (result as any).insertId;
          }
          
          successCount++;

          // Handle Stock Update
          const initialQty = Number(item.initial_stock || 0);
          if (warehouseId && initialQty > 0 && defaultLocationId) {
            const stockRows = await db.select().from(inventoryStock).where(
              and(
                eq(inventoryStock.materialId, materialId),
                eq(inventoryStock.warehouseId, Number(warehouseId)),
                eq(inventoryStock.locationId, defaultLocationId)
              )
            ).limit(1);

            let stockId: number;

            if (stockRows.length > 0) {
              stockId = stockRows[0].id;
              await db.update(inventoryStock)
                .set({
                  currentQuantity: (stockRows[0].currentQuantity || 0) + initialQty,
                  unitCost: cleanCost
                })
                .where(eq(inventoryStock.id, stockId));
            } else {
              const [stockResult] = await db.insert(inventoryStock).values({
                materialId,
                warehouseId: Number(warehouseId),
                locationId: defaultLocationId,
                currentQuantity: initialQty,
                unitCost: cleanCost
              });
              stockId = (stockResult as any).insertId;
            }

            await db.insert(inventoryTransactions).values({
              stockId,
              materialId,
              warehouseId: Number(warehouseId),
              transactionType: 'IN',
              quantity: initialQty,
              costAtTime: cleanCost,
              referenceType: 'NEW_IMPORT',
              userId,
              transactionDatetime: new Date()
            });
          }
        } catch (err: any) {
          console.error(`Row ${i+1} error:`, err.message);
          errors.push({
            row: i + 1,
            name: item.name_la || 'Unknown',
            message: err?.code === 'ER_DUP_ENTRY' ? 'ບາໂຄດຊ້ຳກັນ' : (err.message || 'ເກີດຂໍ້ຜິດພາດ')
          });
        }
      }

      return success(res, { success_count: successCount, errors });
    } catch (err) {
      console.error('Import batch error:', err);
      return error(res, 'ເກີດຂໍ້ຜິດພາດໃນການນຳເຂົ້າຂໍ້ມູນ');
    }
  }
}
