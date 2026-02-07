import { useState, useEffect, useRef } from "react";
import { X, Plus, ChevronDown, Pipette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  calculateContrastRatio,
  meetsWCAGAA,
  deduplicateColors,
  getPaletteSummary,
  isLightColor,
} from "@/lib/color-utils";

interface ColorPickerProps {
  productId: number;
  extractedColors: string[];
  selectedColors: string[];
  onColorSelect: (colors: string[]) => void;
  onExtractImage: (imageUrl: string) => void;
  onExtractImages?: (imageUrls: string[]) => void;
  allImages?: string[];
  maxColors?: number;
  previewImage?: string;
  disabled?: boolean;
}

/**
 * Color Picker Component for Admin Dashboard
 * Allows admins to:
 * - View extracted colors from product images
 * - Select colors to use for the product
 * - Add custom colors manually
 * - Preview color accessibility
 */
export function ColorPicker({
  productId,
  extractedColors,
  selectedColors,
  onColorSelect,
  onExtractImage,
  onExtractImages,
  allImages = [],
  maxColors = 6,
  previewImage,
  disabled = false,
}: ColorPickerProps) {
  const { toast } = useToast();
  const [showCustomColorInput, setShowCustomColorInput] = useState(false);
  const [customColorValue, setCustomColorValue] = useState("#000000");
  const [expandedColor, setExpandedColor] = useState<string | null>(null);
  const [accessibilityInfo, setAccessibilityInfo] = useState<
    Record<string, { contrast: number; meetsAA: boolean }>
  >({});
  const [hasEyeDropper, setHasEyeDropper] = useState(false);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  // Calculate accessibility info for selected colors
  useEffect(() => {
    const info: Record<string, { contrast: number; meetsAA: boolean }> = {};
    selectedColors.forEach((color) => {
      const contrast = calculateContrastRatio(color, "#FFFFFF");
      info[color] = {
        contrast: parseFloat(contrast.toFixed(2)),
        meetsAA: meetsWCAGAA(color, "#FFFFFF"),
      };
    });
    setAccessibilityInfo(info);
  }, [selectedColors]);

  // Detect EyeDropper availability (Chromium-based, secure context)
  useEffect(() => {
    const supported = typeof window !== "undefined" && "EyeDropper" in window;
    setHasEyeDropper(supported);
  }, []);

  const handlePickColor = async () => {
    if (disabled) return;
    // Try native EyeDropper when supported; fall back to color input picker
    if (hasEyeDropper) {
      try {
        // @ts-ignore - EyeDropper is experimental
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        const picked = result?.sRGBHex?.toUpperCase();
        if (picked) {
          addPickedColor(picked);
          return;
        }
      } catch (error) {
        console.error("Eyedropper failed:", error);
        toast({
          title: "Could not pick color",
          description: error instanceof Error ? error.message : "Try again",
          variant: "destructive",
        });
      }
    }

    // Fallback: open color input picker
    if (colorInputRef.current) {
      colorInputRef.current.click();
    }
  };

  const addPickedColor = (picked: string) => {
    const isDuplicate = selectedColors.includes(picked);
    if (isDuplicate) {
      toast({ title: "Color already selected", description: picked });
      return;
    }

    if (selectedColors.length >= maxColors) {
      toast({
        title: "Max colors reached",
        description: `You can select up to ${maxColors} colors per product`,
        variant: "destructive",
      });
      return;
    }

    const next = [...selectedColors, picked];
    onColorSelect(next);
    toast({ title: "Color picked", description: picked });
  };

  const handleColorInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.value?.toUpperCase();
    if (picked) {
      addPickedColor(picked);
    }
  };

  const handleColorToggle = (color: string) => {
    let newColors: string[];
    if (selectedColors.includes(color)) {
      newColors = selectedColors.filter((c) => c !== color);
    } else {
      if (selectedColors.length < maxColors) {
        newColors = [...selectedColors, color];
      } else {
        toast({
          title: "Max colors reached",
          description: `You can select up to ${maxColors} colors per product`,
          variant: "destructive",
        });
        return;
      }
    }
    onColorSelect(newColors);
  };

  const handleAddCustomColor = () => {
    if (!customColorValue.match(/^#[0-9A-F]{6}$/i)) {
      toast({
        title: "Invalid color",
        description: "Please enter a valid hex color (e.g., #FF5733)",
        variant: "destructive",
      });
      return;
    }

    if (selectedColors.includes(customColorValue.toUpperCase())) {
      toast({
        title: "Color already selected",
        description: "This color is already in your palette",
      });
      return;
    }

    if (selectedColors.length < maxColors) {
      onColorSelect([...selectedColors, customColorValue.toUpperCase()]);
      setCustomColorValue("#000000");
      setShowCustomColorInput(false);
      toast({
        title: "Color added",
        description: `${customColorValue.toUpperCase()} added to palette`,
      });
    } else {
      toast({
        title: "Max colors reached",
        description: `You can select up to ${maxColors} colors per product`,
        variant: "destructive",
      });
    }
  };

  const handleRemoveColor = (color: string) => {
    onColorSelect(selectedColors.filter((c) => c !== color));
  };

  const handleExtractFromImage = () => {
    // Prefer extracting from all provided images; fallback to preview image
    if (allImages.length > 0 && onExtractImages) {
      onExtractImages(allImages);
      return;
    }
    if (previewImage) {
      onExtractImage(previewImage);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hidden fallback color input for browsers without EyeDropper */}
      <input
        ref={colorInputRef}
        type="color"
        className="absolute h-0 w-0 opacity-0"
        onChange={handleColorInputChange}
        aria-hidden
        tabIndex={-1}
      />

      {/* Extracted Colors Section */}
      {extractedColors.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">
              Extracted Colors from Image
            </label>
            <div className="flex items-center gap-2">
              {hasEyeDropper && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handlePickColor}
                  disabled={disabled}
                  className="flex items-center gap-2"
                >
                  <Pipette className="h-4 w-4" /> Pick color
                </Button>
              )}
              {previewImage && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExtractFromImage}
                  disabled={disabled}
                >
                  Re-extract
                </Button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {extractedColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => !disabled && handleColorToggle(color)}
                disabled={disabled}
                className={`w-12 h-12 rounded-lg border-2 transition-all ${
                  selectedColors.includes(color)
                    ? "border-secondary shadow-lg scale-110"
                    : "border-gray-300 hover:border-gray-400"
                } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
      )}

      {/* Selected Colors Section */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className="block text-sm font-medium">
            Selected Colors ({selectedColors.length}/{maxColors})
          </label>
        </div>

        {selectedColors.length > 0 ? (
          <div className="space-y-2">
            {/* Color Grid */}
            <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
              {selectedColors.map((color) => (
                <div key={color} className="space-y-1">
                  <div
                    onClick={() => !disabled && setExpandedColor(expanded => expanded === color ? null : color)}
                    className={`w-full h-16 rounded-lg border-2 border-gray-300 transition-all cursor-pointer hover:border-secondary ${
                      expandedColor === color ? "ring-2 ring-secondary" : ""
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs font-mono text-muted-foreground">
                      {color}
                    </span>
                    <button
                      type="button"
                      onClick={() => !disabled && handleRemoveColor(color)}
                      disabled={disabled}
                      className="text-destructive hover:text-destructive/80 disabled:opacity-50"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Expanded Color Info */}
                  {expandedColor === color && (
                    <Card className="p-2 mt-2 text-xs space-y-1">
                      <div>
                        <p className="font-semibold">Accessibility</p>
                        <p>
                          Contrast: {accessibilityInfo[color]?.contrast.toFixed(2)}:1
                        </p>
                        <p
                          className={
                            accessibilityInfo[color]?.meetsAA
                              ? "text-green-600"
                              : "text-amber-600"
                          }
                        >
                          {accessibilityInfo[color]?.meetsAA
                            ? "✓ WCAG AA"
                            : "✗ Below AA"}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold">Brightness</p>
                        <p>
                          {isLightColor(color) ? "Light" : "Dark"}
                        </p>
                      </div>
                    </Card>
                  )}
                </div>
              ))}
            </div>

            {/* Color Summary Bar */}
            <div className="mt-3 p-2 bg-gray-50 rounded-lg flex gap-1">
              {getPaletteSummary({ selected: selectedColors, extracted: extractedColors, primary: selectedColors[0] || "#000000", secondary: selectedColors[1] || "#FFFFFF", accent: selectedColors[2] || "#EC4899" }, 5).map(
                (color) => (
                  <div
                    key={color}
                    className="flex-1 h-8 rounded"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                )
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-gray-50 rounded-lg text-center text-sm text-muted-foreground">
            No colors selected yet. Choose from extracted colors or add custom colors.
          </div>
        )}
      </div>

      {/* Custom Color Input */}
      <div className="space-y-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setShowCustomColorInput(!showCustomColorInput)}
          disabled={disabled || selectedColors.length >= maxColors}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Custom Color
        </Button>

        {showCustomColorInput && (
          <div className="flex gap-2 p-3 bg-gray-50 rounded-lg">
            <div className="flex-1 space-y-1">
              <Input
                type="color"
                value={customColorValue}
                onChange={(e) => setCustomColorValue(e.target.value)}
                disabled={disabled}
                className="h-10 cursor-pointer"
              />
              <Input
                type="text"
                value={customColorValue}
                onChange={(e) =>
                  setCustomColorValue(e.target.value.toUpperCase())
                }
                placeholder="#000000"
                disabled={disabled}
                className="text-sm"
              />
            </div>
            <div className="flex gap-1 items-end">
              <Button
                type="button"
                size="sm"
                onClick={handleAddCustomColor}
                disabled={disabled}
              >
                Add
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowCustomColorInput(false)}
                disabled={disabled}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700">
        <p className="font-semibold mb-1">💡 Color Tips</p>
        <ul className="space-y-1 list-disc list-inside">
          <li>Click extracted colors to add them to your selection</li>
          <li>Selected colors are shown with a pink border</li>
          <li>Click a color to view accessibility metrics</li>
          <li>Aim for colors with WCAG AA contrast (4.5:1+)</li>
        </ul>
      </div>
    </div>
  );
}
