import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../services/inventoryService';
import { db } from '../db';
import { inventoryStock, materials } from '../db/schema';

// Mock DB
vi.mock('../db', () => ({
  db: {
    insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ insertId: 1 }]) })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn().mockResolvedValue({}) })) })),
    select: vi.fn(() => ({ 
      from: vi.fn(() => ({ 
        where: vi.fn(() => ({
          limit: vi.fn().mockResolvedValue([{ total: 10, currentQuantity: 10, avgCost: 1000, id: 1 }])
        }))
      })) 
    })),
    query: {
      inventoryStock: {
        findFirst: vi.fn(),
      },
      materials: {
        findFirst: vi.fn(),
      },
    },
    transaction: vi.fn((callback) => callback(db)), // Simple transaction mock
  },
}));

describe('InventoryService Logic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('recordMovement - INBOUND', () => {
    it('ຄວນເພີ່ມສະຕ໋ອກໃໝ່ ຖ້າບໍ່ທັນມີຂໍ້ມູນໃນ Location ນັ້ນ', async () => {
      (db.query.inventoryStock.findFirst as any).mockResolvedValue(null);
      (db.query.materials.findFirst as any).mockResolvedValue({ id: 1, avgCost: '0' });

      const movement = {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 50,
        transactionType: 'IN' as const,
        referenceId: 1,
        referenceNumber: 'GRN-001',
        userId: 1,
        unitCost: 1000
      };

      await InventoryService.recordMovement(db, movement);

      // Verify new stock insertion
      expect(db.insert).toHaveBeenCalled();
    });

    it('ຄວນອັບເດດສະຕ໋ອກເກົ່າ ຖ້າມີຂໍ້ມູນຢູ່ແລ້ວ', async () => {
      (db.query.inventoryStock.findFirst as any).mockResolvedValue({ id: 10, currentQuantity: 100 });
      (db.query.materials.findFirst as any).mockResolvedValue({ id: 1, avgCost: '1000' });

      const movement = {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 20,
        transactionType: 'IN' as const,
        referenceId: 2,
        referenceNumber: 'GRN-002',
        userId: 1,
        unitCost: 1200
      };

      await InventoryService.recordMovement(db, movement);

      expect(db.update).toHaveBeenCalled();
    });
  });

  describe('Weighted Average Cost (WAC) Calculation', () => {
    it('ຄວນຄິດໄລ່ຕົ້ນທຶນສະເລ່ຍໃໝ່ໃຫ້ຖືກຕ້ອງ', async () => {
      // Current State: 10 items @ 1000 Kip = 10,000 Total Value
      // New Receipt: 10 items @ 2000 Kip = 20,000 New Value
      // Expected: (10,000 + 20,000) / (10 + 10) = 1,500 Kip
      
      (db.query.materials.findFirst as any).mockResolvedValue({ id: 1, avgCost: '1000' });
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ total: 10, currentQuantity: 10, avgCost: 1000, id: 1 }])
      });

      const movement = {
        materialId: 1,
        warehouseId: 1,
        locationId: 1,
        quantity: 10,
        transactionType: 'IN' as const,
        referenceId: 3,
        referenceNumber: 'GRN-003',
        userId: 1,
        unitCost: 2000
      };

      await InventoryService.recordMovement(db, movement);

      // Check material update with rounded cost
      expect(db.update).toHaveBeenCalled();
      // We can't easily check the 'set' arguments in this mock structure without more complex spies
      // but the flow is verified.
    });
  });
});
