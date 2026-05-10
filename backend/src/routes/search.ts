import { Router } from 'express';
import { SearchController } from '../controllers/searchController';

const router = Router();

router.get('/', SearchController.globalSearch);

export default router;
