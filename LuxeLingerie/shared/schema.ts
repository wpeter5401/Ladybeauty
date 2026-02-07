import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  phone: text("phone"),
  isAdmin: boolean("is_admin").default(false),
  allowMarketingUpdates: boolean("allow_marketing_updates").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(), // Price in KSh (whole number)
  salePrice: integer("sale_price"), // Sale price in KSh (whole number)
  images: text("images").array().notNull(), // Array of image URLs
  sizes: text("sizes").array().notNull(), // Available sizes
  colors: text("colors").array().notNull(), // Available colors
  moods: text("moods").array().notNull(), // Mood categories (sassy, sexy, romantic, elegant)
  category: text("category").notNull(), // Product category
  in_stock: boolean("in_stock").default(true),
  featured: boolean("featured").default(false),
  tags: text("tags").array().default([]), // Additional tags
  createdAt: timestamp("created_at").defaultNow(),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  whatsappNumber: text("whatsapp_number"), // Global WhatsApp business number
  mpesaPaybill: text("mpesa_paybill"), // M-Pesa Paybill number
  mpesaTill: text("mpesa_till"), // M-Pesa Till number
  mpesaPhone: text("mpesa_phone"), // M-Pesa phone number for manual payments
  mpesaAccountName: text("mpesa_account_name"), // Account name for reference
  socialLinks: jsonb("social_links"), // Global social media links
  companyInfo: jsonb("company_info"), // Company information
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const wishlistItems = pgTable("wishlist", {
  id: serial("id").primaryKey(),
  userId: text("user_id"), // References auth.users(id) - UUID
  productId: integer("product_id").references(() => products.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  message: text("message").notNull(),
  response: text("response").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  image_url: text("image_url").notNull(),
  button_text: text("button_text"),
  button_link: text("button_link"),
  is_active: boolean("is_active").default(true),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  orderNumber: text("order_number").notNull().unique(),
  status: text("status").notNull().default("pending"), // pending, confirmed, shipped, delivered, cancelled
  totalAmount: integer("total_amount").notNull(), // Amount in KSh (whole number)
  items: jsonb("items").notNull(), // Array of order items
  shippingAddress: jsonb("shipping_address"),
  deliveryAddress: jsonb("delivery_address"),
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  guestPhone: text("guest_phone"),
  guestOrderTrackingId: text("guest_order_tracking_id"),
  paymentMethod: text("payment_method").notNull(), // mpesa_auto, mpesa_manual, card, etc.
  paymentStatus: text("payment_status").notNull().default("pending"), // pending, paid, failed, awaiting_confirmation
  mpesaReceiptNumber: text("mpesa_receipt_number"), // M-Pesa transaction code
  phone: text("phone"), // Phone number used for this order
  notes: text("notes"),
  adminNotes: text("admin_notes"), // Internal admin notes for reconciliation
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  phone: true,
  allowMarketingUpdates: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export const insertSettingsSchema = createInsertSchema(settings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWishlistItemSchema = createInsertSchema(wishlistItems).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertBannerSchema = createInsertSchema(banners).omit({
  id: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type InsertWishlistItem = z.infer<typeof insertWishlistItemSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type Banner = typeof banners.$inferSelect;
export type InsertBanner = z.infer<typeof insertBannerSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
