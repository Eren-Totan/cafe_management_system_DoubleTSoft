import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Ingredient from '../models/Ingredient.js';
import WastedItem from '../models/WastedItem.js';

class InventoryError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

export const processOrderInventory = async (orderId) => {
    // Helper to execute logic with or without session
    const executeLogic = async (session = null) => {
        // 1. Fetch Order
        const order = await Order.findById(orderId).session(session);
        if (!order) {
            throw new InventoryError('Order not found', 404);
        }

        // 2. Aggregate Needs
        const needs = new Map();
        for (const item of order.items) {
            const product = await Product.findById(item.product).session(session);
            if (!product) {
                throw new InventoryError(`Product not found: ${item.name}`);
            }

            if (product.recipe && product.recipe.length > 0) {
                for (const recipeItem of product.recipe) {
                    const currentNeeded = needs.get(recipeItem.ingredient.toString()) || 0;
                    needs.set(recipeItem.ingredient.toString(), currentNeeded + (recipeItem.amount * item.quantity));
                }
            }
        }

        // 3. Pre-Validation
        let totalCost = 0;
        for (const [ingredientId, amountNeeded] of needs.entries()) {
            const ingredient = await Ingredient.findById(ingredientId).session(session);
            if (!ingredient) {
                throw new InventoryError(`Ingredient not found: ${ingredientId}`);
            }
            if (ingredient.currentStock < amountNeeded) {
                throw new InventoryError(
                    `Insufficient Stock: ${ingredient.name} (Required: ${amountNeeded}, Available: ${ingredient.currentStock})`
                );
            }
            totalCost += amountNeeded * ingredient.costPerUnit;
        }

        // 4. Deduction
        for (const [ingredientId, amountNeeded] of needs.entries()) {
            await Ingredient.findByIdAndUpdate(
                ingredientId,
                { $inc: { currentStock: -amountNeeded } },
                { session, new: true }
            );
        }

        // 5. Update Order
        order.totalCost = totalCost;
        await order.save({ session });
        return totalCost;
    };

    const session = await mongoose.startSession();
    try {
        session.startTransaction();
        const totalCost = await executeLogic(session);
        await session.commitTransaction();
        console.log(`[Inventory] Order ${orderId} processed (Transaction). Total Cost: ${totalCost}`);
        return { success: true, totalCost };
    } catch (error) {
        await session.abortTransaction();

        // Code 20: Transaction numbers are only allowed on a replica set member
        if (error.code === 20 || error.message.includes('Transaction numbers are only allowed')) {
            console.warn('[Inventory] Transactions not supported (Standalone MongoDB). Retrying without transaction...');
            try {
                const totalCost = await executeLogic(null); // Retry without session
                return { success: true, totalCost, warning: 'Transaction disabled (Standalone Mode)' };
            } catch (retryError) {
                throw retryError;
            }
        }

        console.error(`[Inventory] Transaction Aborted: ${error.message}`);
        throw error;
    } finally {
        session.endSession();
    }
};

export const reportWastage = async (cafeId, ingredientId, amount, reason) => {
    // Single item update, no heavy transaction needed unless we want strict consistency with logs
    // But keeping it simple as per request, just correct logic

    const ingredient = await Ingredient.findOne({ _id: ingredientId, cafe: cafeId });
    if (!ingredient) {
        throw new InventoryError('Ingredient not found');
    }

    const costLoss = amount * ingredient.costPerUnit;

    const wastedItem = new WastedItem({
        cafe: cafeId,
        ingredient: ingredientId,
        amount,
        reason,
        costLoss
    });

    await wastedItem.save();

    // Deduct stock
    ingredient.currentStock -= amount;
    await ingredient.save();

    return wastedItem;
};

export default {
    processOrderInventory,
    reportWastage
};
