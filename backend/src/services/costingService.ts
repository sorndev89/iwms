import { db } from '../db';
import { materials, inventoryStock } from '../db/schema';
import { eq, and, gt, sql, asc } from 'drizzle-orm';

const METHOD_WEIGHTED_AVERAGE = 'weighted_average';
const METHOD_FIFO = 'fifo';

export class CostingService {

  /**
   * Update weighted average cost for a material after receiving new stock.
   * Formula: newAvgCost = (oldQty × oldCost + newQty × newCost) / totalQty
   */
  static async updateWeightedAverageCost(
    materialId: number,
    newUnitCost: number,
    newQuantity: number
  ): Promise<void> {
    // Get total current quantity across all warehouses (includes newly added qty)
    const stockResult = await db
      .select({ total: sql<number>`COALESCE(SUM(current_quantity), 0)` })
      .from(inventoryStock)
      .where(eq(inventoryStock.materialId, materialId));

    const totalCurrentQty = Number(stockResult[0]?.total || 0);
    const oldQty = totalCurrentQty - newQuantity;

    // Get current avg_cost from material
    const materialResult = await db
      .select({ avgCost: materials.avgCost })
      .from(materials)
      .where(eq(materials.id, materialId));

    const oldCost = Number(materialResult[0]?.avgCost || 0);
    const oldValue = oldQty * oldCost;
    const newValue = newQuantity * newUnitCost;
    const totalQty = oldQty + newQuantity;

    if (totalQty > 0) {
      const newAvgCost = (oldValue + newValue) / totalQty;
      await db
        .update(materials)
        .set({ avgCost: String(newAvgCost.toFixed(2)) })
        .where(eq(materials.id, materialId));
    }
  }

  /**
   * Get the cost to use when issuing a material.
   * FIFO → use stock.unit_cost; WAC → use material.avg_cost
   */
  static async getCostForIssue(materialId: number, stockId: number): Promise<number> {
    const materialResult = await db
      .select({ costingMethod: materials.costingMethod, avgCost: materials.avgCost, requiresLot: materials.requiresLotNumber })
      .from(materials)
      .where(eq(materials.id, materialId));

    const mat = materialResult[0];
    if (!mat) return 0;

    if (mat.costingMethod === METHOD_FIFO && mat.requiresLot) {
      const stockResult = await db
        .select({ unitCost: inventoryStock.unitCost })
        .from(inventoryStock)
        .where(eq(inventoryStock.id, stockId));
      return Number(stockResult[0]?.unitCost || mat.avgCost || 0);
    }

    return Number(mat.avgCost || 0);
  }

  /**
   * Get stocks for FIFO consumption (oldest first)
   */
  static async getStocksForFifo(materialId: number, warehouseId: number, locationId?: number) {
    const conditions = [
      eq(inventoryStock.materialId, materialId),
      eq(inventoryStock.warehouseId, warehouseId),
      gt(inventoryStock.currentQuantity, 0),
    ];

    if (locationId) {
      conditions.push(eq(inventoryStock.locationId, locationId));
    }

    return db
      .select()
      .from(inventoryStock)
      .where(and(...conditions))
      .orderBy(asc(inventoryStock.createdAt)); // FIFO: oldest first
  }

  /**
   * Calculate total inventory value for all stock
   * Supports both FIFO (qty × unit_cost) and WAC (qty × avg_cost)
   */
  static async calculateTotalInventoryValue(warehouseId?: number): Promise<number> {
    // FIFO materials
    let fifoQuery = db
      .select({ value: sql<number>`COALESCE(SUM(inventory_stock.current_quantity * COALESCE(inventory_stock.unit_cost, 0)), 0)` })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(
        and(
          gt(inventoryStock.currentQuantity, 0),
          eq(materials.costingMethod, 'fifo'),
          eq(materials.requiresLotNumber, true),
          ...(warehouseId ? [eq(inventoryStock.warehouseId, warehouseId)] : [])
        )
      );

    // WAC materials
    let wacQuery = db
      .select({ value: sql<number>`COALESCE(SUM(inventory_stock.current_quantity * COALESCE(materials.avg_cost, 0)), 0)` })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(
        and(
          gt(inventoryStock.currentQuantity, 0),
          sql`(materials.costing_method = 'weighted_average' OR materials.requires_lot_number = false)`,
          ...(warehouseId ? [eq(inventoryStock.warehouseId, warehouseId)] : [])
        )
      );

    const [fifoResult, wacResult] = await Promise.all([fifoQuery, wacQuery]);
    return Number(fifoResult[0]?.value || 0) + Number(wacResult[0]?.value || 0);
  }
}
