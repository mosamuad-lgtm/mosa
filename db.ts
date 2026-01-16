import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, products, inventory, sales, purchases, Product, Sale, Purchase, Inventory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ المنتجات ============

export async function getAllProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).orderBy(desc(products.createdAt));
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createProduct(data: {
  name: string;
  description?: string;
  costPrice: number;
  sellingPrice: number;
  currentStock?: number;
  minStockLevel?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(products).values({
    name: data.name,
    description: data.description,
    costPrice: data.costPrice,
    sellingPrice: data.sellingPrice,
    currentStock: data.currentStock ?? 0,
    minStockLevel: data.minStockLevel ?? 10,
  });
  
  return result;
}

export async function updateProduct(id: number, data: Partial<{
  name: string;
  description: string;
  costPrice: number;
  sellingPrice: number;
  currentStock: number;
  minStockLevel: number;
}>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(products).set(data).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.delete(products).where(eq(products.id, id));
}

// ============ المخزون ============

export async function addInventoryMovement(data: {
  productId: number;
  type: "in" | "out";
  quantity: number;
  notes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // إضافة حركة المخزون
  await db.insert(inventory).values({
    productId: data.productId,
    type: data.type,
    quantity: data.quantity,
    notes: data.notes,
  });

  // تحديث الكمية الحالية للمنتج
  const product = await getProductById(data.productId);
  if (product) {
    const newStock = data.type === "in" 
      ? product.currentStock + data.quantity 
      : product.currentStock - data.quantity;
    
    await updateProduct(data.productId, { currentStock: Math.max(0, newStock) });
  }
}

export async function getInventoryHistory(productId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  if (productId) {
    return db.select().from(inventory).where(eq(inventory.productId, productId)).orderBy(desc(inventory.createdAt));
  }
  
  return db.select().from(inventory).orderBy(desc(inventory.createdAt));
}

// ============ المبيعات ============

export async function recordSale(data: {
  productId: number;
  quantity: number;
  unitPrice: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const product = await getProductById(data.productId);
  if (!product) throw new Error("Product not found");
  
  const totalAmount = data.quantity * data.unitPrice;
  const totalCost = data.quantity * product.costPrice;
  const profit = totalAmount - totalCost;
  
  // تسجيل البيع
  await db.insert(sales).values({
    productId: data.productId,
    quantity: data.quantity,
    unitPrice: data.unitPrice,
    totalAmount,
    profit,
  });
  
  // تحديث المخزون
  await addInventoryMovement({
    productId: data.productId,
    type: "out",
    quantity: data.quantity,
    notes: `بيع - ${data.quantity} وحدة`,
  });
}

export async function getSalesHistory(productId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  if (productId) {
    return db.select().from(sales).where(eq(sales.productId, productId)).orderBy(desc(sales.createdAt));
  }
  
  return db.select().from(sales).orderBy(desc(sales.createdAt));
}

export async function getTotalSales() {
  const db = await getDb();
  if (!db) return { totalAmount: 0, totalProfit: 0, totalQuantity: 0 };
  
  const result = await db.select().from(sales);
  
  return {
    totalAmount: result.reduce((sum, s) => sum + s.totalAmount, 0),
    totalProfit: result.reduce((sum, s) => sum + s.profit, 0),
    totalQuantity: result.reduce((sum, s) => sum + s.quantity, 0),
  };
}

// ============ المشتريات ============

export async function recordPurchase(data: {
  productId: number;
  quantity: number;
  unitCost: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const totalCost = data.quantity * data.unitCost;
  
  // تسجيل المشتراة
  await db.insert(purchases).values({
    productId: data.productId,
    quantity: data.quantity,
    unitCost: data.unitCost,
    totalCost,
  });
  
  // تحديث المخزون
  await addInventoryMovement({
    productId: data.productId,
    type: "in",
    quantity: data.quantity,
    notes: `شراء - ${data.quantity} وحدة`,
  });
}

export async function getPurchasesHistory(productId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  if (productId) {
    return db.select().from(purchases).where(eq(purchases.productId, productId)).orderBy(desc(purchases.createdAt));
  }
  
  return db.select().from(purchases).orderBy(desc(purchases.createdAt));
}

export async function getTotalPurchases() {
  const db = await getDb();
  if (!db) return { totalCost: 0, totalQuantity: 0 };
  
  const result = await db.select().from(purchases);
  
  return {
    totalCost: result.reduce((sum, p) => sum + p.totalCost, 0),
    totalQuantity: result.reduce((sum, p) => sum + p.quantity, 0),
  };
}

// ============ الإحصائيات ============

export async function getDashboardStats() {
  const sales = await getTotalSales();
  const purchases = await getTotalPurchases();
  const allProducts = await getAllProducts();
  
  const lowStockProducts = allProducts.filter(p => p.currentStock <= p.minStockLevel);
  
  return {
    totalProducts: allProducts.length,
    totalRevenue: sales.totalAmount,
    totalProfit: sales.totalProfit,
    totalCost: purchases.totalCost,
    totalSalesQuantity: sales.totalQuantity,
    totalPurchasesQuantity: purchases.totalQuantity,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
  };
}
