import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { extractColorsFromImage, canonicalizeColors } from "../../../lib/services/color-extraction";

interface ExtractedColor {
  hex: string;
  rgb: string;
  luminance: number;
}

interface UseProductColorsOptions {
  productId: number;
  initialExtractedColors?: string[];
  initialSelectedColors?: string[];
  maxColors?: number;
}

/**
 * Hook for managing product colors
 * Handles extraction, selection, and persistence
 */
export function useProductColors({
  productId,
  initialExtractedColors = [],
  initialSelectedColors = [],
  maxColors = 6,
}: UseProductColorsOptions) {
  const { toast } = useToast();
  const [extractedColors, setExtractedColors] = useState<string[]>(initialExtractedColors);
  const [selectedColors, setSelectedColors] = useState<string[]>(initialSelectedColors);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  /**
   * Extract colors from multiple image URLs
   * Combines colors from all images and deduplicates
   */
  const extractColorsFromMultiple = useCallback(
    async (imageUrls: string[]) => {
      if (imageUrls.length === 0) return null;

      setIsExtracting(true);
      try {
        const allColors: Set<string> = new Set();

        // Extract from all images in parallel
        const extractionPromises = imageUrls.map(async (imageUrl) => {
          try {
            // Try client-side extraction first (works for both local and remote)
            const result = await extractColorsFromImage(imageUrl, maxColors);
            return result.colors.map((c) => c.hex);
          } catch (clientError) {
            console.warn(`Client-side extraction failed for ${imageUrl}, trying API:`, clientError);
            
            // Fallback to API for remote URLs only
            const isLocalImage = imageUrl.startsWith("blob:") || imageUrl.startsWith("data:");
            if (isLocalImage) {
              // If local extraction failed, return empty and log error
              console.error(`Failed to extract from local image:`, clientError);
              return [];
            }

            try {
              const response = await fetch("/api/colors/extract", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ imageUrl }),
              });

              if (!response.ok) {
                console.error(`API extraction failed with status ${response.status}`);
                return [];
              }
              const result = await response.json();
              // Only use API result if it has valid colors
              return result.colors && Array.isArray(result.colors) ? result.colors : [];
            } catch (apiError) {
              console.error(`API extraction also failed:`, apiError);
              return [];
            }
          }
        });

        const results = await Promise.all(extractionPromises);
        results.forEach((colors) => {
          (colors as string[]).forEach((color) => allColors.add(color));
        });

        const canonical = canonicalizeColors(Array.from(allColors)).slice(0, maxColors);
        setExtractedColors(canonical);

        toast({
          title: "Colors extracted",
          description: `Found ${canonical.length} unique dominant colors from ${imageUrls.length} image(s)`,
        });

        return { colors: canonical };
      } catch (error) {
        toast({
          title: "Extraction failed",
          description:
            error instanceof Error ? error.message : "Could not extract colors",
          variant: "destructive",
        });
        console.error("Color extraction error:", error);
        return null;
      } finally {
        setIsExtracting(false);
      }
    },
    [maxColors, toast]
  );

  /**
   * Extract colors from an image URL via API
   */
  const extractColors = useCallback(
    async (imageUrl: string) => {
      return extractColorsFromMultiple([imageUrl]);
    },
    [extractColorsFromMultiple]
  );

  /**
   * Update selected colors
   */
  const updateSelectedColors = useCallback((colors: string[]) => {
    if (colors.length > maxColors) {
      toast({
        title: "Too many colors",
        description: `Maximum ${maxColors} colors allowed`,
        variant: "destructive",
      });
      return;
    }
    setSelectedColors(colors);
  }, [maxColors, toast]);

  /**
   * Save colors to backend
   */
  const saveColors = useCallback(async () => {
    if (selectedColors.length === 0) {
      toast({
        title: "No colors selected",
        description: "Please select at least one color",
        variant: "destructive",
      });
      return false;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/products/${productId}/colors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          extractedColors,
          selectedColors,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save colors");
      }

      toast({
        title: "Colors saved",
        description: "Product colors updated successfully",
      });
      return true;
    } catch (error) {
      toast({
        title: "Save failed",
        description:
          error instanceof Error ? error.message : "Could not save colors",
        variant: "destructive",
      });
      console.error("Save error:", error);
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [productId, extractedColors, selectedColors, toast]);

  /**
   * Reset to initial colors
   */
  const resetColors = useCallback(() => {
    setExtractedColors(initialExtractedColors);
    setSelectedColors(initialSelectedColors);
  }, [initialExtractedColors, initialSelectedColors]);

  /**
   * Clear all colors
   */
  const clearColors = useCallback(() => {
    setExtractedColors([]);
    setSelectedColors([]);
  }, []);

  return {
    extractedColors,
    selectedColors,
    isExtracting,
    isSaving,
    extractColors,
    extractColorsFromMultiple,
    updateSelectedColors,
    saveColors,
    resetColors,
    clearColors,
  };
}
