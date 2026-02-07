/**
 * Color Extraction Service
 * Extracts dominant colors from images using multiple algorithms
 * Includes accessibility validation and deduplication
 */

interface ExtractedColor {
  hex: string;
  rgb: { r: number; g: number; b: number };
  luminance: number;
  frequency: number; // How often this color appears
}

interface ExtractionResult {
  colors: ExtractedColor[];
  dominantColor: string;
  method: "vibrant" | "dominant" | "histogram";
}

/**
 * Convert hex to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
}

/**
 * Convert RGB to hex
 */
function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase()
  );
}

/**
 * Calculate relative luminance (for WCAG contrast calculation)
 * https://www.w3.org/TR/WCAG20/#relativeluminancedef
 */
export function calculateLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((x) => {
    x = x / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calculate WCAG contrast ratio between two colors
 * https://www.w3.org/TR/WCAG20/#contrast-ratiodef
 */
export function calculateContrastRatio(color1: string, color2: string): number {
  const lum1 = calculateLuminance(color1);
  const lum2 = calculateLuminance(color2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check if contrast ratio meets WCAG AA standard
 * AA standard: 4.5:1 for normal text, 3:1 for large text
 */
export function meetsWCAGAA(color1: string, color2: string): boolean {
  return calculateContrastRatio(color1, color2) >= 4.5;
}

/**
 * Check if contrast ratio meets WCAG AAA standard
 * AAA standard: 7:1 for normal text, 4.5:1 for large text
 */
export function meetsWCAGAAA(color1: string, color2: string): boolean {
  return calculateContrastRatio(color1, color2) >= 7;
}

/**
 * Calculate distance between two colors in RGB space (simple Euclidean distance)
 * Used for deduplication
 */
function colorDistance(color1: string, color2: string): number {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  const dr = rgb1.r - rgb2.r;
  const dg = rgb1.g - rgb2.g;
  const db = rgb1.b - rgb2.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Deduplicate similar colors
 * Colors closer than threshold (0-255) are considered duplicates
 */
export function deduplicateColors(
  colors: string[],
  threshold: number = 30
): string[] {
  if (colors.length === 0) return [];

  const unique: string[] = [colors[0]];

  for (let i = 1; i < colors.length; i++) {
    const isDuplicate = unique.some(
      (existing) => colorDistance(colors[i], existing) < threshold
    );
    if (!isDuplicate) {
      unique.push(colors[i]);
    }
  }

  return unique;
}

/**
 * Parse image canvas data and extract dominant colors
 * This is a client-side color extraction using canvas API
 */
export async function extractColorsFromImage(
  imageUrl: string,
  maxColors: number = 6
): Promise<ExtractionResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        // Create canvas and draw image
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        // Resize canvas for faster processing
        const size = 100;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);

        // Get image data
        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;

        // Extract all colors with frequency
        const colorMap = new Map<string, number>();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          // Skip transparent pixels
          if (a < 128) continue;

          // Quantize colors to reduce noise (using /16 for better precision than /10)
          const quantized = rgbToHex(
            Math.round(r / 16) * 16,
            Math.round(g / 16) * 16,
            Math.round(b / 16) * 16
          );

          colorMap.set(quantized, (colorMap.get(quantized) || 0) + 1);
        }

        // Convert to array and sort by frequency
        let colors = Array.from(colorMap.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([hex, frequency]) => ({
            hex,
            rgb: hexToRgb(hex),
            luminance: calculateLuminance(hex),
            frequency,
          }));

        // Keep more candidates to avoid dropping distinct accents like reds
        const candidateLimit = Math.min(colors.length, maxColors * 5);
        colors = colors.slice(0, candidateLimit);

        // Deduplicate similar colors (smaller threshold preserves distinct hues)
        const deduped = deduplicateColors(
          colors.map((c) => c.hex),
          25
        );

        // Map to canonical palette (handles near-duplicates and names)
        const canonicalValues = canonicalizeColors(deduped).slice(0, maxColors);
        const paletteHex = new Map(CANONICAL_PALETTE.map((p) => [p.value, p.hex]));

        const canonicalColors = canonicalValues.map((value) => {
          const hex = paletteHex.get(value) || value;
          return {
            hex,
            rgb: hexToRgb(hex),
            luminance: calculateLuminance(hex),
            frequency: 0,
          } as ExtractedColor;
        });

        resolve({
          colors: canonicalColors,
          dominantColor: canonicalColors[0]?.hex || "#000000",
          method: "dominant",
        });
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error(`Failed to load image: ${imageUrl}`));
    };

    img.src = imageUrl;
  });
}

/**
 * Validate color palette for accessibility
 * Returns warnings if colors don't meet contrast standards
 */
