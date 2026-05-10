import { z } from 'zod';

export const categorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ໝວດໝູ່').max(100, 'ຊື່ໝວດໝູ່ບໍ່ຄວນເກີນ 100 ຕົວອັກສອນ'),
    
    account_id: z.number().nullable().optional().or(z.string().transform(v => v ? Number(v) : null)),
  }),
});
