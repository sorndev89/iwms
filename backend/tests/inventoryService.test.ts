import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../src/services/inventoryService';

// Mock DB objects
vi.mock('../src/db', () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  }
}));

describe('InventoryService Costing Logic', () => {
  let mockTx: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create a robust mock transaction object with chaining
    const createChain = (resolveValue: any) => {
      const chain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue(resolveValue),
        // For queries without limit()
        then: (onfulfilled: any) => Promise.resolve(resolveValue).then(onfulfilled),
        catch: (onrejected: any) => Promise.resolve(resolveValue).catch(onrejected)
      };
      return chain;
    };

    mockTx = {
      select: vi.fn(),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockResolvedValue([{ insertId: 123 }])
      }),
      update: vi.fn().mockReturnValue({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue({})
      })
    };

    // Helper to mock select sequence
    mockTx.mockSelectSequence = (results: any[]) => {
      results.forEach(res => {
        mockTx.select.mockReturnValueOnce(createChain(res));
      });
    };
  });

  describe('Weighted Average Cost (WAC)', () => {
    it('should update avgCost when method is weighted_average', async () => {
      // 1. Setup Mock Data
      const mockMaterial = { id: 1, avgCost: '100.00', costingMethod: 'weighted_average' };
      const mockTotalStock = [{ total: 10 }]; // Current Total Qty in system
      const mockExistingStockRecord = []; // No existing stock in specific location
      
      // Sequence of selects in recordMovement:
      // 1. Get material (line 37)
      // 2. Get total stock for WAC calculation (line 112)
      // 3. Find existing stock record (line 42)
      mockTx.mockSelectSequence([
        [mockMaterial],      // 1. Material
        mockTotalStock,      // 2. Total Stock
        mockExistingStockRecord // 3. Specific Stock Record
      ]);

      // 2. Execute
      await InventoryService.recordMovement(mockTx, {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 10, // New 10 items
        unitCost: 200, // At 200 each
        transactionType: 'IN',
        referenceId: 1,
        referenceNumber: 'TEST-WAC',
        userId: 1
      });

      // 3. Verify Calculation
      // Formula: (Existing Qty 10 * Cost 100 + New Qty 10 * Price 200) / (Total 20) = 150
      expect(mockTx.update).toHaveBeenCalled();
      const updateCall = mockTx.update.mock.results[0].value;
      expect(updateCall.set).toHaveBeenCalledWith(expect.objectContaining({
        avgCost: '150.00'
      }));
    });
  });

  describe('Standard Costing', () => {
    it('should NOT update avgCost when method is standard_costing', async () => {
      // 1. Setup Mock Data
      const mockMaterial = { id: 1, avgCost: '500.00', costingMethod: 'standard_costing' };
      
      mockTx.mockSelectSequence([
        [mockMaterial], // 1. Material
        []              // 2. Existing Stock Record
      ]);

      // 2. Execute
      await InventoryService.recordMovement(mockTx, {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 50,
        unitCost: 1000,
        transactionType: 'IN',
        referenceId: 2,
        referenceNumber: 'TEST-STD',
        userId: 1
      });

      // 3. Verify
      // update should NOT be called for materials table
      expect(mockTx.update).not.toHaveBeenCalled();
    });
  });

  describe('FIFO Costing', () => {
    it('should store unitCost in stock record but NOT update material avgCost', async () => {
      // 1. Setup Mock Data
      const mockMaterial = { id: 1, avgCost: '300.00', costingMethod: 'fifo' };
      
      mockTx.mockSelectSequence([
        [mockMaterial], // 1. Material
        []              // 2. Existing Stock Record
      ]);

      // 2. Execute
      await InventoryService.recordMovement(mockTx, {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 20,
        unitCost: 450,
        transactionType: 'IN',
        referenceId: 3,
        referenceNumber: 'TEST-FIFO',
        userId: 1
      });

      // 3. Verify
      expect(mockTx.update).not.toHaveBeenCalled();
      
      // Should insert new stock with correct unitCost
      expect(mockTx.insert).toHaveBeenCalled();
      const insertCall = mockTx.insert.mock.results[0].value;
      expect(insertCall.values).toHaveBeenCalledWith(expect.objectContaining({
        unitCost: '450'
      }));
    });
  });
});
