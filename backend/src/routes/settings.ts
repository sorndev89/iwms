import { Router } from 'express';
import { db } from '../db';
import { settings } from '../db/schema';
import { eq } from 'drizzle-orm';
import { success, error } from '../utils/response';
import { SystemController } from '../controllers/settings/systemController';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = Router();

router.use(authMiddleware);

// Company / System Settings
router.get('/company', checkPermission('system.view'), SystemController.getSettings);
router.post('/company', checkPermission('system.view'), SystemController.updateSettings);

// Generic Settings (Key-Value)
router.get('/system', checkPermission('system.view'), async (req, res) => {
  try {
    const all = await db.select().from(settings);
    const mapped = all.reduce((acc: any, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    return success(res, mapped);
  } catch (err) { return error(res); }
});

router.post('/system', checkPermission('system.view'), async (req, res) => {
  try {
    const data = req.body;
    for (const [key, value] of Object.entries(data)) {
      const existing = await db.query.settings.findFirst({ where: eq(settings.key, key) });
      if (existing) {
        await db.update(settings).set({ value: String(value) }).where(eq(settings.key, key));
      } else {
        await db.insert(settings).values({ key, value: String(value) });
      }
    }
    return success(res, null, 'Settings saved');
  } catch (err) { return error(res); }
});

export default router;
