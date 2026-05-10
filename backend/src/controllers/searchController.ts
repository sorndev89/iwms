import { Request, Response } from 'express';
import { db } from '../db';
import { materials, purchaseOrders, goodsReceiptNotes, materialRequisitions } from '../db/schema';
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
        title: sql<string>`concat(${materials.nameLa}, ' (', ${materials.barcode}, ')')`,
        type: sql<string>`'Materials'`,
        url: sql<string>`concat('/master-data/materials?search=', ${materials.barcode})`
      })
      .from(materials)
      .where(or(
        like(materials.nameLa, `%${q}%`),
        like(materials.nameEn, `%${q}%`),
        like(materials.barcode, `%${q}%`)
      ))
      .limit(limit);

      // 2. POs
      const posRes = await db.select({
        id: purchaseOrders.id,
        title: sql<string>`concat('PO: ', ${purchaseOrders.poNumber})`,
        type: sql<string>`'Purchase Orders'`,
        url: sql<string>`concat('/procurement/purchase-orders/', ${purchaseOrders.id})`
      })
      .from(purchaseOrders)
      .where(like(purchaseOrders.poNumber, `%${q}%`))
      .limit(limit);

      // 3. GRNs
      const grnsRes = await db.select({
        id: goodsReceiptNotes.id,
        title: sql<string>`concat('GRN: ', ${goodsReceiptNotes.grnNumber})`,
        type: sql<string>`'Goods Receipts'`,
        url: sql<string>`concat('/procurement/receipts/', ${goodsReceiptNotes.id})`
      })
      .from(goodsReceiptNotes)
      .where(like(goodsReceiptNotes.grnNumber, `%${q}%`))
      .limit(limit);

      // 4. MRs
      const mrsRes = await db.select({
        id: materialRequisitions.id,
        title: sql<string>`concat('MR: ', ${materialRequisitions.mrfNumber})`,
        type: sql<string>`'Requisitions'`,
        url: sql<string>`concat('/issuance/requisitions/', ${materialRequisitions.id})`
      })
      .from(materialRequisitions)
      .where(like(materialRequisitions.mrfNumber, `%${q}%`))
      .limit(limit);

      const results = [
        ...materialsRes,
        ...posRes,
        ...grnsRes,
        ...mrsRes
      ];

      return success(res, results);
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
