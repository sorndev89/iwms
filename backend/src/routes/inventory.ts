import { Router } from 'express';
import { InventoryController } from '../controllers/inventory/inventoryController';
import { AdjustmentController } from '../controllers/inventory/adjustmentController';
import { CycleCountController } from '../controllers/inventory/cycleCountController';
import { StockTransferController } from '../controllers/inventory/stockTransferController';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = Router();

router.use(authMiddleware);

// Inventory Stock
router.get('/stock', checkPermission('inventory.view'), InventoryController.getStock);
router.get('/summary', checkPermission('inventory.view'), InventoryController.getSummary);
router.get('/transactions', checkPermission('inventory.transactions'), InventoryController.getTransactions);

// Adjustments
router.get('/adjustments', checkPermission('adjustments.view'), AdjustmentController.index);
router.post('/adjustments', checkPermission('adjustments.create'), AdjustmentController.store);
router.get('/adjustments/:id', checkPermission('adjustments.view'), AdjustmentController.show);
router.delete('/adjustments/:id', checkPermission('adjustments.delete'), AdjustmentController.destroy);

// Cycle Counts
router.get('/cycle-counts', checkPermission('cycle_counts.view'), CycleCountController.index);
router.post('/cycle-counts', checkPermission('cycle_counts.create'), CycleCountController.store);
router.get('/cycle-counts/:id', checkPermission('cycle_counts.view'), CycleCountController.show);
router.put('/cycle-counts/:id', checkPermission('cycle_counts.edit'), CycleCountController.update);
router.post('/cycle-counts/:id/items', checkPermission('cycle_counts.edit'), CycleCountController.addItems);
router.put('/cycle-counts/:id/finalize', checkPermission('cycle_counts.finalize'), CycleCountController.finalize);

// Stock Transfers
router.get('/transfers', checkPermission('inventory.view'), StockTransferController.index);
router.post('/transfers', checkPermission('inventory.view'), StockTransferController.store);
router.get('/transfers/:id', checkPermission('inventory.view'), StockTransferController.show);
router.delete('/transfers/:id', checkPermission('inventory.view'), StockTransferController.destroy);

export default router;
