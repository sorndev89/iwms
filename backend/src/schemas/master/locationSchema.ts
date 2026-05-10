import { z } from 'zod';

export const locationSchema = z.object({
  body: z.object({
    warehouse_id: z.number().int().positive('ກະລຸນາເລືອກສາງ'),
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ສະຖານທີ່ເກັບຮັກສາ').max(100, 'ຊື່ບໍ່ຄວນເກີນ 100 ຕົວອັກສອນ'),
    
    code: z.string().max(50, 'ລະຫັດບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
  }),
});
