import { z } from 'zod';

export const materialSchema = z.object({
  body: z.object({
    // Standard names (camelCase)
    nameLa: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ພາສາລາວ').max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional(),
    nameEn: z.string().max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    categoryId: z.number().int().positive('ກະລຸນາເລືອກໝວດໝູ່').optional(),
    unitId: z.number().int().positive('ກະລຸນາເລືອກຫົວໜ່ວຍ').optional(),
    avgCost: z.number().or(z.string()).optional(),
    reorderPoint: z.number().int().nonnegative().optional(),
    requiresLotNumber: z.boolean().optional(),
    costingMethod: z.enum(['fifo', 'lifo', 'weighted_average', 'standard_costing']).optional(),
    trackExpiryDate: z.boolean().optional(),
    expiryDate: z.string().optional().nullable(),

    // Legacy names (snake_case)
    name_la: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ພາສາລາວ').max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional(),
    name_en: z.string().max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    category_id: z.number().int().positive('ກະລຸນາເລືອກໝວດໝູ່').optional(),
    unit_id: z.number().int().positive('ກະລຸນາເລືອກຫົວໜ່ວຍ').optional(),
    avg_cost: z.number().or(z.string()).optional(),
    reorder_point: z.number().int().nonnegative().optional(),
    requires_lot_number: z.boolean().optional(),
    costing_method: z.enum(['fifo', 'lifo', 'weighted_average', 'standard_costing']).optional(),
    track_expiry_date: z.boolean().optional(),
    expiry_date: z.string().optional().nullable(),

    // Shared names
    barcode: z.string().max(50, 'ບາໂຄດບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    image: z.string().optional().nullable(),
  }).refine(data => (data.nameLa || data.name_la), {
    message: 'ກະລຸນາປ້ອນຊື່ພາສາລາວ',
    path: ['name_la']
  }).refine(data => (data.categoryId || data.category_id), {
    message: 'ກະລຸນາເລືອກໝວດໝູ່',
    path: ['category_id']
  }).refine(data => (data.unitId || data.unit_id), {
    message: 'ກະລຸນາເລືອກຫົວໜ່ວຍ',
    path: ['unit_id']
  }),
});
