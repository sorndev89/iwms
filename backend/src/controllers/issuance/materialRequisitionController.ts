import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  materialRequisitions, 
  mrItems, 
  projectJobs, 
  warehouses, 
  users,
  materials,
  units,
  branches
} from '../../db/schema';
import { eq, desc, like, and, sql, inArray, or, gte, lte } from 'drizzle-orm';
import { success, error, created, notFound } from '../../utils/response';
import { AuditService } from '../../utils/audit';

export class MaterialRequisitionController {
  
  static async index(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || parseInt(req.query.perPage as string) || 10;
      const offset = (page - 1) * limit;
      const status = req.query.status as string;
      const search = (req.query.search as string) || '';
      const warehouseId = req.query.warehouseId ? Number(req.query.warehouseId) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const conditions: any[] = [];

      if (status) {
        const statusList = status.split(',');
        conditions.push(inArray(materialRequisitions.status, statusList));
      }

      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(
          or(
            like(materialRequisitions.mrfNumber, keyword),
            like(users.firstName, keyword),
            like(users.lastName, keyword)
          )
        );
      }

      if (warehouseId) conditions.push(eq(materialRequisitions.warehouseId, warehouseId));
      if (startDate) conditions.push(gte(materialRequisitions.createdAt, new Date(startDate)));
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        conditions.push(lte(materialRequisitions.createdAt, end));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const results = await db.select({
        id: materialRequisitions.id,
        mrfNumber: materialRequisitions.mrfNumber,
        warehouseId: materialRequisitions.warehouseId,
        requesterId: materialRequisitions.requesterId,
        type: materialRequisitions.type,
        status: materialRequisitions.status,
        createdAt: materialRequisitions.createdAt,
        destinationLocation: materialRequisitions.destinationLocation,
        referenceNumber: materialRequisitions.referenceNumber,
        referenceDate: materialRequisitions.referenceDate,
        debitAccountCode: materialRequisitions.debitAccountCode,
        creditAccountCode: materialRequisitions.creditAccountCode,
        notes: materialRequisitions.notes,
        jobId: materialRequisitions.jobId,
        branchId: materialRequisitions.branchId,
        warehouseName: warehouses.name,
        requesterName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        branchName: branches.name,
        totalItems: sql<number>`(select count(*) from mr_items where mr_id = ${materialRequisitions.id})`
      })
      .from(materialRequisitions)
      .leftJoin(users, eq(materialRequisitions.requesterId, users.id))
      .leftJoin(warehouses, eq(materialRequisitions.warehouseId, warehouses.id))
      .leftJoin(branches, eq(materialRequisitions.branchId, branches.id))
      .where(whereClause)
      .orderBy(desc(materialRequisitions.createdAt))
      .limit(limit)
      .offset(offset);

      // Re-map to match frontend expectation (items property)
      const data = results.map(row => ({
        ...row,
        mrDate: row.createdAt, // Frontend uses mrDate
        warehouse: { name: row.warehouseName },
        items: Array(Number(row.totalItems || 0)).fill({}) // Dummy items array just for length
      }));

      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(materialRequisitions)
        .leftJoin(users, eq(materialRequisitions.requesterId, users.id))
        .where(whereClause);
      
      const total = Number(totalResult[0]?.count || 0);

