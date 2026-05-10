import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdjustmentController } from '../src/controllers/inventory/adjustmentController';
import { db } from '../src/db';
import { InventoryService } from '../src/services/inventoryService';

vi.mock('../src/db', () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    transaction: vi.fn(),
    query: {
      inventoryAdjustments: {
        findFirst: vi.fn()
      }
    }
  }
}));

vi.mock('../src/services/inventoryService', () => ({
  InventoryService: {
    recordMovement: vi.fn()
  }
}));

describe('AdjustmentController', () => {
  let req: any;
  let res: any;

  beforeEach(() => {
    req = {
      query: {},
      params: {},
      body: {},
      user: { id: 1 }
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    vi.clearAllMocks();
  });

  describe('index', () => {
    it('should return paginated adjustments', async () => {
      req.query = { search: 'ADJ', warehouseId: '1' };
      
      const mockResult = [{ id: 1, adjustmentNumber: 'ADJ-202310-0001' }];
      
      const mainChained = {
        from: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        offset: vi.fn().mockResolvedValue(mockResult)
      };
      
      const countChained = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 1 }])
      };
      
      (db.select as any)
        .mockReturnValueOnce(mainChained)
        .mockReturnValueOnce(countChained);

      await AdjustmentController.index(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockResult,
        meta: expect.objectContaining({ total: 1 })
      }));
    });
  });

  describe('store', () => {
    it('should create adjustment and items via transaction', async () => {
      req.body = {
        warehouseId: 1,
        adjustDate: '2023-10-15',
        notes: 'Test',
        items: [
          { materialId: 1, locationId: 1, quantity: 5 }
        ]
      };

      (db.transaction as any).mockImplementation(async (cb: any) => {
        const tx = {
          query: {
            inventoryAdjustments: {
              findFirst: vi.fn().mockResolvedValue(null)
            }
          },
          insert: vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue([{ insertId: 1 }]) }),
          select: vi.fn().mockReturnValue({ from: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([{ currentQuantity: 10 }]) })
        };
        return cb(tx);
      });

      (InventoryService.recordMovement as any).mockResolvedValue(1);

      await AdjustmentController.store(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'ບັນທຶກການປັບປຸງສະຕັອກສຳເລັດ'
      }));
    });
  });

  describe('show', () => {
    it('should return adjustment details', async () => {
      req.params.id = '1';
      const mockResult = { id: 1, adjustmentNumber: 'ADJ-2023' };
      (db.query.inventoryAdjustments.findFirst as any).mockResolvedValue(mockResult);

      await AdjustmentController.show(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockResult
      }));
    });
  });
});
