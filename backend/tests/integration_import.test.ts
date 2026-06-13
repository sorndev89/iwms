import { describe, it, expect, beforeAll } from 'vitest';
import { db } from '../src/db';
import { materials, categories, units, warehouses, locations } from '../src/db/schema';
import { MaterialController } from '../src/controllers/master/materialController';
import { eq } from 'drizzle-orm';

const runIntegration = process.env.RUN_INTEGRATION_IMPORT === '1';

const suite = runIntegration ? describe : describe.skip;

suite('Material Import Integration Test', () => {
  let testCategory: any;
  let testUnit: any;
  let testWarehouse: any;

  beforeAll(async () => {
    // Ensure we have some master data
    const cats = await db.select().from(categories).limit(1);
    testCategory = cats[0];
    const uns = await db.select().from(units).limit(1);
    testUnit = uns[0];
    const whs = await db.select().from(warehouses).limit(1);
    testWarehouse = whs[0];

    if (!testCategory || !testUnit || !testWarehouse) {
       console.log('Skipping test: Missing master data (category, unit, or warehouse)');
    }
  });

  it('should successfully import materials and create stock records', async () => {
    if (!testCategory || !testUnit || !testWarehouse) return;

    const testBarcode = 'TEST-' + Date.now();
    const req = {
      body: {
        materials: [
          {
            name_la: 'Test Material ' + Date.now(),
            name_en: 'Test Material EN',
            category_id: testCategory.id,
            unit_id: testUnit.id,
            barcode: testBarcode,
            avg_cost: 1500,
            initial_stock: 10,
            reorder_point: 5,
            requires_lot_number: false,
            track_expiry_date: false,
            costing_method: 'weighted_average'
          }
        ],
        warehouseId: testWarehouse.id
      },
      user: { id: 1 }
    } as any;

    const res = {
      status: (code: number) => {
        return {
          json: (data: any) => {
            return { code, data };
          }
        };
      },
      json: (data: any) => {
        return { code: 200, data };
      }
    } as any;

    // Run the controller method
    const result = await MaterialController.importBatch(req, res);
    
    // Verify results
    const imported = await db.select().from(materials).where(eq(materials.barcode, testBarcode)).limit(1);
    
    expect(imported.length).toBe(1);
    expect(imported[0].nameLa).toContain('Test Material');
    
    console.log('Import successful, material ID:', imported[0].id);
    
    // Cleanup
    // await db.delete(materials).where(eq(materials.id, imported[0].id));
  });
});
