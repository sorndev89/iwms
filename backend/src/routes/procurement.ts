import { Router } from 'express';
import { PurchaseOrderController } from '../controllers/procurement/purchaseOrderController';
import { GoodsReceiptNoteController } from '../controllers/procurement/goodsReceiptNoteController';
import { validate } from '../middleware/validate';
import { purchaseOrderSchema } from '../schemas/procurement/purchaseOrderSchema';
import { goodsReceiptNoteSchema } from '../schemas/procurement/goodsReceiptNoteSchema';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = Router();

// All procurement routes require authentication
router.use(authMiddleware);

// Purchase Orders
router.get('/purchase-orders', checkPermission('procurement.view'), PurchaseOrderController.index);
router.post('/purchase-orders', checkPermission('procurement.create'), validate(purchaseOrderSchema), PurchaseOrderController.store);
router.get('/purchase-orders/:id', checkPermission('procurement.view'), PurchaseOrderController.show);
router.put('/purchase-orders/:id', checkPermission('procurement.edit'), validate(purchaseOrderSchema), PurchaseOrderController.update);
router.delete('/purchase-orders/:id', checkPermission('procurement.delete'), PurchaseOrderController.destroy);
router.put('/purchase-orders/:id/approve', checkPermission('procurement.approve'), PurchaseOrderController.approve);
router.put('/purchase-orders/:id/reject', checkPermission('procurement.approve'), PurchaseOrderController.reject);
router.put('/purchase-orders/:id/cancel', checkPermission('procurement.edit'), PurchaseOrderController.cancel);

// Goods Receipt (GRN)
router.get('/receipts', checkPermission('receipts.view'), GoodsReceiptNoteController.index);
router.post('/receipts', checkPermission('receipts.create'), validate(goodsReceiptNoteSchema), GoodsReceiptNoteController.store);
router.get('/receipts/:id', checkPermission('receipts.view'), GoodsReceiptNoteController.show);
router.put('/receipts/:id', checkPermission('receipts.edit'), validate(goodsReceiptNoteSchema), GoodsReceiptNoteController.update);
router.delete('/receipts/:id', checkPermission('receipts.delete'), GoodsReceiptNoteController.destroy);

export default router;
