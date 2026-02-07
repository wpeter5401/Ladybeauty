import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ProductFilters } from "@/pages/home";
import { MOOD_OPTIONS, SIZE_OPTIONS, COLOR_OPTIONS, PRICE_RANGE, SORT_OPTIONS } from "@/lib/constants";
import { deduplicateColors } from "@/lib/color-utils";

interface FiltersSidebarProps {
  filters: ProductFilters;
  onFilterChange: (filters: ProductFilters) => void;
  sortBy?: string;
  onSortChange?: (sort: string) => void;
}

export default function FiltersSidebar({ filters, onFilterChange, sortBy = "featured", onSortChange }: FiltersSidebarProps) {
  const [priceRange, setPriceRange] = useState<[number, number]>(
    filters.priceRange || PRICE_RANGE
  );

  // Fetch dynamic colors from API (fallback to constants)
  const { data: dynamicColors } = useQuery<string[]>({
    queryKey: ["/api/products/colors"],
    queryFn: async () => {
      const res = await fetch("/api/products/colors");
      if (!res.ok) throw new Error("Failed to load colors");
      return res.json();
    },
  });

  const { data: priceRangeData } = useQuery<{ min: number; max: number }>({
    queryKey: ["/api/products/price-range"],
    queryFn: async () => {
      const res = await fetch("/api/products/price-range");
      if (!res.ok) throw new Error("Failed to load price range");
      return res.json();
    },
  });

  useEffect(() => {
    if (priceRangeData && !filters.priceRange) {
      const min = priceRangeData.min ?? PRICE_RANGE[0];
      const max = priceRangeData.max ?? PRICE_RANGE[1];
      setPriceRange([min, max]);
    }
  }, [priceRangeData, filters.priceRange]);

  const mergedColors = (() => {
    const sourceValues = (dynamicColors && dynamicColors.length > 0)
      ? dynamicColors
      : COLOR_OPTIONS.map((c) => c.value);

    const mapped: Array<{ name: string; value: string; hex: string; isFallback?: boolean }> = sourceValues.map((value) => {
      const match = COLOR_OPTIONS.find(c => c.value.toLowerCase() === value.toLowerCase());
      return match || { name: value, value, hex: "#e5e7eb", isFallback: true };
    });

    // De-duplicate exact values
    const uniqueByValue = Array.from(
      new Map(mapped.map((c) => [c.value.toLowerCase(), c])).values()
    );

    // Merge near-identical colors by hex distance (skip fallback gray)
    const hexCandidates = uniqueByValue
      .filter((c) => !(c.isFallback ?? false))
      .map((c) => c.hex);

    const dedupedHex = deduplicateColors(hexCandidates, 28);
    const keepHex = new Set(dedupedHex.map((hex) => hex.toLowerCase()));

    return uniqueByValue.filter((c) => (c.isFallback ?? false) || keepHex.has(c.hex.toLowerCase()));
  })();

  const handleMoodChange = (mood: string, checked: boolean) => {
    const currentMoods = filters.moods || [];
    const newMoods = checked 
      ? [...currentMoods, mood]
      : currentMoods.filter(m => m !== mood);
    
    onFilterChange({ moods: newMoods.length > 0 ? newMoods : undefined });
  };

  const handleSizeChange = (size: string) => {
    const currentSizes = filters.sizes || [];
    const newSizes = currentSizes.includes(size)
      ? currentSizes.filter(s => s !== size)
      : [...currentSizes, size];
    
    onFilterChange({ sizes: newSizes.length > 0 ? newSizes : undefined });
  };

  const handleColorChange = (color: string) => {
    const currentColors = filters.colors || [];
    const newColors = currentColors.includes(color)
      ? currentColors.filter(c => c !== color)
      : [...currentColors, color];
    
    onFilterChange({ colors: newColors.length > 0 ? newColors : undefined });
  };

  const handlePriceRangeChange = (value: number[]) => {
    const [rawMin, rawMax] = value;
    const minVal = priceRangeData?.min ?? PRICE_RANGE[0];
    const maxVal = priceRangeData?.max ?? PRICE_RANGE[1];

    // Clamp within dynamic bounds and prevent crossover
    const nextMin = Math.max(minVal, Math.min(rawMin, rawMax));
    const nextMax = Math.min(maxVal, Math.max(rawMax, nextMin));

    const range: [number, number] = [nextMin, nextMax];
    setPriceRange(range);
    onFilterChange({ priceRange: range });
  };

  const clearFilters = () => {
    const min = priceRangeData?.min ?? PRICE_RANGE[0];
    const max = priceRangeData?.max ?? PRICE_RANGE[1];
    setPriceRange([min, max]);
    onFilterChange({});
  };

  return (
    <Card className="sticky top-24 luxury-shadow">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-display text-xl">Filters</CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={clearFilters}
              className="text-xs"
            >
              Clear All
            </Button>
          </div>
          
          {/* Sort Dropdown */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Sort By</label>
            <Select value={sortBy} onValueChange={(val) => onSortChange?.(val)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[calc(100vh-300px)] md:h-auto">
          <div className="px-6 py-4">
            <Accordion type="multiple" defaultValue={["mood", "size", "color", "price"]} className="w-full">
          
          {/* Mood Filter */}
          <AccordionItem value="mood">
            <AccordionTrigger className="py-4 text-base font-medium">
              Mood ({filters.moods?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-3">
                {MOOD_OPTIONS.map(({ value, label, emoji }) => (
                  <div key={value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`mood-${value}`}
                      checked={filters.moods?.includes(value) || false}
                      onCheckedChange={(checked) => 
                        handleMoodChange(value, checked as boolean)
                      }
                    />
                    <label 
                      htmlFor={`mood-${value}`}
                      className="text-sm cursor-pointer flex items-center space-x-2"
                    >
                      <span>{emoji}</span>
                      <span>{label}</span>
                    </label>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Size Filter */}
          <AccordionItem value="size">
            <AccordionTrigger className="py-4 text-base font-medium">
              Size ({filters.sizes?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="grid grid-cols-3 gap-2">
                {SIZE_OPTIONS.map(size => (
                  <Button
                    key={size}
                    variant={filters.sizes?.includes(size) ? "default" : "outline"}
                    size="sm"
                    className={`size-selector ${filters.sizes?.includes(size) ? 'active' : ''}`}
                    onClick={() => handleSizeChange(size)}
                  >
                    {size}
                  </Button>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Color Filter */}
          <AccordionItem value="color">
            <AccordionTrigger className="py-4 text-base font-medium">
              Color ({filters.colors?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="flex flex-wrap gap-3">
                {mergedColors.map(({ name, value, hex }) => {
                  const isSelected = filters.colors?.includes(value) ?? false;
                  return (
                    <button
                      key={value}
                      className={`color-swatch ${isSelected ? "active" : ""}`}
                      style={{ backgroundColor: hex }}
                      onClick={() => handleColorChange(value)}
                      title={name}
                      aria-pressed={isSelected}
                    >
                      <span className="sr-only">{name}</span>
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Price Range */}
          <AccordionItem value="price">
            <AccordionTrigger className="py-4 text-base font-medium">
              Price Range
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-4">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>KSh {priceRange[0]}</span>
                  <span>KSh {priceRange[1]}</span>
                </div>
                <Slider
                  value={priceRange}
                  onValueChange={handlePriceRangeChange}
                  min={PRICE_RANGE[0]}
                  max={PRICE_RANGE[1]}
                  step={500}
                  className="w-full"
                />
              </div>
            </AccordionContent>
          </AccordionItem>

            </Accordion>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
