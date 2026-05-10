import { z } from 'zod';

export const goodsIssueNoteSchema = z.object({
  body: z.object({
    mrId: z.number().int().positive('ກະລຸນາເລືອກໃບສະເໜີເບີກ'),
    warehouseId: z.number().int().positive('ກະລຸນາເລືອກສາງ'),
    issueDate: z.string().min(1, 'ກະລຸນາເລືອກວັນທີເບີກຈ່າຍ'),
    status: z.enum(['pending', 'issued', 'partial', 'cancelled']).default('issued'),
    items: z.array(z.object({
      materialId: z.number().int().positive(),
      issuedQuantity: z.number().positive('ຈຳນວນເບີກຕ້ອງຫຼາຍກວ່າ 0'),
      locationId: z.number().int().positive().optional(),
    })).min(1, 'ກະລຸນາເພີ່ມຢ່າງໜ້ອຍ 1 ລາຍການ'),
  }),
});
