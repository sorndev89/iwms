import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryController } from '../src/controllers/inventory/inventoryController';
import { db } from '../src/db';

vi.mock('../src/db', () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    query: {
      inventoryTransactions: {
        findMany: vi.fn()
      }
    }
  }
}));

describe('InventoryController', () => {
  let req: any;
  let res: any;

  beforeEach(() => {
    req = {
      query: {},
      params: {},
      body: {}
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    vi.clearAllMocks();
  });

  describe('getStock', () => {
    it('should return paginated stock with filters', async () => {
      req.query = { page: '1', perPage: '10', search: 'test', categoryId: '1' };
      
      const mockResult = [
        { id: 1, currentQuantity: 10, materialId: 1, warehouseId: 1 }
      ];
      
      (db.select as any).mockImplementation(() => {
        const chained = {
          from: vi.fn().mockReturnThis(),
          leftJoin: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          offset: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockResolvedValue(mockResult)
        };
        // Mock the total count query and the main query differently if needed, 
        // but for simplicity we can return an array with count for the second select call 
        // inside the controller. In vitest, returning mockResult for everything works if we chain properly.
        // Wait, select() is called twice. We can use mockReturnValueOnce
        return chained;
      });

      // Override mock for second call (total count)
      const countChained = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 1 }])
      };
      
      const mainChained = {
        from: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        offset: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockResolvedValue(mockResult)
      };

      (db.select as any)
        .mockReturnValueOnce(mainChained)
        .mockReturnValueOnce(countChained);

      await InventoryController.getStock(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.any(Array),
        meta: expect.objectContaining({ total: 1 })
      }));
    });
  });

  describe('getTransactions', () => {
    it('should return transactions with date and search filters', async () => {
      req.query = { search: 'REF', dateFrom: '2023-01-01', dateTo: '2023-12-31' };
      
      const mockResult = [{ id: 1, referenceNumber: 'REF123', transactionType: 'IN' }];
      (db.query.inventoryTransactions.findMany as any).mockResolvedValue(mockResult);

      const countChained = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 1 }])
      };
      (db.select as any).mockReturnValue(countChained);

      await InventoryController.getTransactions(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockResult,
        meta: expect.objectContaining({ total: 1 })
      }));
    });
  });
});
