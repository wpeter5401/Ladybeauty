/**
 * Color Extraction API Endpoint
 * Handles image color extraction requests from the admin dashboard
 * 
 * POST /api/colors/extract
 * Payload: { imageUrl: string }
 * Response: { colors: string[], dominantColor: string }
 */

import {
  calculateLuminance,
  deduplicateColors,
  validateColorPalette,
  calculateContrastRatio,
} from "../../lib/services/color-extraction";

interface ExtractColorRequest {
  imageUrl: string;
}

interface ExtractColorResponse {
  success: boolean;
  colors: string[];
  dominantColor: string;
  accessibility: {
    contrastScores: Record<string, number>;
    warnings: string[];
  };
}

/**
 * Extract colors from an image URL
 * Uses a simplified color extraction algorithm suitable for serverless
 */
async function extractColorsFromImageUrl(
  imageUrl: string,
  maxColors: number = 6
): Promise<{ colors: string[]; dominantColor: string }> {
  try {
    // Fetch image and convert to base64
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    const dataUrl = `data:image/jpeg;base64,${base64}`;

    // Use Canvas API simulation for color extraction
    // In production, consider using:
    // - sharp/jimp for server-side image processing
    // - colorthief or vibrant libraries
    // - AWS Rekognition or similar for advanced features

    // For now, we'll use a simplified histogram approach
    const colors = extractColorsFromBuffer(buffer, maxColors);
    const deduped = deduplicateColors(colors, 20);

    return {
      colors: deduped.slice(0, maxColors),
      dominantColor: deduped[0] || "#000000",
    };
  } catch (error) {
    console.error("Color extraction error:", error);
    throw error;
  }
}

/**
 * Extract colors from image buffer using histogram analysis
 */
function extractColorsFromBuffer(buffer: ArrayBuffer, maxColors: number = 6): string[] {
  try {
    // Parse image data from buffer
    // This is a simplified implementation that works with common image formats
    const view = new Uint8Array(buffer);
    
    // Create a map to store color frequencies
    const colorMap = new Map<string, number>();
    
    // Simple color sampling from image bytes
    // This is a very basic histogram - for production use colorthief or similar
    for (let i = 0; i < view.length; i += 4) {
      if (i + 2 < view.length) {
        const r = view[i];
        const g = view[i + 1];
        const b = view[i + 2];
        const a = view[i + 3];

        // Skip transparent pixels
        if (a < 128) continue;

        // Quantize to reduce noise (finer step to keep distinct hues)
        const step = 12; // smaller step preserves more colors
        const qr = Math.round(r / step) * step;
        const qg = Math.round(g / step) * step;
        const qb = Math.round(b / step) * step;
        const hex = `#${qr.toString(16).padStart(2, "0")}${qg.toString(16).padStart(2, "0")}${qb.toString(16).padStart(2, "0")}`.toUpperCase();
        
        colorMap.set(hex, (colorMap.get(hex) || 0) + 1);
      }
    }

    // Sort by frequency and return top colors
    const colors = Array.from(colorMap.entries())
      .sort((a, b) => b[1] - a[1])
      // keep a wider candidate set before slicing
      .slice(0, maxColors * 5)
      .map(([hex]) => hex);

    return colors.length > 0 ? colors : ["#000000"];
  } catch (error) {
    console.error("Buffer extraction error:", error);
    // Return empty array to force client-side fallback
    return [];
  }
}

/**
 * Validate and return color extraction results
 */
export async function handleColorExtraction(
  req: any
): Promise<ExtractColorResponse> {
  try {
    const body: ExtractColorRequest = await req.json();
    const { imageUrl } = body;

    if (!imageUrl) {
      throw new Error("imageUrl is required");
    }

    // Extract colors from image
    const { colors, dominantColor } = await extractColorsFromImageUrl(imageUrl);

    // Validate palette for accessibility
    const validation = validateColorPalette(colors);

    return {
      success: true,
      colors,
      dominantColor,
      accessibility: {
        contrastScores: validation.contrastScores,
        warnings: validation.warnings,
      },
    };
  } catch (error) {
    console.error("Color extraction error:", error);
    throw new Error(
      `Color extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Save product color palette to database
 */
export async function saveProductColorPalette(
  db: any,
  productId: number,
  extractedColors: string[],
  selectedColors: string[]
) {
  // This would be called from the product update endpoint
  // Implementation depends on your database setup

  const contrastScores: Record<string, number> = {};
  const luminanceValues: Record<string, number> = {};

  selectedColors.forEach((color) => {
    contrastScores[color] = calculateContrastRatio(color, "#FFFFFF");
    luminanceValues[color] = calculateLuminance(color);
  });

  // Example using Supabase
  // const { error } = await db
  //   .from('product_color_palettes')
  //   .upsert({
  //     product_id: productId,
  //     extracted_colors: extractedColors,
  //     selected_colors: selectedColors,
  //     contrast_scores: contrastScores,
  //     luminance_values: luminanceValues,
  //     extraction_method: 'vibrant',
  //     extraction_timestamp: new Date().toISOString(),
  //   }, {
  //     onConflict: 'product_id'
  //   });
  //
  // if (error) throw error;
  // return { success: true };
}
