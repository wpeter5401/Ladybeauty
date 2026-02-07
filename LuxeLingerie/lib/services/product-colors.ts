/**
 * Product Color Management API
 * POST /api/products/[id]/colors - Save product colors
 * GET /api/products/[id]/colors - Get product colors
 */

import { getSupabaseAdmin } from "../db/supabase";
import { calculateLuminance, calculateContrastRatio } from "./color-extraction";

export async function saveProductColors(
  productId: number,
  extractedColors: string[] = [],
  selectedColors: string[] = []
) {
  try {
    const supabase = getSupabaseAdmin();
    const contrastScores: Record<string, number> = {};
    const luminanceValues: Record<string, number> = {};

    selectedColors.forEach((color) => {
      contrastScores[color] = parseFloat(calculateContrastRatio(color, "#FFFFFF").toFixed(2));
      luminanceValues[color] = calculateLuminance(color);
    });

    // Save to database using Supabase
    // This assumes you have a product_color_palettes table
    const { data, error } = await supabase
      .from("product_color_palettes")
      .upsert(
        {
          product_id: productId,
          extracted_colors: extractedColors,
          selected_colors: selectedColors,
          extraction_method: "vibrant",
          extraction_timestamp: new Date().toISOString(),
          contrast_scores: contrastScores,
          luminance_values: luminanceValues,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "product_id",
        }
      );

    if (error) throw error;

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Error saving product colors:", error);
    throw error;
  }
}

export async function getProductColors(productId: number) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("product_color_palettes")
      .select("*")
      .eq("product_id", productId)
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows returned (not an error in this case)
      throw error;
    }

    return {
      success: true,
      data: data || {
        product_id: productId,
        extracted_colors: [],
        selected_colors: [],
        contrast_scores: {},
        luminance_values: {},
      },
    };
  } catch (error) {
    console.error("Error fetching product colors:", error);
    throw error;
  }
}

export async function deleteProductColors(productId: number) {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("product_color_palettes")
      .delete()
      .eq("product_id", productId);

    if (error) throw error;

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error deleting product colors:", error);
    throw error;
  }
}
