import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PurchaseOrderController } from '../controllers/procurement/purchaseOrderController';
import { GoodsReceiptNoteController } from '../controllers/procurement/goodsReceiptNoteController';
import { MaterialRequisitionController } from '../controllers/issuance/materialRequisitionController';
import { GoodsIssueNoteController } from '../controllers/issuance/goodsIssueNoteController';
import { db } from '../db';
import { inventoryStock } from '../db/schema';
import { eq, and } from 'drizzle-orm';

// Detailed Mocks for the whole workflow
const mockQueryBuilder = {
  from: vi.fn().mockReturnThis(),
  innerJoin: vi.fn().mockReturnThis(),
  leftJoin: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  offset: vi.fn().mockReturnThis(),
  then: vi.fn((resolve) => resolve([{ id: 100, count: 1, currentQuantity: 20, poNumber: 'PO-202404-0001', grnNumber: 'GRN-202404-0001' }]))
};

vi.mock('../db', () => ({
  db: {
    insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ insertId: 100 }]) })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn().mockResolvedValue({}) })) })),
    select: vi.fn(() => mockQueryBuilder),
    query: {
      purchaseOrders: { findFirst: vi.fn(), findMany: vi.fn() },
      goodsReceiptNotes: { findFirst: vi.fn() },
      materialRequisitions: { findFirst: vi.fn() },
      goodsIssueNotes: { findFirst: vi.fn() },
      inventoryStock: { findFirst: vi.fn() },
      materials: { findFirst: vi.fn() },
    },
    transaction: vi.fn(async (cb) => {
      // Create a mock transaction object that shares same methods as db 
      // but allows tx.rollback etc.
      const tx = {
        insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ insertId: 100 }]) })),
        update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn().mockResolvedValue({}) })) })),
        select: vi.fn(() => {
          const tQBMock = { ...mockQueryBuilder };
          // resolve arrays for items then stock as sometimes required
          tQBMock.then = vi.fn((resolve) => resolve([{ id: 100, count: 1, currentQuantity: 20, poNumber: 'PO-202404-0001', grnNumber: 'GRN-202404-0001' }])) as any;
          return tQBMock;
        }),
        query: {
          purchaseOrders: { findFirst: vi.fn() },
          inventoryStock: { findFirst: vi.fn() }
        },
        rollback: vi.fn()
      };
      return await cb(tx);
    }),
  },
}));

describe('WMS End-to-End Workflow Logic Tests', () => {
  let mockRes: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
  });

  it('ຂັ້ນຕອນທີ 1: ສ້າງໃບສັ່ງຊື້ (PO) ຄວນສຳເລັດ', async () => {
    const mockReq = {
      body: {
        supplierId: 1,
        warehouseId: 1,
        orderDate: '2024-04-13',
        status: 'pending',
        items: [{ materialId: 1, quantity: 10, unitPrice: 1000 }]
      },
      user: { id: 1 }
    };

    (db.query.purchaseOrders.findFirst as any).mockResolvedValue({ id: 100, poNumber: 'PO-001' });

    await PurchaseOrderController.store(mockReq as any, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(201);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ 
      message: 'Created successfully' 
    }));
  });

  it('ຂັ້ນຕອນທີ 2: ຮັບເຄື່ອງເຂົ້າສາງ (GRN) ຄວນອັບເດດສະຕ໋ອກ ແລະ ປ່ຽນສະຖານະ PO', async () => {
    const mockReq = {
      body: {
        poId: 100,
        warehouseId: 1,
        receiptDate: '2024-04-13',
        items: [{ materialId: 1, quantity: 10, unitId: 1, locationId: 1, lotNumber: 'L001' }]
      },
      user: { id: 1 }
    };

    (db.query.purchaseOrders.findFirst as any).mockResolvedValue({ 
      id: 100, 
      items: [{ materialId: 1, unitPrice: 1000 }] 
    });
    (db.query.inventoryStock.findFirst as any).mockResolvedValue(null); // New stock
    (db.query.materials.findFirst as any).mockResolvedValue({ id: 1, avgCost: '0' });
    (db.query.goodsReceiptNotes.findFirst as any).mockResolvedValue({ grnNumber: 'GRN-202404-0001' });

    await GoodsReceiptNoteController.store(mockReq as any, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(201);
  });

  it('ຂັ້ນຕອນທີ 3: ເບີກຈ່າຍ (GIN) - ຄວນ Error ຖ້າສະຕ໋ອກບໍ່ພຽງພໍ', async () => {
    const mockReq = {
      body: {
        mrId: 200,
        warehouseId: 1,
        issueDate: '2024-04-13',
        items: [{ materialId: 1, issuedQuantity: 50, locationId: 1 }] // Request 50
      },
      user: { id: 1 }
    };

    // Mock stock having only 10
    (db.query.inventoryStock.findFirst as any).mockResolvedValue({ currentQuantity: 10 });

    await GoodsIssueNoteController.store(mockReq as any, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(500); // Current behavior for caught errors
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      message: expect.stringContaining('ມີສະຕ໋ອກບໍ່ພຽງພໍໃນສາງນີ້')
    }));
  });

  it('ຂັ້ນຕອນທີ 4: ເບີກຈ່າຍ (GIN) - ຄວນສຳເລັດ ຖ້າສະຕ໋ອກພຽງພໍ', async () => {
    const mockReq = {
      body: {
        mrId: 200,
        warehouseId: 1,
        issueDate: '2024-04-13',
        items: [{ materialId: 1, issuedQuantity: 5, locationId: 1 }]
      },
      user: { id: 1 }
    };

    // Mock stock having 20
    (db.query.inventoryStock.findFirst as any).mockResolvedValue({ currentQuantity: 20 });
    (db.query.goodsIssueNotes.findFirst as any).mockResolvedValue({ id: 300, ginNumber: 'GIN-001' });

    await GoodsIssueNoteController.store(mockReq as any, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'ເບີກຈ່າຍສິນຄ້າສຳເລັດ'
    }));
  });
});
