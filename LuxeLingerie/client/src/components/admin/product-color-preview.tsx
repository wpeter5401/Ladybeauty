import { useState } from "react";
import { Smartphone, Monitor } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateGradient, getColorShade } from "@/lib/color-utils";

interface ProductColorPreviewProps {
  colors: string[];
  productName?: string;
  productPrice?: number;
  productImage?: string;
}

/**
 * Live preview of how selected colors affect product display
 * Shows both desktop and mobile layouts
 */
export function ProductColorPreview({
  colors,
  productName = "Luxe Lingerie Item",
  productPrice = 5990,
  productImage,
}: ProductColorPreviewProps) {
  const primaryColor = colors[0] || "#000000";
  const secondaryColor = colors[1] || "#FFFFFF";
  const accentColor = colors[2] || "#EC4899";

  const primaryLight = getColorShade(primaryColor, 1);
  const primaryDark = getColorShade(primaryColor, -1);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Live Preview</h3>

      <Tabs defaultValue="desktop" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="desktop" className="flex gap-2">
            <Monitor className="w-4 h-4" />
            Desktop
          </TabsTrigger>
          <TabsTrigger value="mobile" className="flex gap-2">
            <Smartphone className="w-4 h-4" />
            Mobile
          </TabsTrigger>
        </TabsList>

        {/* Desktop Preview */}
        <TabsContent value="desktop" className="space-y-4">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Product Card */}
            <div className="grid grid-cols-2 gap-6 p-6">
              {/* Image Section */}
              <div
                className="rounded-lg overflow-hidden h-80"
                style={{
                  background: productImage
                    ? undefined
                    : generateGradient([primaryLight, primaryDark]),
                  backgroundImage: productImage
                    ? `url(${productImage})`
                    : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {!productImage && (
                  <div className="flex items-center justify-center h-full text-white/50">
                    <span>Product Image</span>
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm text-gray-500 uppercase tracking-wider">
                    Premium Collection
                  </h4>
                  <h2
                    className="text-3xl font-bold mt-2"
                    style={{ color: primaryColor }}
                  >
                    {productName}
                  </h2>
                </div>

                {/* Color Swatches */}
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    Available Colors
                  </p>
                  <div className="flex gap-3">
                    {colors.map((color) => (
                      <div
                        key={color}
                        className="w-10 h-10 rounded-full border-2 border-gray-300 cursor-pointer hover:border-gray-500 transition-all"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>

                {/* Price */}
                <div>
                  <span
                    className="text-4xl font-bold"
                    style={{ color: accentColor }}
                  >
                    KSh {productPrice.toLocaleString()}
                  </span>
                </div>

                {/* Button */}
                <button
                  className="w-full py-3 rounded-lg font-semibold text-white transition-all"
                  style={{
                    backgroundColor: primaryColor,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = primaryDark)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = primaryColor)
                  }
                >
                  Add to Cart
                </button>

                {/* Badges */}
                <div className="flex gap-2 pt-2">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    Premium
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: primaryLight,
                      color: primaryColor,
                    }}
                  >
                    Exclusive
                  </span>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Mobile Preview */}
        <TabsContent value="mobile">
          <div className="mx-auto max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border-8 border-gray-800">
            {/* Status Bar */}
            <div
              className="px-4 py-2 flex justify-between items-center text-white text-xs"
              style={{ backgroundColor: primaryColor }}
            >
              <span>9:41</span>
              <span>●●●●●</span>
            </div>

            {/* Content */}
            <div className="space-y-4 p-4">
              {/* Hero Image */}
              <div
                className="w-full h-56 rounded-lg overflow-hidden"
                style={{
                  background: productImage
                    ? undefined
                    : generateGradient([primaryLight, primaryDark]),
                  backgroundImage: productImage
                    ? `url(${productImage})`
                    : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {!productImage && (
                  <div className="flex items-center justify-center h-full text-white/50">
                    <span>Product</span>
                  </div>
                )}
              </div>

              {/* Product Name */}
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">
                  Premium
                </p>
                <h3
                  className="text-lg font-bold mt-1"
                  style={{ color: primaryColor }}
                >
                  {productName}
                </h3>
              </div>

              {/* Color Selection */}
              <div>
                <p className="text-xs font-semibold text-gray-600 mb-2">
                  Colors
                </p>
                <div className="flex gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      className="w-8 h-8 rounded-full border-2 border-gray-300"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>

              {/* Price */}
              <div>
                <p className="text-xs text-gray-500">Price</p>
                <p
                  className="text-2xl font-bold"
                  style={{ color: accentColor }}
                >
                  KSh {productPrice.toLocaleString()}
                </p>
              </div>

              {/* Add to Cart Button */}
              <button
                className="w-full py-3 rounded-lg font-semibold text-white"
                style={{
                  backgroundColor: primaryColor,
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = primaryDark)
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = primaryColor)
                }
              >
                Add to Cart
              </button>

              {/* Wishlist Button */}
              <button
                className="w-full py-2 border-2 rounded-lg font-semibold"
                style={{
                  borderColor: primaryColor,
                  color: primaryColor,
                }}
              >
                ♥ Add to Wishlist
              </button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Color Info Box */}
      <div className="p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg text-sm space-y-2">
        <h4 className="font-semibold">Color Roles</h4>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <p className="text-xs text-gray-600">Primary</p>
            <div
              className="h-6 rounded border border-gray-300"
              style={{ backgroundColor: primaryColor }}
            />
            <p className="text-xs font-mono text-center">{primaryColor}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-600">Secondary</p>
            <div
              className="h-6 rounded border border-gray-300"
              style={{ backgroundColor: secondaryColor }}
            />
            <p className="text-xs font-mono text-center">{secondaryColor}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-600">Accent</p>
            <div
              className="h-6 rounded border border-gray-300"
              style={{ backgroundColor: accentColor }}
            />
            <p className="text-xs font-mono text-center">{accentColor}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
