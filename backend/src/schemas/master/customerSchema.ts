import { z } from 'zod';

export const customerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'ກະລຸນາປ້ອນຊື່ລູກຄ້າ').max(255, 'ຊື່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ'),
    
    contact_person: z.string().max(255, 'ຊື່ຜູ້ຕິດຕໍ່ບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    
    phone: z.string().max(50, 'ເບີໂທບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    
    email: z.string().email('ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ').max(255, 'ອີເມວບໍ່ຄວນເກີນ 255 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    
    address: z.string().max(500, 'ທີ່ຢູ່ບໍ່ຄວນເກີນ 500 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
    
    tax_id: z.string().max(50, 'ເລກປະຈຳຕົວຜູ້ເສຍພາສີບໍ່ຄວນເກີນ 50 ຕົວອັກສອນ').optional().nullable().or(z.literal('')),
  }),
});
