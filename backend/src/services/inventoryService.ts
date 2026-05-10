import { db } from '../db';
import { 
  inventoryStock, 
  inventoryTransactions, 
  materials 
} from '../db/schema';
import { eq, and, sql } from 'drizzle-orm';

export interface StockMovement {
  materialId: number;
  warehouseId: number;
  locationId: number;
  quantity: number; // Positive for IN, Negative for OUT
  transactionType: 'IN' | 'OUT' | 'ADJ' | 'REVERSAL_IN' | 'REVERSAL_OUT';
  referenceId: number;
  referenceNumber: string;
  userId: number;
  unitCost?: number; // Needed for IN/WAC calculation
  lotNumber?: string;
  expiryDate?: string;
  referenceType?: string;
}

export class InventoryService {
  /**
   * Main method to update stock and record transaction
   * Must be called inside a Drizzle Transaction (tx)
   */
  static async recordMovement(tx: any, movement: StockMovement) {
    const { 
      materialId, warehouseId, locationId, quantity, 
      transactionType, referenceId, referenceNumber, referenceType,
      userId, unitCost, lotNumber, expiryDate 
    } = movement;

    // 1. Fetch material to check costing method
    const materialsList = await tx.select().from(materials).where(eq(materials.id, materialId)).limit(1);
    const material = materialsList[0];

    // 2. Handle Costing Logic if it's an INBOUND movement
    if (transactionType === 'IN' && unitCost !== undefined && material) {
      // Only update weighted average if the method is set to WAC
      if (material.costingMethod === 'weighted_average') {
        await this.updateWeightedAverageCost(tx, materialId, quantity, unitCost, material);
      }
      // Note: For FIFO, we use the unitCost already stored in inventoryStock record.
      // For Standard, we don't update the material's avgCost automatically.
    }

    // 2. Find or Create Stock record
    const stocks = await tx.select()
      .from(inventoryStock)
      .where(and(
        eq(inventoryStock.materialId, materialId),
        eq(inventoryStock.warehouseId, warehouseId),
        eq(inventoryStock.locationId, locationId),
        eq(inventoryStock.lotNumber, lotNumber || '')
      ))
      .limit(1);

    const existingStock = stocks[0];

    let stockId: number;

    if (existingStock) {
      stockId = existingStock.id;
      // Update quantity
      await tx
        .update(inventoryStock)
        .set({
          currentQuantity: sql`${inventoryStock.currentQuantity} + ${quantity}`,
          updatedAt: new Date(),
        })
        .where(eq(inventoryStock.id, stockId));
    } else {
      // Create new stock record
      const [inserted] = await tx.insert(inventoryStock).values({
        materialId,
        warehouseId,
        locationId,
        currentQuantity: quantity,
        lotNumber: lotNumber || '',
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        unitCost: unitCost ? String(unitCost) : '0',
      });
      stockId = inserted.insertId;
    }

    // 3. Record Transaction mapping
    await tx.insert(inventoryTransactions).values({
      stockId,
      materialId,
      warehouseId,
      transactionType,
      quantity,
      costAtTime: unitCost ? String(unitCost) : '0',
      referenceType,
      referenceId,
      referenceNumber,
      userId,
      transactionDatetime: new Date(),
    });

    return stockId;
  }

  /**
   * Calculate and update Weighted Average Cost for a material
   */
  private static async updateWeightedAverageCost(tx: any, materialId: number, newQty: number, newPrice: number, material: any) {
    if (!material) return;

    // Get total current quantity across all warehouses
    const totalStock = await tx.select({ 
      total: sql<number>`SUM(${inventoryStock.currentQuantity})` 
    })
    .from(inventoryStock)
    .where(eq(inventoryStock.materialId, materialId));

    const currentQty = Number(totalStock[0]?.total || 0);
    const currentAvgCost = Number(material.avgCost || 0);

    // If stock is zero or less, new price becomes the average cost
    let nextAvgCost: number;
    if (currentQty <= 0) {
      nextAvgCost = newPrice;
    } else {
      // Formula: (Existing Value + New Value) / (Existing Qty + New Qty)
      const existingValue = currentQty * currentAvgCost;
      const newValue = newQty * newPrice;
      nextAvgCost = (existingValue + newValue) / (currentQty + newQty);
    }

    // Update material avg cost
    await tx.update(materials)
      .set({ avgCost: String(nextAvgCost.toFixed(2)) })
      .where(eq(materials.id, materialId));
  }
}
