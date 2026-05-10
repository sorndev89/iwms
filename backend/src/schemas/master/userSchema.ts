import { z } from 'zod';

export const userSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'ກະລຸນາປ້ອນຊື່'),
    lastName: z.string().optional().nullable(),
    username: z.string().min(4, 'Username ຕ້ອງມີຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ'),
    gender: z.enum(['male', 'female', 'other'] as const, 'ກະລຸນາເລືອກເພດ'),
    phoneNumber: z.string().min(7, 'ເບີໂທລະສັບບໍ່ຖືກຕ້ອງ'),
    email: z.string().email('Email ບໍ່ຖືກຕ້ອງ'),
    roleId: z.number().int().positive('ກະລຸນາເລືອກສິດການໃຊ້ງານ'),
    warehouseId: z.number().int().optional().nullable(),
    status: z.enum(['active', 'inactive'] as const).default('active'),
    password: z.string().min(8, 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ').optional(),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'ກະລຸນາປ້ອນຊື່'),
    lastName: z.string().optional().nullable(),
    gender: z.enum(['male', 'female', 'other'] as const).optional(),
    phoneNumber: z.string().min(7, 'ເບີໂທລະສັບບໍ່ຖືກຕ້ອງ'),
    email: z.string().email('Email ບໍ່ຖືກຕ້ອງ'),
    password: z.string().min(8, 'ລະຫັດຜ່ານໃໝ່ຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ').optional().nullable(),
    currentPassword: z.string().optional().nullable(),
  }),
});
