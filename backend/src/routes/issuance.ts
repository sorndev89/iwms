import { Router } from 'express';
import { MaterialRequisitionController } from '../controllers/issuance/materialRequisitionController';
import { GoodsIssueNoteController } from '../controllers/issuance/goodsIssueNoteController';
import { validate } from '../middleware/validate';
import { materialRequisitionSchema } from '../schemas/issuance/materialRequisitionSchema';
import { goodsIssueNoteSchema } from '../schemas/issuance/goodsIssueNoteSchema';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = Router();

router.use(authMiddleware);

// Material Requisitions (MR)
router.get('/requisitions', checkPermission('requisitions.view'), MaterialRequisitionController.index);
router.post('/requisitions', checkPermission('requisitions.create'), validate(materialRequisitionSchema), MaterialRequisitionController.store);
router.get('/requisitions/:id', checkPermission('requisitions.view'), MaterialRequisitionController.show);
router.put('/requisitions/:id', checkPermission('requisitions.edit'), validate(materialRequisitionSchema), MaterialRequisitionController.update);
router.put('/requisitions/:id/approve', checkPermission('requisitions.approve'), MaterialRequisitionController.approve);
router.put('/requisitions/:id/reject', checkPermission('requisitions.approve'), MaterialRequisitionController.reject);
router.get('/requisitions/:id/print', checkPermission('requisitions.view'), MaterialRequisitionController.print);
router.delete('/requisitions/:id', checkPermission('requisitions.delete'), MaterialRequisitionController.destroy);

// Goods Issue (GIN)
router.get('/issues', checkPermission('issues.view'), GoodsIssueNoteController.index);
router.post('/issues', checkPermission('issues.create'), validate(goodsIssueNoteSchema), GoodsIssueNoteController.store);
router.get('/issues/:id', checkPermission('issues.view'), GoodsIssueNoteController.show);
router.put('/issues/:id', checkPermission('issues.edit'), validate(goodsIssueNoteSchema), GoodsIssueNoteController.update);
router.delete('/issues/:id', checkPermission('issues.delete'), GoodsIssueNoteController.destroy);

export default router;
