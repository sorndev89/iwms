import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdjustmentController } from '../src/controllers/inventory/adjustmentController';
import { db } from '../src/db';
import { InventoryService } from '../src/services/inventoryService';
import { AccountingService } from '../src/services/accountingService';
import { AuditService } from '../src/utils/audit';

vi.mock('../src/db', () => ({
  db: {
    insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ insertId: 1 }]) })),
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

vi.mock('../src/services/accountingService', () => ({
  AccountingService: {
    postAdjustmentEntry: vi.fn().mockResolvedValue(1)
  }
}));

vi.mock('../src/utils/audit', () => ({
  AuditService: {
    log: vi.fn().mockResolvedValue(undefined)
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
          select: vi
            .fn()
            .mockImplementationOnce(() => ({
              from: vi.fn().mockReturnThis(),
              where: vi.fn().mockReturnThis(),
              orderBy: vi.fn().mockReturnThis(),
              limit: vi.fn().mockReturnValue({
                then: vi.fn((resolve: any) => resolve([{ adjustmentNumber: 'ADJ-202310-0001' }]))
              })
            }))
            .mockImplementationOnce(() => ({
              from: vi.fn().mockReturnThis(),
              where: vi.fn().mockReturnThis(),
              limit: vi.fn().mockResolvedValue([{ currentQuantity: 10 }])
            }))
        };
        return cb(tx);
      });

      (InventoryService.recordMovement as any).mockResolvedValue(1);
      (db.select as any)
        .mockReturnValueOnce({
          from: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          limit: vi.fn().mockResolvedValue([{ id: 1, adjustmentNumber: 'ADJ-202310-0001' }])
        })
        .mockReturnValueOnce({
          from: vi.fn().mockReturnThis(),
          where: vi.fn().mockResolvedValue([{ id: 1, adjustmentId: 1, materialId: 1, locationId: 1 }])
        });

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
      const detailChain = {
        from: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{
          id: 1,
          adjustmentNumber: 'ADJ-2023',
          adjustDate: '2023-10-15',
          status: 'completed',
          notes: 'Test',
          createdAt: new Date(),
          warehouse: { id: 1, name: 'Main' },
          user: { username: 'admin' }
        }])
      };
      const itemsChain = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{
          id: 11,
          adjustmentId: 1,
          stockId: 1,
          materialId: 1,
          locationId: 1,
          systemQty: 10,
          physicalQty: 12,
          variance: 2,
          material_id: 1,
          material_nameLa: 'Item A',
          material_nameEn: 'Item A EN',
          material_barcode: 'BAR-1',
          unit_id: 1,
          unit_name: 'PCS'
        }])
      };
      (db.select as any)
        .mockReturnValueOnce(detailChain)
        .mockReturnValueOnce(itemsChain);

      await AdjustmentController.show(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          id: 1,
          adjustmentNumber: 'ADJ-2023'
        })
      }));
    });
  });
});
