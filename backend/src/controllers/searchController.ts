import { Request, Response } from 'express';
import { db } from '../db';
import { materials, purchaseOrders, goodsReceiptNotes, materialRequisitions, goodsIssueNotes, suppliers, customers, branches } from '../db/schema';
import { like, or, sql } from 'drizzle-orm';
import { success, error } from '../utils/response';

export class SearchController {
  static async globalSearch(req: Request, res: Response) {
    try {
      const q = req.query.q as string;
      if (!q || q.length < 2) return success(res, []);

      const limit = 5;

      // 1. Materials
      const materialsRes = await db.select({
        id: materials.id,
        title: sql<string>`concat(IFNULL(${materials.nameLa}, 'ບໍ່ມີຊື່'), ' (', IFNULL(${materials.barcode}, '-'), ')')`,
        searchKey: sql<string>`IFNULL(${materials.nameLa}, '')`,
        type: sql<string>`'ວັດສະດຸ'`,
        url: sql<string>`'/master-data/materials'`
      })
      .from(materials)
      .where(or(
        like(materials.nameLa, `%${q}%`),
        like(materials.nameEn, `%${q}%`),
        like(materials.barcode, `%${q}%`)
      ))
      .limit(limit);

      // 2. Suppliers
      const suppliersRes = await db.select({
        id: suppliers.id,
        title: sql<string>`IFNULL(${suppliers.name}, 'ບໍ່ມີຊື່')`,
        searchKey: sql<string>`IFNULL(${suppliers.name}, '')`,
        type: sql<string>`'ຜູ້ສະໜອງ'`,
        url: sql<string>`'/master-data/suppliers'`
      })
      .from(suppliers)
      .where(or(
        like(suppliers.name, `%${q}%`),
        like(suppliers.contactPerson, `%${q}%`),
        like(suppliers.phone, `%${q}%`)
      ))
      .limit(limit);

      // 3. Customers
      const customersRes = await db.select({
        id: customers.id,
        title: sql<string>`IFNULL(${customers.name}, 'ບໍ່ມີຊື່')`,
        searchKey: sql<string>`IFNULL(${customers.name}, '')`,
        type: sql<string>`'ລູກຄ້າ'`,
        url: sql<string>`'/master-data/customers'`
      })
      .from(customers)
      .where(or(
        like(customers.name, `%${q}%`),
        like(customers.contactPerson, `%${q}%`),
        like(customers.phone, `%${q}%`)
      ))
      .limit(limit);

      // 4. Branches
      const branchesRes = await db.select({
        id: branches.id,
        title: sql<string>`concat(IFNULL(${branches.name}, 'ບໍ່ມີຊື່'), ' (', IFNULL(${branches.code}, '-'), ')')`,
        searchKey: sql<string>`IFNULL(${branches.name}, '')`,
        type: sql<string>`'ສາຂາ'`,
        url: sql<string>`'/master-data/branches'`
      })
      .from(branches)
      .where(or(
        like(branches.name, `%${q}%`),
        like(branches.code, `%${q}%`)
      ))
      .limit(limit);

      // 5. POs
      const posRes = await db.select({
        id: purchaseOrders.id,
        title: sql<string>`concat('PO: ', IFNULL(${purchaseOrders.poNumber}, 'N/A'))`,
        searchKey: sql<string>`IFNULL(${purchaseOrders.poNumber}, '')`,
        type: sql<string>`'ໃບສັ່ງຊື້ (PO)'`,
        url: sql<string>`'/procurement/purchase-orders'`
      })
      .from(purchaseOrders)
      .where(like(purchaseOrders.poNumber, `%${q}%`))
      .limit(limit);

      // 6. GRNs
      const grnsRes = await db.select({
        id: goodsReceiptNotes.id,
        title: sql<string>`concat('GRN: ', IFNULL(${goodsReceiptNotes.grnNumber}, 'N/A'))`,
        searchKey: sql<string>`IFNULL(${goodsReceiptNotes.grnNumber}, '')`,
        type: sql<string>`'ໃບຮັບເຄື່ອງ (GRN)'`,
        url: sql<string>`'/procurement/receipts'`
      })
      .from(goodsReceiptNotes)
      .where(like(goodsReceiptNotes.grnNumber, `%${q}%`))
      .limit(limit);

      // 7. MRs
      const mrsRes = await db.select({
        id: materialRequisitions.id,
        title: sql<string>`concat('MR: ', IFNULL(${materialRequisitions.mrfNumber}, 'N/A'))`,
        searchKey: sql<string>`IFNULL(${materialRequisitions.mrfNumber}, '')`,
        type: sql<string>`'ໃບຮ້ອງຂໍ (MR)'`,
        url: sql<string>`'/issuance/requisitions'`
      })
      .from(materialRequisitions)
      .where(like(materialRequisitions.mrfNumber, `%${q}%`))
      .limit(limit);

      // 8. GINs
      const ginsRes = await db.select({
        id: goodsIssueNotes.id,
        title: sql<string>`concat('GIN: ', IFNULL(${goodsIssueNotes.ginNumber}, 'N/A'))`,
        searchKey: sql<string>`IFNULL(${goodsIssueNotes.ginNumber}, '')`,
        type: sql<string>`'ໃບເບີກເຄື່ອງ (GIN)'`,
        url: sql<string>`'/issuance/issues'`
      })
      .from(goodsIssueNotes)
      .where(like(goodsIssueNotes.ginNumber, `%${q}%`))
      .limit(limit);

      const results = [
        ...materialsRes,
        ...suppliersRes,
        ...customersRes,
        ...branchesRes,
        ...posRes,
        ...grnsRes,
        ...mrsRes,
        ...ginsRes
      ];

      return success(res, results);
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
