import React, { createContext, useContext, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";

interface ProductColorsData {
  productId: number;
  extractedColors: string[];
  selectedColors: string[];
  contrastScores: Record<string, number>;
  luminanceValues: Record<string, number>;
}

interface ColorContextType {
  getProductColors: (productId: number) => Promise<ProductColorsData | null>;
  saveProductColors: (data: ProductColorsData) => Promise<boolean>;
  getAvailableColors: () => Promise<string[]>;
}

const ColorContext = createContext<ColorContextType | null>(null);

export function ColorProvider({ children }: { children: React.ReactNode }) {
  const getProductColors = useCallback(
    async (productId: number): Promise<ProductColorsData | null> => {
      try {
        const { data, error } = await supabase
          .from("product_color_palettes")
          .select("*")
          .eq("product_id", productId)
          .single();

        if (error && error.code !== "PGRST116") {
          throw error;
        }

        if (!data) return null;

        return {
          productId: data.product_id,
          extractedColors: data.extracted_colors || [],
          selectedColors: data.selected_colors || [],
          contrastScores: data.contrast_scores || {},
          luminanceValues: data.luminance_values || {},
        };
      } catch (error) {
        console.error("Error fetching product colors:", error);
        return null;
      }
    },
    []
  );

  const saveProductColors = useCallback(
    async (data: ProductColorsData): Promise<boolean> => {
      try {
        const { error } = await supabase
          .from("product_color_palettes")
          .upsert(
            {
              product_id: data.productId,
              extracted_colors: data.extractedColors,
              selected_colors: data.selectedColors,
              contrast_scores: data.contrastScores,
              luminance_values: data.luminanceValues,
              updated_at: new Date().toISOString(),
            },
            {
              onConflict: "product_id",
            }
          );

        if (error) throw error;
        return true;
      } catch (error) {
        console.error("Error saving product colors:", error);
        return false;
      }
    },
    []
  );

  const getAvailableColors = useCallback(async (): Promise<string[]> => {
    try {
      const { data, error } = await supabase
        .from("product_color_palettes")
        .select("selected_colors")
        .not("selected_colors", "is", null);

      if (error) throw error;

      const uniqueColors = new Set<string>();
      data?.forEach((row) => {
        row.selected_colors?.forEach((color: string) => {
          uniqueColors.add(color);
        });
      });

      return Array.from(uniqueColors).sort();
    } catch (error) {
      console.error("Error fetching available colors:", error);
      return [];
    }
  }, []);

  return (
    <ColorContext.Provider value={{ getProductColors, saveProductColors, getAvailableColors }}>
      {children}
    </ColorContext.Provider>
  );
}

export function useColor() {
  const context = useContext(ColorContext);
  if (!context) {
    throw new Error("useColor must be used within ColorProvider");
  }
  return context;
}
