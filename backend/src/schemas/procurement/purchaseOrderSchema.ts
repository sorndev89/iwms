import { z } from 'zod';

export const purchaseOrderSchema = z.object({
  body: z.object({
    poNumber: z.string().optional(), // Can be auto-generated if empty
    supplierId: z.number().int().positive('ກະລຸນາເລືອກຜູ້ສະໜອງ'),
    warehouseId: z.number().int().positive('ກະລຸນາເລືອກສາງ'),
    orderDate: z.string().min(1, 'ກະລຸນາເລືອກວັນທີສັ່ງຊື້'),
    status: z.enum(['pending', 'approved', 'partial', 'completed', 'cancelled']).default('pending'),
    totalAmount: z.number().nonnegative().default(0),
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
      materialId: z.number().int().positive('ລາຍການວັດສະດຸບໍ່ຖືກຕ້ອງ'),
      quantity: z.number().positive('ຈຳນວນຕ້ອງຫຼາຍກວ່າ 0'),
      unitPrice: z.number().nonnegative('ລາຄາບໍ່ຖືກຕ້ອງ'),
      subTotal: z.number().nonnegative().optional(),
    })).min(1, 'ກະລຸນາເພີ່ມຢ່າງໜ້ອຍ 1 ລາຍການ'),
  }),
});
