import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import type { Product } from '../../shared/schema';
import { products } from '../../shared/schema';

// Product color palette table - stores extracted and selected colors per product
export const productColorPalettes = pgTable("product_color_palettes", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }),
  // Extracted colors from image analysis (array of hex codes)
  extractedColors: text("extracted_colors").array().default([]),
  // Admin-selected colors to use (array of hex codes)
  selectedColors: text("selected_colors").array().default([]),
  // Metadata about extraction
  extractionMethod: text("extraction_method").default("vibrant"), // vibrant, kmeans, dominant, etc.
  extractionTimestamp: timestamp("extraction_timestamp"),
  // Accessibility metrics
  contrastScores: jsonb("contrast_scores"), // {hex: score}
  luminanceValues: jsonb("luminance_values"), // {hex: luminance}
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Global color theme for branding
export const colorThemes = pgTable("color_themes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").default(false),
  primaryColor: text("primary_color").notNull(),
  secondaryColor: text("secondary_color").notNull(),
  accentColor: text("accent_color").notNull(),
  backgroundColor: text("background_color").notNull(),
  textColor: text("text_color").notNull(),
  metadata: jsonb("metadata"), // Additional theme metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Zod schemas for validation
export const insertProductColorPaletteSchema = createInsertSchema(productColorPalettes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertColorThemeSchema = createInsertSchema(colorThemes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type ProductColorPalette = typeof productColorPalettes.$inferSelect;
export type InsertProductColorPalette = z.infer<typeof insertProductColorPaletteSchema>;
export type ColorTheme = typeof colorThemes.$inferSelect;
export type InsertColorTheme = z.infer<typeof insertColorThemeSchema>;
