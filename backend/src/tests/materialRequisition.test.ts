import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MaterialRequisitionController } from '../controllers/issuance/materialRequisitionController';
import { db } from '../db';
import { sql } from 'drizzle-orm';

// Mock DB
vi.mock('../db', () => ({
  db: {
    query: {
      materialRequisitions: {
        findMany: vi.fn().mockResolvedValue([{ id: 1, mrfNumber: 'MRF-202404-0001' }]),
        findFirst: vi.fn().mockResolvedValue({ id: 1, mrfNumber: 'MRF-202404-0001' })
      }
    },
    select: vi.fn(() => {
      const mockQueryBuilder: any = {
        from: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        offset: vi.fn().mockReturnThis(),
        then: vi.fn((resolve) => resolve([{ id: 1, mrfNumber: 'MRF-202404-0001', requestedQty: 5, count: 1, status: 'pending' }]))
      };
      return mockQueryBuilder;
    }),
    insert: vi.fn(() => ({
      values: vi.fn().mockResolvedValue([{ insertId: 1 }])
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn().mockResolvedValue({ affectedRows: 1 })
      }))
    })),
    delete: vi.fn(() => ({
      where: vi.fn().mockResolvedValue({ affectedRows: 1 })
    })),
    transaction: vi.fn(async (cb) => await cb(db)),
  },
}));

describe('Material Requisition CRUD Tests', () => {
  let mockRes: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
  });

  it('ຄວນດຶງລາຍການ MR ທັງໝົດ (Index)', async () => {
    const mockReq = { query: { page: '1', perPage: '10' } };
    await MaterialRequisitionController.index(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        data: expect.any(Array)
      })
    }));
  });

  it('ຄວນສ້າງ MR ໃໝ່ (Store)', async () => {
    const mockReq = {
      body: {
        warehouseId: 1,
        items: [{ materialId: 101, requestedQty: 10, remark: 'Test' }]
      },
      user: { id: 1 }
    };
    
    // Mock for generateMrfNumber
    (db.select as any).mockReturnValueOnce({ 
      from: vi.fn(() => ({ 
        where: vi.fn(() => ({ 
          orderBy: vi.fn(() => ({ 
            limit: vi.fn().mockResolvedValue([{ mrfNumber: 'MRF-202404-0000' }]) 
          })) 
        })) 
      })) 
    });

    await MaterialRequisitionController.store(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(201);
    expect(db.insert).toHaveBeenCalled();
  });

  it('ຄວນເບິ່ງລາຍລະອຽດ MR (Show)', async () => {
    const mockReq = { params: { id: '1' } };
    await MaterialRequisitionController.show(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true
    }));
  });

  it('ຄວນແກ້ໄຂ MR ໄດ້ (Update)', async () => {
    const mockReq = { 
      params: { id: '1' },
      body: { warehouseId: 2, items: [] } 
    };
    
    await MaterialRequisitionController.update(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'ແກ້ໄຂໃບສະເໜີເບີກສຳເລັດ'
    }));
  });

  it('ຄວນອະນຸມັດ MR ໄດ້ (Approve)', async () => {
    const mockReq = { params: { id: '1' } };
    await MaterialRequisitionController.approve(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(db.update).toHaveBeenCalled();
  });

  it('ຄວນປະຕິເສດ MR ໄດ້ (Reject)', async () => {
    const mockReq = { 
      params: { id: '1' },
      body: { reason: 'Stock not enough' }
    };
    await MaterialRequisitionController.reject(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'ປະຕິເສດໃບສະເໜີເບີກສຳເລັດ'
    }));
  });

  it('ຄວນລຶບ MR ໄດ້ (Destroy)', async () => {
    const mockReq = { params: { id: '1' } };
    await MaterialRequisitionController.destroy(mockReq as any, mockRes);
    
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(db.delete).toHaveBeenCalled();
  });
});
