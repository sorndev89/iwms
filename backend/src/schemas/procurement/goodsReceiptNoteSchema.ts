import { z } from 'zod';

export const goodsReceiptNoteSchema = z.object({
  body: z.object({
    poId: z.number().int().positive('ກະລຸນາເລືອກໃບສັ່ງຊື້'),
    warehouseId: z.number().int().positive('ກະລຸນາເລືອກສາງ'),
    receiptDate: z.string().min(1, 'ກະລຸນາເລືອກວັນທີຮັບເຄື່ອງ'),
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
      materialId: z.number().int().positive(),
      quantity: z.number().positive('ຈຳນວນຮັບຕ້ອງຫຼາຍກວ່າ 0'),
      unitId: z.number().int().positive(),
      locationId: z.number().int().positive('ກະລຸນາເລືອກສະຖານທີ່ເກັບມ້ຽນ'),
      lotNumber: z.string().optional().nullable(),
      expiryDate: z.string().optional().nullable(),
      remark: z.string().optional().nullable(),
    })).min(1, 'ກະລຸນາເພີ່ມຢ່າງໜ້ອຍ 1 ລາຍການ'),
  }),
});
