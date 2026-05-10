import { z } from 'zod';

export const roleSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ສິດການໃຊ້ງານ'),
    permissions: z.array(z.string()).optional().default([]),
  }),
});
