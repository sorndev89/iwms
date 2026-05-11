import { Router } from 'express';
import { db } from '../db';
import { settings } from '../db/schema';
import { eq } from 'drizzle-orm';
import { success, error } from '../utils/response';
import { SystemController } from '../controllers/settings/systemController';
import { authMiddleware } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Configure Multer for Logo Upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'public/uploads/logos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) return cb(null, true);
    cb(new Error('Only images are allowed (jpg, png, svg)'));
  }
});

import { AccountSettingController } from '../controllers/settings/accountSettingController';

router.use(authMiddleware);

// Company / System Settings
router.get('/company', checkPermission('system.view'), SystemController.getCompany);
router.post('/company', checkPermission('system.view'), SystemController.updateCompany);

router.post('/upload-logo', checkPermission('system.view'), upload.single('logo'), (req, res) => {
  if (!req.file) return error(res, 'No file uploaded');
  const filePath = `/uploads/logos/${req.file.filename}`;
  return success(res, { url: filePath }, 'Upload success');
});

// Generic Settings (Key-Value)
router.get('/system', checkPermission('system.view'), SystemController.getSettings);
router.post('/system', checkPermission('system.view'), SystemController.updateSettings);

import { AuditController } from '../controllers/settings/auditController';

// Accounting Mappings
router.get('/accounting', checkPermission('system.view'), AccountSettingController.index);
router.post('/accounting/bulk', checkPermission('system.view'), AccountSettingController.bulkUpdate);

// Audit Logs
router.get('/audit-logs', checkPermission('system.view'), AuditController.index);

export default router;
