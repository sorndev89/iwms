import { z } from 'zod';

export const materialRequisitionSchema = z.object({
  body: z.object({
    jobId: z.number().int().optional().nullable(),
    warehouseId: z.number().int().positive('ກະລຸນາເລືອກສາງສຳລັບການເບີກ'),
    mrfNumber: z.string().optional().nullable(),
    type: z.enum(['withdrawal', 'transfer']).default('withdrawal'),
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
      materialId: z.number().int().positive('ລາຍການວັດສະດຸບໍ່ຖືກຕ້ອງ'),
      requestedQty: z.number().positive('ຈຳນວນຕ້ອງຫຼາຍກວ່າ 0'),
      remark: z.string().optional().nullable(),
    })).min(1, 'ກະລຸນາເພີ່ມຢ່າງໜ້ອຍ 1 ລາຍການ'),
  }),
});
