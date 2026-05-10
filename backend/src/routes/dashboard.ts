import { Router } from 'express';
import { DashboardController } from '../controllers/dashboardController';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = Router();

router.use(authMiddleware);

router.get('/metrics', checkPermission('dashboard.view'), DashboardController.metrics);
router.get('/recent-transactions', checkPermission('dashboard.view'), DashboardController.recentTransactions);
router.get('/low-stock-items', checkPermission('dashboard.view'), DashboardController.lowStockItems);
router.get('/top-moving-materials', checkPermission('dashboard.view'), DashboardController.topMovingMaterials);
router.get('/monthly-activity', checkPermission('dashboard.view'), DashboardController.monthlyActivity);
router.get('/top-high-value-items', checkPermission('dashboard.valuation'), DashboardController.topHighValueItems);
router.get('/nearing-expiry-items', checkPermission('dashboard.view'), DashboardController.nearingExpiryItems);

export default router;
