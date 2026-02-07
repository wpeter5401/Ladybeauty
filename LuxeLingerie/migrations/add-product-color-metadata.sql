-- Migration: Add color metadata to products table
-- This allows storing product-specific color preferences

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS color_metadata JSONB;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_products_color_metadata ON products USING GIN(color_metadata);

-- Add a column to track if product colors have been extracted
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS colors_extracted BOOLEAN DEFAULT FALSE;
