import { createClient } from '@supabase/supabase-js';
import type { Product, InsertProduct } from '@shared/schema';

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE ?? process.env.VITE_SUPABASE_SERVICE_ROLE;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE in environment');
}

if (process.env.NODE_ENV !== 'production') {
  console.log('🔧 Supabase Configuration:');
  console.log('URL:', supabaseUrl);
  console.log('Key loaded:', supabaseServiceKey ? '✓' : '✗');
  console.log('Key starts with:', supabaseServiceKey.substring(0, 15));
}

export const supabase = createClient(supabaseUrl, supabaseServiceKey);

export class SupabaseProductService {
  async getProducts(filters?: {
    moods?: string[];
    sizes?: string[];
    colors?: string[];
    category?: string;
    priceRange?: [number, number];
    search?: string;
    featured?: boolean;
    sort?: string;
    offset?: number;
    limit?: number;
  }): Promise<Product[]> {
    try {
      const sort = filters?.sort || 'featured';
      const offset = filters?.offset ?? 0;
      const limit = filters?.limit ?? 12;

      let query = supabase
        .from('products')
        .select('*');

      if (filters?.category) {
        query = query.ilike('category', filters.category);
      }

      if (filters?.featured !== undefined) {
        query = query.eq('featured', filters.featured);
      }

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      if (filters?.moods?.length) {
        query = query.overlaps('moods', filters.moods);
      }

      if (filters?.sizes?.length) {
        query = query.overlaps('sizes', filters.sizes);
      }

      if (filters?.colors?.length) {
        query = query.overlaps('colors', filters.colors);
      }

      if (filters?.priceRange) {
        const [min, max] = filters.priceRange;
        query = query.gte('price', min).lte('price', max);
      }

      // Sorting
      switch (sort) {
        case 'price-low':
          query = query.order('price', { ascending: true, nullsFirst: true });
          break;
        case 'price-high':
          query = query.order('price', { ascending: false });
          break;
        case 'newest':
          query = query.order('created_at', { ascending: false });
          break;
        case 'popular':
          // No popularity metric; approximate with featured first, then newest
          query = query.order('featured', { ascending: false }).order('created_at', { ascending: false });
          break;
        case 'featured':
        default:
          query = query.order('featured', { ascending: false }).order('created_at', { ascending: false });
          break;
      }

      // Pagination
      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching products:', error);
        throw error;
      }

      let products = data || [];

      // Apply filters that can't be done at DB level
      return products;
    } catch (error) {
      console.error('Error in getProducts:', error);
      throw error;
    }
  }

  async getProduct(id: number): Promise<Product | undefined> {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching product:', error);
        return undefined;
      }

      return data;
    } catch (error) {
      console.error('Error in getProduct:', error);
      return undefined;
    }
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    try {
      const { data, error } = await supabase
        .from('products')
        .insert([productData])
        .select()
        .single();

      if (error) {
        console.error('Error creating product:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error in createProduct:', error);
      throw error;
    }
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    try {
      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating product:', error);
        return undefined;
      }

      return data;
    } catch (error) {
      console.error('Error in updateProduct:', error);
      return undefined;
    }
  }

  async deleteProduct(id: number): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting product:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in deleteProduct:', error);
      return false;
    }
  }

  async getAvailableColors(): Promise<string[]> {
    const { data, error } = await supabase
      .from('products')
      .select('colors');

    if (error) {
      console.error('Error fetching available colors:', error);
      return [];
    }

    const allColors = (data || []).flatMap((row: any) => row.colors || []);

    const bucketMap = new Map<string, string>();

    for (const raw of allColors) {
      const cleaned = normalizeColorValue(raw);
      if (!cleaned) continue;

      if (isHexColor(cleaned)) {
        const quantized = quantizeHex(cleaned);
        if (!bucketMap.has(quantized)) {
          bucketMap.set(quantized, quantized);
        }
      } else {
        // Non-hex names: bucket by normalized name
        if (!bucketMap.has(cleaned)) {
          bucketMap.set(cleaned, cleaned);
        }
      }
    }

    const canonical = new Set<string>();

    for (const bucket of Array.from(bucketMap.values())) {
      const mapped = mapToCanonicalColor(bucket);
      canonical.add(mapped);
    }

    return Array.from(canonical.values()).sort();
  }

  async getPriceRange(): Promise<{ min: number; max: number } | null> {
    const { data, error } = await supabase
      .from('products')
      .select('price');

    if (error) {
      console.error('Error fetching price range:', error);
      return null;
    }

    const prices = (data || []).map((p: any) => p.price).filter((n: any) => typeof n === 'number');
    if (!prices.length) return null;
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return { min, max };
  }
}

