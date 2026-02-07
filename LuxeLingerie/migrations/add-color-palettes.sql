-- Migration: Add product color palettes table
-- Stores per-product color extraction and selection data

CREATE TABLE IF NOT EXISTS product_color_palettes (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  extracted_colors TEXT[] DEFAULT '{}',
  selected_colors TEXT[] DEFAULT '{}',
  extraction_method TEXT DEFAULT 'vibrant',
  extraction_timestamp TIMESTAMP,
  contrast_scores JSONB,
  luminance_values JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX idx_product_color_palettes_product_id ON product_color_palettes(product_id);

-- Create color themes table for future global theming
CREATE TABLE IF NOT EXISTS color_themes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT FALSE,
  primary_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  accent_color TEXT NOT NULL,
  background_color TEXT NOT NULL,
  text_color TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_product_color_palettes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER product_color_palettes_updated_at
BEFORE UPDATE ON product_color_palettes
FOR EACH ROW
EXECUTE FUNCTION update_product_color_palettes_updated_at();

-- Add index for theme lookups
CREATE INDEX idx_color_themes_is_active ON color_themes(is_active);
