import { z } from 'zod';

export const unitSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ຫົວໜ່ວຍ').max(100, 'ຊື່ຫົວໜ່ວຍບໍ່ຄວນເກີນ 100 ຕົວອັກສອນ'),
    
    abbreviation: z.string().max(20, 'ຕົວຫຍໍ້ບໍ່ຄວນເກີນ 20 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
  }),
});
