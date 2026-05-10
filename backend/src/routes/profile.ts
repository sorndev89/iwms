import { Router } from 'express';
import { ProfileController } from '../controllers/profileController';
import { validate } from '../middleware/validate';
import { updateProfileSchema } from '../schemas/master/userSchema';

const router = Router();

router.get('/', ProfileController.show);
router.put('/', validate(updateProfileSchema), ProfileController.update);

export default router;
