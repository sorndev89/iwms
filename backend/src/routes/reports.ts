import { Router } from 'express';
import { ReportController } from '../controllers/reportController';
import { authMiddleware } from '../middleware/auth';

import { checkPermission } from '../middleware/permission';

const router = Router();

router.use(authMiddleware);

router.get('/procurement/po-summary', checkPermission('reports.procurement'), ReportController.poSummary);
router.get('/procurement/grn-summary', checkPermission('reports.procurement'), ReportController.grnSummary);
router.get('/issuance/mr-summary', checkPermission('reports.issuance'), ReportController.mrSummary);
router.get('/inventory/valuation', checkPermission('reports.valuation'), ReportController.inventoryValuation);
router.get('/accounting/expense-summary', checkPermission('reports.accounting'), ReportController.expenseSummary);
router.get('/accounting/expense-transactions', checkPermission('reports.accounting'), ReportController.expenseTransactions);
router.get('/accounting/expense-matrix', checkPermission('reports.accounting'), ReportController.expenseMatrix);
router.get('/accounting/material-balance', checkPermission('reports.accounting'), ReportController.materialBalanceSummary);

router.get('/inventory/low-stock', checkPermission('reports.inventory'), ReportController.getLowStock);
router.get('/inventory/summary', checkPermission('reports.inventory'), ReportController.inventorySummary);
router.get('/audit/adjustments', checkPermission('reports.audit'), ReportController.adjustmentAuditReport);

export default router;
