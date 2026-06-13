import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CycleCountController } from '../src/controllers/inventory/cycleCountController';
import { db } from '../src/db';
import { InventoryService } from '../src/services/inventoryService';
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
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    transaction: vi.fn(),
    query: {
      cycleCounts: {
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

vi.mock('../src/utils/audit', () => ({
  AuditService: {
    log: vi.fn().mockResolvedValue(undefined)
  }
}));

describe('CycleCountController', () => {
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
    it('should return paginated cycle counts', async () => {
      req.query = { search: 'CC', status: 'pending' };
      
      const mockResult = [{ id: 1, countCode: 'CC-202310-0001', status: 'pending' }];
      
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

      await CycleCountController.index(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockResult,
        meta: expect.objectContaining({ total: 1 })
      }));
    });
  });

  describe('store', () => {
    it('should create cycle count plan', async () => {
      req.body = {
        warehouseId: 1,
        countDate: '2023-10-15',
        scope: 'full',
        notes: 'Test',
        userId: 1,
        status: 'pending'
      };

      (db.transaction as any).mockImplementation(async (cb: any) => {
        const tx = {
          select: vi.fn().mockReturnValue({
            from: vi.fn().mockResolvedValue([{ count: 0 }])
          }),
          insert: vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue([{ insertId: 1 }]) })
        };
        return cb(tx);
      });

      (db.select as any).mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{
          id: 1,
          countCode: 'CC-202310-0001',
          countDate: '2023-10-15',
          scope: 'full',
          status: 'pending',
          notes: 'Test',
          createdAt: new Date(),
          warehouse: { id: 1, name: 'Main' },
          user: { username: 'admin' }
        }])
      });

      await CycleCountController.store(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'ສ້າງລາຍການກວດນັບສຳເລັດ'
      }));
    });
  });

  describe('finalize', () => {
    it('should finalize and update stock', async () => {
      req.params.id = '1';
      
      const mockCC = { id: 1, warehouseId: 1, status: 'pending', countCode: 'CC-001' };
      
      const selectChainFirstLine = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockCC])
      };
      (db.select as any).mockReturnValueOnce(selectChainFirstLine);

      (db.transaction as any).mockImplementation(async (cb: any) => {
        const tx = {
          select: vi.fn().mockImplementation(() => {
            const chain: any = {
              from: vi.fn().mockReturnThis(),
              where: vi.fn().mockReturnThis(),
              limit: vi.fn().mockReturnThis()
            };
            // Use then method to resolve the chain safely
            chain.then = vi.fn()
              .mockImplementationOnce((resolve: any) => resolve([{ variance: 5, stockId: 1, materialId: 1 }])) // cycleCountItems
              .mockImplementationOnce((resolve: any) => resolve([{ locationId: 1 }])); // inventoryStock
            return chain;
          }),
          update: vi.fn().mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(true) }) })
        };
        return cb(tx);
      });

      await CycleCountController.finalize(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'ປິດການກວດນັບ ແລະ ປັບປຸງສາງສຳເລັດ'
      }));
    });
    
    it('should return error if already completed', async () => {
      req.params.id = '1';
      
      const mockCC = { id: 1, warehouseId: 1, status: 'completed' };
      
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockCC])
      };
      (db.select as any).mockReturnValueOnce(selectChain);

      await CycleCountController.finalize(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'ລາຍການນີ້ຖືກປິດການກວດນັບໄປແລ້ວ'
      }));
    });
  });
});