export function validateColorPalette(
  colors: string[],
  backgroundColor: string = "#FFFFFF",
  textColor: string = "#000000"
): {
  isAccessible: boolean;
  warnings: string[];
  contrastScores: Record<string, number>;
} {
  const warnings: string[] = [];
  const contrastScores: Record<string, number> = {};

  colors.forEach((color) => {
    const contrast = calculateContrastRatio(color, backgroundColor);
    contrastScores[color] = contrast;

    if (!meetsWCAGAA(color, backgroundColor)) {
      warnings.push(
        `Color ${color} has insufficient contrast (${contrast.toFixed(2)}:1) against background`
      );
    }
  });

  return {
    isAccessible: warnings.length === 0,
    warnings,
    contrastScores,
  };
}

/**
 * Generate a harmonious color palette from a base color
 * Using complementary, analogous, and triadic schemes
 */
export function generateHarmoniousPalette(baseColor: string): {
  complementary: string;
  analogous: string[];
  triadic: string[];
} {
  const rgb = hexToRgb(baseColor);

  // Simple color theory transformations
  // These are basic implementations; real color harmony is more complex

  // Complementary: opposite on color wheel (~180 degrees)
  const complementary = rgbToHex(255 - rgb.r, 255 - rgb.g, 255 - rgb.b);

  // Analogous: adjacent colors on color wheel (~30 degrees apart)
  const analogous = [
    rgbToHex(
      Math.max(0, rgb.r - 30),
      Math.max(0, rgb.g - 30),
      Math.max(0, rgb.b - 30)
    ),
    rgbToHex(
      Math.min(255, rgb.r + 30),
      Math.min(255, rgb.g + 30),
      Math.min(255, rgb.b + 30)
    ),
  ];

  // Triadic: 120 degrees apart
  const triadic = [
    rgbToHex(rgb.g, rgb.b, rgb.r),
    rgbToHex(rgb.b, rgb.r, rgb.g),
  ];

  return { complementary, analogous, triadic };
}

// Canonicalize a list of colors to the shared palette
export function canonicalizeColors(colors: string[]): string[] {
  const mapped = colors
    .map((c) => mapToCanonicalValue(c))
    .filter(Boolean) as string[];
  return Array.from(new Set(mapped));
}

function mapToCanonicalValue(color: string): string | null {
  if (!color) return null;
  const trimmed = color.trim();
  if (!trimmed) return null;

  const normalizedHex = isHexColor(trimmed) ? normalizeHex(trimmed) : null;

  // Name match
  const byName = CANONICAL_PALETTE.find(
    (p) => p.value.toLowerCase() === trimmed.toLowerCase() || p.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (byName) return byName.value;

  // Exact hex match
  if (normalizedHex) {
    const exactHex = CANONICAL_PALETTE.find((p) => normalizeHex(p.hex) === normalizedHex);
    if (exactHex) return exactHex.value;
  }

  // Nearest hex
  if (normalizedHex) {
    const rgb = hexToRgb(normalizedHex);
    let best = CANONICAL_PALETTE[0].value;
    let bestDist = Number.MAX_VALUE;
    for (const p of CANONICAL_PALETTE) {
      const dist = colorDistanceRgb(rgb, hexToRgb(normalizeHex(p.hex)));
      if (dist < bestDist) {
        bestDist = dist;
        best = p.value;
      }
    }
    return best;
  }

  return trimmed.toLowerCase();
}

function isHexColor(value: string): boolean {
  return /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(value.trim());
}

function normalizeHex(hex: string): string {
  let clean = hex.trim().replace('#', '').toLowerCase();
  if (clean.length === 3) {
    clean = clean.split('').map((ch) => ch + ch).join('');
  }
  return `#${clean}`;
}

function colorDistanceRgb(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

const CANONICAL_PALETTE = [
  { name: "Black", value: "black", hex: "#000000" },
  { name: "White", value: "white", hex: "#FFFFFF" },
  { name: "Nude", value: "nude", hex: "#F5E6D3" },
  { name: "Blush", value: "blush", hex: "#F4C2A1" },
  { name: "Burgundy", value: "burgundy", hex: "#800020" },
  { name: "Red", value: "red", hex: "#DC2626" },
  { name: "Pink", value: "pink", hex: "#EC4899" },
  { name: "Purple", value: "purple", hex: "#9333EA" },
  { name: "Blue", value: "blue", hex: "#3B82F6" },
  { name: "Green", value: "green", hex: "#10B981" },
  { name: "Gold", value: "gold", hex: "#F59E0B" },
  { name: "Silver", value: "silver", hex: "#9CA3AF" },
];

/**
 * Sort colors by luminance (light to dark)
 */
export function sortColorsByLuminance(colors: string[]): string[] {
  return [...colors].sort((a, b) => calculateLuminance(b) - calculateLuminance(a));
}

/**
 * Get contrasting text color (black or white) for a given background color
 */
export function getContrastingTextColor(backgroundColor: string): string {
  const luminance = calculateLuminance(backgroundColor);
  return luminance > 0.5 ? "#000000" : "#FFFFFF";
}
