import { Router } from 'express';
import { SalesOrderController } from '../controllers/sales/salesOrderController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// All sales routes require authentication
router.use(authMiddleware);

router.get('/orders', SalesOrderController.index);
router.post('/orders', SalesOrderController.store);
router.get('/orders/:id', SalesOrderController.show);
router.put('/orders/:id', SalesOrderController.update);
router.delete('/orders/:id', SalesOrderController.destroy);

export default router;
