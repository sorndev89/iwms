import { z } from 'zod';

export const branchSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ຊື່ສາຂາແມ່ນຈຳເປັນ'),
    code: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    isActive: z.boolean().optional().default(true),
  }),
});
