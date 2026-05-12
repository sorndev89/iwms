import { Router } from 'express';
import authRoutes from './auth';
import masterRoutes from './master';
import settingRoutes from './settings';
import procurementRoutes from './procurement';
import issuanceRoutes from './issuance';
import inventoryRoutes from './inventory';
import salesRoutes from './sales';
import dashboardRoutes from './dashboard';
import reportRoutes from './reports';
import searchRoutes from './search';
import profileRoutes from './profile';
import notificationRoutes from './notifications';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Public Routes
router.use('/auth', authRoutes);

// Protected Routes
router.use(authMiddleware);

// Core Modules
router.use('/search', searchRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationRoutes);
router.use('/', masterRoutes);
router.use('/settings', settingRoutes);
router.use('/procurement', procurementRoutes);
router.use('/issuance', issuanceRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/sales', salesRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);

export default router;