export const supabaseProductService = new SupabaseProductService(); 

// --- Color helpers (server-side) ---
function normalizeColorValue(color: string | null | undefined): string {
  if (!color) return '';
  const trimmed = color.trim();
  if (!trimmed) return '';
  if (isHexColor(trimmed)) {
    return normalizeHex(trimmed);
  }
  return trimmed.toLowerCase();
}

function isHexColor(value: string): boolean {
  return /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(value.trim());
}

function normalizeHex(hex: string): string {
  let clean = hex.trim().replace('#', '').toLowerCase();
  if (clean.length === 3) {
    clean = clean.split('').map(ch => ch + ch).join('');
  }
  return `#${clean}`;
}

function quantizeHex(hex: string): string {
  const { r, g, b } = hexToRgb(normalizeHex(hex));
  const q = (c: number) => Math.max(0, Math.min(255, Math.round(c / 32) * 32));
  return rgbToHex(q(r), q(g), q(b));
}

function mapToCanonicalColor(color: string): string {
  // If named color matches palette name or value, return its canonical value
  const nameMatch = COLOR_PALETTE.find(p => p.value === color || p.name.toLowerCase() === color);
  if (nameMatch) return nameMatch.value;

  if (!isHexColor(color)) {
    return color;
  }

  const normalized = normalizeHex(color);

  // Exact hex match
  const hexMatch = COLOR_PALETTE.find(p => normalizeHex(p.hex) === normalized);
  if (hexMatch) return hexMatch.value;

  // Nearest palette color by RGB distance (helps collapse tiny variations)
  const rgb = hexToRgb(normalized);
  let best = COLOR_PALETTE[0].value;
  let bestDist = Number.MAX_VALUE;

  for (const p of COLOR_PALETTE) {
    const prgb = hexToRgb(p.hex);
    const dist = colorDistance(rgb, prgb);
    if (dist < bestDist) {
      bestDist = dist;
      best = p.value;
    }
  }

  return best;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).replace('#', '');
  const int = parseInt(clean, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}

function componentToHex(c: number): string {
  const hex = c.toString(16);
  return hex.length === 1 ? `0${hex}` : hex;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
}

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

const COLOR_PALETTE = [
  { name: 'Black', value: 'black', hex: '#000000' },
  { name: 'White', value: 'white', hex: '#FFFFFF' },
  { name: 'Nude', value: 'nude', hex: '#F5E6D3' },
  { name: 'Blush', value: 'blush', hex: '#F4C2A1' },
  { name: 'Burgundy', value: 'burgundy', hex: '#800020' },
  { name: 'Red', value: 'red', hex: '#DC2626' },
  { name: 'Pink', value: 'pink', hex: '#EC4899' },
  { name: 'Purple', value: 'purple', hex: '#9333EA' },
  { name: 'Blue', value: 'blue', hex: '#3B82F6' },
  { name: 'Green', value: 'green', hex: '#10B981' },
  { name: 'Gold', value: 'gold', hex: '#F59E0B' },
  { name: 'Silver', value: 'silver', hex: '#9CA3AF' },
];