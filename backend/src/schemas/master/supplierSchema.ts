import { z } from 'zod';

/**
 * Schema ສຳລັບກວດສອບຂໍ້ມູນຜູ້ສະໜອງ (Supplier)
 */
export const supplierSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ຜູ້ສະໜອງ').max(255, 'ຊື່ຜູ້ສະໜອງບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ'),
    
    contact_person: z.string().max(100, 'ຊື່ຜູ້ຕິດຕໍ່ບໍ່ຄວນເກີນ 100 ຕົວອັກສອນ').optional().nullable(),
    
    phone: z.string().max(50, 'ເບີໂທບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ').optional().nullable(),
    
    email: z.string()
      .email('ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ')
      .max(100, 'ອີເມວບໍ່ຄວນເກີນ 100 ຕົວອັກສອນ')
      .optional()
      .nullable()
      .or(z.literal('')), // ຍອມຮັບຄ່າວ່າງ
      
    address: z.string().optional().nullable(),
    
    is_internal: z.boolean().optional().default(false),
  }),
});
