/**
 * Client-side color utilities
 * Handles color operations, CSS variable generation, and theme application
 */

export interface ColorPalette {
  extracted: string[];
  selected: string[];
  primary: string;
  secondary: string;
  accent: string;
}

/**
 * Generate CSS variables from a color palette
 * Returns object suitable for inline styles
 */
export function generateCSSVariables(palette: ColorPalette): Record<string, string> {
  const variables: Record<string, string> = {};

  // Primary brand colors
  variables["--color-primary"] = palette.primary || palette.selected[0] || "#000000";
  variables["--color-secondary"] = palette.secondary || palette.selected[1] || "#FFFFFF";
  variables["--color-accent"] = palette.accent || palette.selected[2] || "#EC4899";

  // Product-specific colors
  palette.selected.forEach((color, index) => {
    variables[`--color-product-${index}`] = color;
  });

  return variables;
}

/**
 * Apply CSS variables to a DOM element
 */
export function applyCSSVariables(
  element: HTMLElement | null,
  variables: Record<string, string>
): void {
  if (!element) return;

  Object.entries(variables).forEach(([key, value]) => {
    element.style.setProperty(key, value);
  });
}

/**
 * Generate linear gradient from color palette
 */
export function generateGradient(
  colors: string[],
  direction: "to right" | "to bottom" | "135deg" = "to right"
): string {
  if (colors.length === 0) return "transparent";
  if (colors.length === 1) return colors[0];

  return `linear-gradient(${direction}, ${colors.join(", ")})`;
}

/**
 * Create a CSS class string for dynamic colors
 */
export function getColorClassName(colorValue: string): string {
  // Remove # and convert to lowercase for use as class name
  const cleanColor = colorValue.replace("#", "").toLowerCase();
  return `color-${cleanColor}`;
}

/**
 * Convert color palette to Tailwind-compatible format
 * Useful for applying colors via utility classes
 */
export function generateTailwindColorMap(
  palettes: Record<string, ColorPalette>
): Record<string, Record<string, string>> {
  const colorMap: Record<string, Record<string, string>> = {};

  Object.entries(palettes).forEach(([productId, palette]) => {
    palette.selected.forEach((color, index) => {
      const key = `product-${productId}-color-${index}`;
      colorMap[key] = {
        DEFAULT: color,
        "50": adjustBrightness(color, 50),
        "100": adjustBrightness(color, 30),
        "200": adjustBrightness(color, 20),
        "300": adjustBrightness(color, 10),
        "400": color,
        "500": color,
        "600": adjustBrightness(color, -10),
        "700": adjustBrightness(color, -20),
        "800": adjustBrightness(color, -30),
        "900": adjustBrightness(color, -50),
      };
    });
  });

  return colorMap;
}

/**
 * Adjust brightness of a color
 * percentage: -100 to 100 (negative = darker, positive = lighter)
 */
export function adjustBrightness(hex: string, percentage: number): string {
  const rgb = hexToRgb(hex);
  const factor = 1 + percentage / 100;

  const r = Math.max(0, Math.min(255, Math.round(rgb.r * factor)));
  const g = Math.max(0, Math.min(255, Math.round(rgb.g * factor)));
  const b = Math.max(0, Math.min(255, Math.round(rgb.b * factor)));

  return rgbToHex(r, g, b);
}

/**
 * Get shade of a color
 * 0 = original, -1 = darker, 1 = lighter
 */
export function getColorShade(hex: string, shade: number): string {
  if (shade === 0) return hex;
  return adjustBrightness(hex, shade * 15);
}

/**
 * Create a color swatch element
 */
export function createColorSwatch(
  color: string,
  size: number = 40,
  withBorder: boolean = true
): HTMLDivElement {
  const div = document.createElement("div");
  div.style.width = `${size}px`;
  div.style.height = `${size}px`;
  div.style.backgroundColor = color;
  div.style.borderRadius = "4px";
  if (withBorder) {
    div.style.border = "2px solid #e5e7eb";
  }
  div.title = color;
  return div;
}

// Helper functions from color-extraction.ts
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

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase()
  );
}

/**
 * Format color value for display
 */
export function formatColorValue(hex: string): string {
  return hex.toUpperCase();
}

/**
 * Check if a color is light or dark
 */
export function isLightColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return brightness > 128;
}

/**
 * Get a palette summary (primary colors for quick preview)
 */
export function getPaletteSummary(palette: ColorPalette, maxColors: number = 3): string[] {
  return palette.selected.slice(0, maxColors);
}

/**
 * Calculate relative luminance per WCAG 2.0
 * https://www.w3.org/TR/WCAG20/#relativeluminancedef
 */
export function calculateLuminance(rgb: { r: number; g: number; b: number }): number {
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(value => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calculate contrast ratio between two colors per WCAG 2.0
 * https://www.w3.org/TR/WCAG20/#contrast-ratiodef
 */
export function calculateContrastRatio(hex1: string, hex2: string): number {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);

  const lum1 = calculateLuminance(rgb1);
  const lum2 = calculateLuminance(rgb2);

  const lighterLum = Math.max(lum1, lum2);
  const darkerLum = Math.min(lum1, lum2);

  return (lighterLum + 0.05) / (darkerLum + 0.05);
}

/**
 * Check if a color pair meets WCAG AA accessibility standards (4.5:1)
 */
export function meetsWCAGAA(hex1: string, hex2: string): boolean {
  const ratio = calculateContrastRatio(hex1, hex2);
  return ratio >= 4.5;
}

/**
 * Check if a color pair meets WCAG AAA accessibility standards (7:1)
 */
export function meetsWCAGAAA(hex1: string, hex2: string): boolean {
  const ratio = calculateContrastRatio(hex1, hex2);
  return ratio >= 7;
}

/**
 * Remove similar/duplicate colors using Euclidean distance
 * Colors within threshold are considered duplicates
 */
export function deduplicateColors(colors: string[], threshold: number = 30): string[] {
  const seen: string[] = [];

  for (const color of colors) {
    const rgb1 = hexToRgb(color);
    let isDuplicate = false;

    for (const seenColor of seen) {
      const rgb2 = hexToRgb(seenColor);
      const distance = Math.sqrt(
        Math.pow(rgb1.r - rgb2.r, 2) +
          Math.pow(rgb1.g - rgb2.g, 2) +
          Math.pow(rgb1.b - rgb2.b, 2)
      );

      if (distance < threshold) {
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      seen.push(color);
    }
  }

  return seen;
}
