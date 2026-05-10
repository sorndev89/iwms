import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthController } from '../controllers/authController';
import { db } from '../db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Mock Dependencies
vi.mock('../db', () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    compare: vi.fn(),
  },
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn(() => 'mock-token'),
  },
}));

describe('AuthController - Smart Login Tests', () => {
  let mockRequest: any;
  let mockResponse: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockResponse = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
  });

  const setupUser = (userData: any) => {
    (db.limit as any).mockResolvedValue([{
      user: {
        id: 1,
        email: 'admin@nampapa.com',
        username: 'admin',
        phoneNumber: '02055555555',
        password: 'hashed_password',
        status: 'active',
        roleId: 1
      },
      role: { permissions: ['*'] },
      ...userData
    }]);
    (bcrypt.compare as any).mockResolvedValue(true);
  };

  it('ຄວນ Login ໄດ້ດ້ວຍ Email', async () => {
    mockRequest = { body: { email: 'admin@nampapa.com', password: 'password' } };
    setupUser({ user: { email: 'admin@nampapa.com', id: 1, status: 'active', password: 'hashed_password' } });

    await AuthController.login(mockRequest, mockResponse);

    expect(db.select).toHaveBeenCalled();
    expect(mockResponse.status).toHaveBeenCalledWith(200);
    expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'ເຂົ້າສູ່ລະບົບສຳເລັດ'
    }));
  });

  it('ຄວນ Login ໄດ້ດ້ວຍ Username', async () => {
    mockRequest = { body: { email: 'admin', password: 'password' } };
    setupUser({ username: 'admin' });

    await AuthController.login(mockRequest, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(200);
  });

  it('ຄວນ Login ໄດ້ດ້ວຍ Phone Number (Normal)', async () => {
    mockRequest = { body: { email: '02055555555', password: 'password' } };
    setupUser({ phoneNumber: '02055555555' });

    await AuthController.login(mockRequest, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(200);
  });

  it('ຄວນ Login ໄດ້ດ້ວຍ Phone Number ທີ່ໃສ່ Format ຜິດ (Smart Normalization)', async () => {
    // ປ້ອນແບບມີຂີດຕໍ່ ແລະ ຍະຫວ່າງ
    mockRequest = { body: { email: '020 555-5555', password: 'password' } };
    setupUser({ phoneNumber: '02055555555' });

    await AuthController.login(mockRequest, mockResponse);

    // ກວດສອບວ່າ select ຖືກເອີ້ນ
    expect(db.select).toHaveBeenCalled();
    expect(mockResponse.status).toHaveBeenCalledWith(200);
  });

  it('ຄວນ Error ຖ້າລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ', async () => {
    mockRequest = { body: { email: 'admin', password: 'wrong_password' } };
    setupUser({});
    (bcrypt.compare as any).mockResolvedValue(false);

    await AuthController.login(mockRequest, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'ຂໍ້ມູນບັນຊີ ຫຼື ລະຫັດຜ່ານ ບໍ່ຖືກຕ້ອງ'
    }));
  });
});
