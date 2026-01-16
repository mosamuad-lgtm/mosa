import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addInventoryMovement,
  getInventoryHistory,
  recordSale,
  getSalesHistory,
  getTotalSales,
  recordPurchase,
  getPurchasesHistory,
  getTotalPurchases,
  getDashboardStats,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ المنتجات ============
  products: router({
    list: protectedProcedure.query(() => getAllProducts()),
    
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getProductById(input.id)),
    
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        costPrice: z.number().positive(),
        sellingPrice: z.number().positive(),
        currentStock: z.number().nonnegative().optional(),
        minStockLevel: z.number().nonnegative().optional(),
      }))
      .mutation(({ input }) => createProduct(input)),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        costPrice: z.number().positive().optional(),
        sellingPrice: z.number().positive().optional(),
        currentStock: z.number().nonnegative().optional(),
        minStockLevel: z.number().nonnegative().optional(),
      }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return updateProduct(id, data);
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => deleteProduct(input.id)),
  }),

  // ============ المخزون ============
  inventory: router({
    history: protectedProcedure
      .input(z.object({ productId: z.number().optional() }).optional())
      .query(({ input }) => getInventoryHistory(input?.productId)),
    
    addMovement: protectedProcedure
      .input(z.object({
        productId: z.number(),
        type: z.enum(["in", "out"]),
        quantity: z.number().positive(),
        notes: z.string().optional(),
      }))
      .mutation(({ input }) => addInventoryMovement(input)),
  }),

  // ============ المبيعات ============
  sales: router({
    history: protectedProcedure
      .input(z.object({ productId: z.number().optional() }).optional())
      .query(({ input }) => getSalesHistory(input?.productId)),
    
    record: protectedProcedure
      .input(z.object({
        productId: z.number(),
        quantity: z.number().positive(),
        unitPrice: z.number().positive(),
      }))
      .mutation(({ input }) => recordSale(input)),
    
    total: protectedProcedure.query(() => getTotalSales()),
  }),

  // ============ المشتريات ============
  purchases: router({
    history: protectedProcedure
      .input(z.object({ productId: z.number().optional() }).optional())
      .query(({ input }) => getPurchasesHistory(input?.productId)),
    
    record: protectedProcedure
      .input(z.object({
        productId: z.number(),
        quantity: z.number().positive(),
        unitCost: z.number().positive(),
      }))
      .mutation(({ input }) => recordPurchase(input)),
    
    total: protectedProcedure.query(() => getTotalPurchases()),
  }),

  // ============ الإحصائيات ============
  stats: router({
    dashboard: protectedProcedure.query(() => getDashboardStats()),
  }),
});

export type AppRouter = typeof appRouter;
