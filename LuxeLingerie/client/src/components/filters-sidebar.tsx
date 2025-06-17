
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductFilters } from "@/pages/home";
import { MOOD_OPTIONS, SIZE_OPTIONS, COLOR_OPTIONS, PRICE_RANGE } from "@/lib/constants";

interface FiltersSidebarProps {
  filters: ProductFilters;
  onFilterChange: (filters: ProductFilters) => void;
}

export default function FiltersSidebar({ filters, onFilterChange }: FiltersSidebarProps) {
  const [priceRange, setPriceRange] = useState<[number, number]>(
    filters.priceRange || PRICE_RANGE
  );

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
    const range: [number, number] = [value[0], value[1]];
    setPriceRange(range);
    onFilterChange({ priceRange: range });
  };

  const clearFilters = () => {
    setPriceRange(PRICE_RANGE);
    onFilterChange({});
  };

  return (
    <Card className="sticky top-24 luxury-shadow">
      <CardHeader>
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
      </CardHeader>
      <CardContent className="p-0">
        <Accordion type="multiple" defaultValue={["mood", "size", "color", "price"]} className="w-full">
          
          {/* Mood Filter */}
          <AccordionItem value="mood">
            <AccordionTrigger className="px-6 py-4 text-base font-medium">
              Mood ({filters.moods?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-4">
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
            <AccordionTrigger className="px-6 py-4 text-base font-medium">
              Size ({filters.sizes?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-4">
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
            <AccordionTrigger className="px-6 py-4 text-base font-medium">
              Color ({filters.colors?.length || 0})
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-4">
              <div className="grid grid-cols-4 gap-3">
                {COLOR_OPTIONS.map(({ name, value, hex }) => (
                  <button
                    key={value}
                    className={`color-swatch ${filters.colors?.includes(value) ? 'active' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => handleColorChange(value)}
                    title={name}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Price Range */}
          <AccordionItem value="price">
            <AccordionTrigger className="px-6 py-4 text-base font-medium">
              Price Range
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-4">
              <div className="space-y-4">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>KSh {priceRange[0] / 100}</span>
                  <span>KSh {priceRange[1] / 100}</span>
                </div>
                <Slider
                  value={priceRange}
                  onValueChange={handlePriceRangeChange}
                  min={PRICE_RANGE[0]}
                  max={PRICE_RANGE[1]}
                  step={50000}
                  className="w-full"
                />
              </div>
            </AccordionContent>
          </AccordionItem>

        </Accordion>
      </CardContent>
    </Card>
  );
}
