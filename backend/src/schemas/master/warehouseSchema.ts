import { z } from 'zod';

export const warehouseSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ສາງ').max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ'),
    
    code: z.string().min(1, 'ກະລຸນາປ້ອນລະຫັດສາງ').max(50, 'ລະຫັດບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ'),
    
    location: z.string().max(255, 'ທີ່ຕັ້ງບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    
    is_active: z.boolean().optional().default(true),
  }),
});
