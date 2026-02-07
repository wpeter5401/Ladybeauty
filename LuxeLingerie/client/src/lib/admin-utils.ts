/**
 * Admin utilities for product and banner management
 */

export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];

export const COLOR_OPTIONS = [
  "Black", "White", "Nude", "Pink", "Red", "Purple", "Blue", "Gold", "Silver", "Burgundy"
];

export const MOOD_OPTIONS = ["Sexy", "Romantic", "Elegant", "Sassy", "Casual"];

export const CATEGORIES = [
  "Bras",
  "Panties",
  "Chemises",
  "Babydolls",
  "Corsets",
  "Robes",
  "Sets",
  "Accessories"
];

/**
 * Format price for display
 */
export function formatPrice(price: number): string {
  return `KSh ${price.toLocaleString('en-KE')}`;
}

/**
 * Parse price from input
 */
export function parsePrice(price: string | number): number {
  if (typeof price === "number") return price;
  return parseInt(price.replace(/\D/g, '')) || 0;
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number = 100): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
}

/**
 * Get product status badge
 */
export function getProductStatus(product: any): { label: string; variant: any } {
  if (!product.in_stock) {
    return { label: "Out of Stock", variant: "destructive" };
  }
  if (product.featured) {
    return { label: "Featured", variant: "default" };
  }
  if (product.salePrice && product.salePrice < product.price) {
    return { label: "On Sale", variant: "secondary" };
  }
  return { label: "In Stock", variant: "outline" };
}

/**
 * Calculate discount percentage
 */
export function getDiscountPercentage(originalPrice: number, salePrice: number): number {
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}

/**
 * Validate product data
 */
export function validateProductData(data: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.name?.trim()) errors.push("Product name is required");
  if (!data.description?.trim()) errors.push("Product description is required");
  if (!data.price || data.price <= 0) errors.push("Valid price is required");
  if (!data.images?.length) errors.push("At least one image is required");
  if (!data.sizes?.length) errors.push("At least one size is required");
  if (!data.colors?.length) errors.push("At least one color is required");
  if (!data.moods?.length) errors.push("At least one mood is required");
  if (!data.category?.trim()) errors.push("Product category is required");

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Format order status for display
 */
export function formatOrderStatus(status: string): { label: string; color: string } {
  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: "Pending", color: "yellow" },
    confirmed: { label: "Confirmed", color: "blue" },
    shipped: { label: "Shipped", color: "purple" },
    delivered: { label: "Delivered", color: "green" },
    cancelled: { label: "Cancelled", color: "red" }
  };
  return statusMap[status] || { label: status, color: "gray" };
}