      return success(res, {
        data,
        meta: { total, page, limit }
      });
    } catch (err: any) {
      console.error('MR Index Error:', err);
      return error(res, err.message);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { 
        warehouseId, jobId, type, notes, items, 
        branchId, destinationLocation, referenceNumber, referenceDate, 
        debitAccountCode, creditAccountCode 
      } = req.body;
      const userId = (req as any).user?.id;

      // 1. Generate MRF Number
      const mrfNumber = await MaterialRequisitionController.generateMrfNumber();

      const result = await db.transaction(async (tx) => {
        // 2. Create Header
        const [insertedMr] = await tx.insert(materialRequisitions).values({
          mrfNumber,
          warehouseId,
          jobId,
          branchId,
          requesterId: userId,
          type: type || 'withdrawal',
          destinationLocation,
          referenceNumber,
          referenceDate: referenceDate ? new Date(referenceDate) : null,
          debitAccountCode: debitAccountCode || '6025',
          creditAccountCode: creditAccountCode || '1312',
          notes,
          status: 'pending'
        });

        const mrId = insertedMr.insertId;

        // 3. Create Items
        if (items && items.length > 0) {
          const itemValues = items.map((item: any) => ({
            mrId,
            materialId: parseInt(item.materialId),
            requestedQty: item.requestedQty,
            remark: item.remark
          }));
          await tx.insert(mrItems).values(itemValues);
        }

        return mrId;
      });

      // Standard query for full data (consistent with show)
      const [mr] = await db.select({
        id: materialRequisitions.id,
        mrfNumber: materialRequisitions.mrfNumber,
        warehouseId: materialRequisitions.warehouseId,
        requesterId: materialRequisitions.requesterId,
        jobId: materialRequisitions.jobId,
        type: materialRequisitions.type,
        destinationLocation: materialRequisitions.destinationLocation,
        referenceNumber: materialRequisitions.referenceNumber,
        referenceDate: materialRequisitions.referenceDate,
        debitAccountCode: materialRequisitions.debitAccountCode,
        creditAccountCode: materialRequisitions.creditAccountCode,
        notes: materialRequisitions.notes,
        status: materialRequisitions.status,
        createdAt: materialRequisitions.createdAt,
        branchId: materialRequisitions.branchId,
        warehouseName: warehouses.name,
        requesterName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        branchName: branches.name
      })
      .from(materialRequisitions)
      .leftJoin(warehouses, eq(materialRequisitions.warehouseId, warehouses.id))
      .leftJoin(users, eq(materialRequisitions.requesterId, users.id))
      .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .leftJoin(branches, eq(materialRequisitions.branchId, branches.id))
      .where(eq(materialRequisitions.id, result))
      .limit(1);

      const mrItemsData = await db.select({
        id: mrItems.id,
        materialId: mrItems.materialId,
        requestedQty: mrItems.requestedQty,
        remark: mrItems.remark,
        material: materials,
        unit: units
      })
      .from(mrItems)
      .leftJoin(materials, eq(mrItems.materialId, materials.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(eq(mrItems.mrId, result));

      const itemsWithPrice = mrItemsData.map(item => ({
        ...item,
        material: {
          ...item.material,
          unit: item.unit
        },
        price: Number((item.material as any)?.avgCost || 0),
        total: Number((item.material as any)?.avgCost || 0) * Number(item.requestedQty)
      }));

      const fullData = { ...mr, items: itemsWithPrice };

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'material_requisitions',
        recordId: result,
        newValues: fullData,
        description: `ສ້າງໃບສະເໜີເບີກໃໝ່: ${mr?.mrfNumber}`
      });

      return created(res, fullData, 'ບັນທຶກໃບສະເໜີເບີກສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { 
        warehouseId, jobId, type, notes, items, 
        branchId, destinationLocation, referenceNumber, referenceDate, 
        debitAccountCode, creditAccountCode 
      } = req.body;

      const [mr] = await db.select().from(materialRequisitions).where(eq(materialRequisitions.id, id)).limit(1);
      if (!mr) return notFound(res);
      if (mr.status !== 'pending') return error(res, 'ສາມາດແກ້ໄຂໄດ້ສະເພາະໃບສະເໜີທີ່ຍັງລໍຖ້າອະນຸມັດເທົ່ານັ້ນ', 400);

      await db.transaction(async (tx) => {
        // 1. Update Header
        await tx.update(materialRequisitions).set({
          warehouseId,
          jobId,
          branchId,
          type: type || 'withdrawal',
          destinationLocation,
          referenceNumber,
          referenceDate: referenceDate ? new Date(referenceDate) : null,
          debitAccountCode,
          creditAccountCode,
          notes,
          updatedAt: new Date()
        }).where(eq(materialRequisitions.id, id));

        // 2. Refresh Items (Delete and Re-insert)
        await tx.delete(mrItems).where(eq(mrItems.mrId, id));
        
        if (items && items.length > 0) {
          const itemValues = items.map((item: any) => ({
            mrId: id,
            materialId: parseInt(item.materialId),
            requestedQty: item.requestedQty,
            remark: item.remark
          }));
          await tx.insert(mrItems).values(itemValues);
        }
      });

      // Standard query for full data (consistent with show)
      const [mrUpdated] = await db.select({
        id: materialRequisitions.id,
        mrfNumber: materialRequisitions.mrfNumber,
        warehouseId: materialRequisitions.warehouseId,
        requesterId: materialRequisitions.requesterId,
        jobId: materialRequisitions.jobId,
        type: materialRequisitions.type,
        destinationLocation: materialRequisitions.destinationLocation,
        referenceNumber: materialRequisitions.referenceNumber,
        referenceDate: materialRequisitions.referenceDate,
        debitAccountCode: materialRequisitions.debitAccountCode,
        creditAccountCode: materialRequisitions.creditAccountCode,
        notes: materialRequisitions.notes,
        status: materialRequisitions.status,
        createdAt: materialRequisitions.createdAt,
        branchId: materialRequisitions.branchId,
        warehouseName: warehouses.name,
        requesterName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        branchName: branches.name
      })
      .from(materialRequisitions)
      .leftJoin(warehouses, eq(materialRequisitions.warehouseId, warehouses.id))
      .leftJoin(users, eq(materialRequisitions.requesterId, users.id))
      .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .leftJoin(branches, eq(materialRequisitions.branchId, branches.id))
      .where(eq(materialRequisitions.id, id))
      .limit(1);

      const mrItemsData = await db.select({
        id: mrItems.id,
        materialId: mrItems.materialId,
        requestedQty: mrItems.requestedQty,
        remark: mrItems.remark,
        material: materials,
        unit: units
      })
      .from(mrItems)
      .leftJoin(materials, eq(mrItems.materialId, materials.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(eq(mrItems.mrId, id));

      const itemsWithPrice = mrItemsData.map(item => ({
        ...item,
        material: {
          ...item.material,
          unit: item.unit
        },
        price: Number((item.material as any)?.avgCost || 0),
        total: Number((item.material as any)?.avgCost || 0) * Number(item.requestedQty)
      }));

      const fullDataUpdated = { ...mrUpdated, items: itemsWithPrice };

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'material_requisitions',
        recordId: id,
        oldValues: mr, // We need old items too if we want full history
        newValues: fullDataUpdated,
        description: `ແກ້ໄຂໃບສະເໜີເບີກ: ${mrUpdated?.mrfNumber}`
      });

      return success(res, fullDataUpdated, 'ແກ້ໄຂໃບສະເໜີເບີກສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      const [mr] = await db.select({
        id: materialRequisitions.id,
        mrfNumber: materialRequisitions.mrfNumber,
        warehouseId: materialRequisitions.warehouseId,
        requesterId: materialRequisitions.requesterId,
        jobId: materialRequisitions.jobId,
        type: materialRequisitions.type,
        destinationLocation: materialRequisitions.destinationLocation,
        referenceNumber: materialRequisitions.referenceNumber,
        referenceDate: materialRequisitions.referenceDate,
        debitAccountCode: materialRequisitions.debitAccountCode,
        creditAccountCode: materialRequisitions.creditAccountCode,
        notes: materialRequisitions.notes,
        status: materialRequisitions.status,
        createdAt: materialRequisitions.createdAt,
        branchId: materialRequisitions.branchId,
        warehouseName: warehouses.name,
        requesterName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        branchName: branches.name
      })
      .from(materialRequisitions)
      .leftJoin(warehouses, eq(materialRequisitions.warehouseId, warehouses.id))
      .leftJoin(users, eq(materialRequisitions.requesterId, users.id))
      .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .leftJoin(branches, eq(materialRequisitions.branchId, branches.id))
      .where(eq(materialRequisitions.id, id))
      .limit(1);

      if (!mr) return notFound(res, 'ບໍ່ພົບຂໍ້ມູນ');

      const mrItemsData = await db.select({
        id: mrItems.id,
        materialId: mrItems.materialId,
        requestedQty: mrItems.requestedQty,
        remark: mrItems.remark,
        material: materials,
        unit: units
      })
      .from(mrItems)
      .leftJoin(materials, eq(mrItems.materialId, materials.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(eq(mrItems.mrId, id));

      const itemsWithPrice = mrItemsData.map(item => ({
        ...item,
        material: {
          ...item.material,
          unit: item.unit
        },
        price: Number((item.material as any)?.avgCost || 0),
        total: Number((item.material as any)?.avgCost || 0) * Number(item.requestedQty)
      }));

      return success(res, { ...mr, items: itemsWithPrice });
    } catch (err: any) {
      console.error('MR Show Error:', err);
      return error(res, err.message);
    }
  }

  static async approve(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const [mr] = await db.select().from(materialRequisitions).where(eq(materialRequisitions.id, id)).limit(1);
      if (!mr) return notFound(res);
      if (mr.status !== 'pending') return error(res, 'ໃບສະເໜີເບີກນີ້ບໍ່ໄດ້ຢູ່ໃນສະຖານະທີ່ສາມາດອະນຸມັດໄດ້', 400);

      await db.update(materialRequisitions).set({ status: 'approved' }).where(eq(materialRequisitions.id, id));

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'material_requisitions',
        recordId: id,
        newValues: { status: 'approved' },
        description: `ອະນຸມັດໃບສະເໜີເບີກ: ${mr?.mrfNumber}`
      });

      return success(res, null, 'ອະນຸມັດໃບສະເໜີເບີກສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async reject(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { reason } = req.body;
      const [mr] = await db.select().from(materialRequisitions).where(eq(materialRequisitions.id, id)).limit(1);
      if (!mr) return notFound(res);
      if (mr.status !== 'pending') return error(res, 'ໃບສະເໜີເບີກນີ້ບໍ່ໄດ້ຢູ່ໃນສະຖານະທີ່ສາມາດປະຕິເສດໄດ້', 400);

      await db.update(materialRequisitions).set({ 
        status: 'rejected',
        notes: reason
      }).where(eq(materialRequisitions.id, id));
      
      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'material_requisitions',
        recordId: id,
        newValues: { status: 'rejected', reason },
        description: `ປະຕິເສດໃບສະເໜີເບີກ: ${mr?.mrfNumber}`
      });

      return success(res, null, 'ປະຕິເສດໃບສະເໜີເບີກສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const [mr] = await db.select().from(materialRequisitions).where(eq(materialRequisitions.id, id)).limit(1);
      if (!mr) return notFound(res);
      if (mr.status !== 'pending') return error(res, 'ສາມາດລຶບໄດ້ສະເພາະໃບສະເໜີທີ່ຍັງລໍຖ້າອະນຸມັດເທົ່ານັ້ນ', 400);

      await db.transaction(async (tx) => {
        await tx.delete(mrItems).where(eq(mrItems.mrId, id));
        await tx.delete(materialRequisitions).where(eq(materialRequisitions.id, id));
      });

      // Log the action
      await AuditService.log(req, {
        action: 'delete',
        tableName: 'material_requisitions',
        recordId: id,
        oldValues: mr,
        description: `ລຶບໃບສະເໜີເບີກ: ${mr?.mrfNumber}`
      });

      return success(res, null, 'ລຶບໃບສະເໜີເບີກສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async print(req: Request, res: Response) {
    // Placeholder for PDF generation logic
    return success(res, null, 'PDF Generation logic to be implemented');
  }

  private static async generateMrfNumber(): Promise<string> {
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const prefix = `MRF-${yearMonth}-`;
    const [lastDoc] = await db.select({ mrfNumber: materialRequisitions.mrfNumber })
      .from(materialRequisitions)
      .where(like(materialRequisitions.mrfNumber, `${prefix}%`))
      .orderBy(desc(materialRequisitions.mrfNumber))
      .limit(1);
    let nextNum = 1;
    if (lastDoc && lastDoc.mrfNumber) {
      nextNum = parseInt(lastDoc.mrfNumber.split('-').pop() || '0') + 1;
    }
    return `${prefix}${String(nextNum).padStart(4, '0')}`;
  }
}
