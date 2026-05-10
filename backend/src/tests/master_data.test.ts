import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WarehouseController } from '../controllers/master/warehouseController';
import { LocationController } from '../controllers/master/locationController';
import { db } from '../db';
import { warehouses, locations } from '../db/schema';
import { Request, Response } from 'express';

// Mock DB
vi.mock('../db', () => {
  const mockChain = {
    from: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    then: vi.fn((resolve) => resolve([])), // Default empty results
  };

  return {
    db: {
      insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ insertId: 1 }]) })),
      update: vi.fn(() => ({ set: vi.fn().mockReturnThis(), where: vi.fn().mockResolvedValue({}) })),
      delete: vi.fn(() => ({ where: vi.fn().mockResolvedValue({}) })),
      select: vi.fn(() => mockChain),
      query: {
        warehouses: { findMany: vi.fn(), findFirst: vi.fn() },
        locations: { findMany: vi.fn(), findFirst: vi.fn() },
      },
    },
  };
});

// Helper to create mock req/res
const mockResponse = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
};

describe('Master Data CRUD Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('WarehouseController', () => {
    it('应能获取仓库列表 (index)', async () => {
      const req = { query: {} } as Request;
      const res = mockResponse();
      
      const mockChain = (db.select() as any);
      mockChain.then.mockImplementationOnce((resolve: any) => resolve([{ id: 1, name: 'Main' }])); // for data
      mockChain.then.mockImplementationOnce((resolve: any) => resolve([{ count: 1 }])); // for count

      await WarehouseController.index(req, res);
      
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('应能创建仓库 (store)', async () => {
      const req = { 
        body: { name: 'Vientiane Stock', code: 'WH-VTE', location: 'Vientiane' } 
      } as Request;
      const res = mockResponse();

      const mockChain = (db.select() as any);
      mockChain.then.mockImplementationOnce((resolve: any) => resolve([{ id: 1, name: 'Vientiane Stock' }]));

      await WarehouseController.store(req, res);

      expect(db.insert).toHaveBeenCalledWith(warehouses);
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe('LocationController', () => {
    it('应能创建储位 (store)', async () => {
      const req = { 
        body: { warehouse_id: 1, name: 'A-01', code: 'A01' } 
      } as Request;
      const res = mockResponse();

      const mockChain = (db.select() as any);
      mockChain.then.mockImplementationOnce((resolve: any) => resolve([{ id: 1, name: 'A-01', warehouse: { name: 'Main' } }]));

      await LocationController.store(req, res);

      expect(db.insert).toHaveBeenCalledWith(locations);
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('应在缺少 warehouse_id 时报错', async () => {
      const req = { body: { name: 'A-01' } } as Request;
      const res = mockResponse();

      await LocationController.store(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });
});
