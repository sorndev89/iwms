import { Request, Response } from 'express';
import { db } from '../../db';
import { users, roles, warehouses, inventoryTransactions, inventoryAdjustments, purchaseOrders, goodsReceiptNotes, materialRequisitions, goodsIssueNotes, salesOrders, cycleCounts } from '../../db/schema';
import { eq, like, or, and, sql, desc, asc, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { AuditService } from '../../utils/audit';
import bcrypt from 'bcryptjs';

export class UserController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;
      const roleId = (req.query.roleId || req.query.role_id) as string;
      const warehouseId = (req.query.warehouseId || req.query.warehouse_id) as string;

      const conditions: any[] = [];
      conditions.push(isNull(users.deletedAt));

      if (search) {
        conditions.push(
          or(
            like(users.username, `%${search}%`),
            like(users.firstName, `%${search}%`),
            like(users.lastName, `%${search}%`),
            like(users.email, `%${search}%`),
            like(users.phoneNumber, `%${search}%`)
          )
        );
      }
      if (roleId) conditions.push(eq(users.roleId, Number(roleId)));
      if (warehouseId) conditions.push(eq(users.warehouseId, Number(warehouseId)));

      const where = and(...conditions);

      const sortMapping: any = {
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        first_name: users.firstName,
        lastName: users.lastName,
        last_name: users.lastName,
        email: users.email,
        status: users.status,
        roleName: roles.name,
        role_name: roles.name,
        warehouseName: warehouses.name,
        warehouse_name: warehouses.name,
      };

      const orderBy = sortMapping[sortBy] 
        ? (sortDirection === 'desc' ? desc(sortMapping[sortBy]) : asc(sortMapping[sortBy]))
        : desc(users.createdAt);

      const query = db.select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        phoneNumber: users.phoneNumber,
        gender: users.gender,
        status: users.status,
        roleId: users.roleId,
        warehouseId: users.warehouseId,
        createdAt: users.createdAt,
        roleName: roles.name,
        warehouseName: warehouses.name,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(warehouses, eq(users.warehouseId, warehouses.id))
      .where(where)
      .orderBy(orderBy)
      .limit(perPage)
      .offset(offset);

      const items = await query;
      const totalRes = await db.select({ total: sql<number>`count(*)` }).from(users).where(where);
      const total = totalRes[0]?.total || 0;

      return paginated(res, items, Number(total), page, perPage);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { username, password, ...rest } = req.body;

      // Check duplicate
      const [existing] = await db.select().from(users).where(eq(users.username, username)).limit(1);
      if (existing) return error(res, 'Username ນີ້ມີໃນລະບົບແລ້ວ', 409);

      const hashedPassword = await bcrypt.hash(password || '12345678', 10);

      const [result] = await db.insert(users).values({
        ...rest,
        username,
        password: hashedPassword,
      });

      const newUserId = result.insertId;

      // Log the action
      const { password: _, ...logValues } = req.body;
      await AuditService.log(req, {
        action: 'create',
        tableName: 'users',
        recordId: newUserId,
        newValues: logValues,
        description: `ສ້າງຜູ້ໃຊ້ໃໝ່: ${username}`
      });

      return created(res, { id: newUserId }, 'ສ້າງຜູ້ໃຊ້ໃໝ່ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const [user] = await db.select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        phoneNumber: users.phoneNumber,
        gender: users.gender,
        status: users.status,
        roleId: users.roleId,
        warehouseId: users.warehouseId,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

      if (!user) return notFound(res);
      return success(res, user);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { password, ...rest } = req.body;

      // Get old values
      const [oldUser] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      const { password: oldPass, ...oldValues } = oldUser || {};

      const updateData: any = { ...rest, updatedAt: sql`NOW()` };
      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      const [result] = await db.update(users).set(updateData).where(eq(users.id, id));
      if (result.affectedRows === 0) return notFound(res);

      // Get new values
      const [newUser] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      const { password: newPass, ...newValues } = newUser || {};

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'users',
        recordId: id,
        oldValues,
        newValues,
        description: `ອັບເດດຂໍ້ມູນຜູ້ໃຊ້: ${newUser?.username}`
      });

      return success(res, null, 'ອັບເດດຂໍ້ມູນຜູ້ໃຊ້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [txCount, adjCount, poCount, grnCount, mrCount, ginCount, soCount, cycleCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.userId, id)),
        db.select({ count: sql<number>`count(*)` }).from(inventoryAdjustments).where(eq(inventoryAdjustments.userId, id)),
        db.select({ count: sql<number>`count(*)` }).from(purchaseOrders).where(eq(purchaseOrders.userId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsReceiptNotes).where(eq(goodsReceiptNotes.receivedBy, id)),
        db.select({ count: sql<number>`count(*)` }).from(materialRequisitions).where(eq(materialRequisitions.requesterId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsIssueNotes).where(eq(goodsIssueNotes.issuedById, id)),
        db.select({ count: sql<number>`count(*)` }).from(salesOrders).where(eq(salesOrders.userId, id)),
        db.select({ count: sql<number>`count(*)` }).from(cycleCounts).where(eq(cycleCounts.userId, id)),
      ]);
      
      const refs = {
        transactions: Number(txCount[0]?.count || 0),
        adjustments: Number(adjCount[0]?.count || 0),
        purchaseOrders: Number(poCount[0]?.count || 0),
        receipts: Number(grnCount[0]?.count || 0),
        requisitions: Number(mrCount[0]?.count || 0),
        issues: Number(ginCount[0]?.count || 0),
        salesOrders: Number(soCount[0]?.count || 0),
        cycleCounts: Number(cycleCount[0]?.count || 0),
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
          await db.update(users).set({ deletedAt: sql`NOW()` }).where(eq(users.id, id));
          return success(res, null, 'ປິດການໃຊ້ງານຜູ້ໃຊ້ສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await db.delete(users).where(eq(users.id, id));
          return success(res, null, 'ລຶບຜູ້ໃຊ້ສຳເລັດ');
        }
      }

      if (force) {
        await db.delete(users).where(eq(users.id, id));
        return success(res, null, 'ລຶບຜູ້ໃຊ້ສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ຜູ້ໃຊ້ນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      // Log the action (Before deleting)
      await AuditService.log(req, {
        action: 'delete',
        tableName: 'users',
        recordId: id,
        oldValues: { username: (req as any).user_to_delete?.username }, // We need to fetch this or pass it
        description: `ລຶບຜູ້ໃຊ້ (ID: ${id})`
      });

      await db.delete(users).where(eq(users.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy user error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, err.message);
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(users).set({ deletedAt: sql`NOW()` }).where(eq(users.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານຜູ້ໃຊ້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
