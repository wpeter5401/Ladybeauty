import { getSupabaseAdmin } from '../db/supabase';
import type { Product, InsertProduct } from '../../shared/schema';

// Helper function to generate typo-tolerant search variations
function getSearchVariations(term: string): string[] {
  const variations = [term];
  
  // Common spelling mistakes for lingerie terms
  const corrections: Record<string, string[]> = {
    'bra': ['brah', 'braa'],
    'lace': ['lacey', 'lacy'],
    'silk': ['silky'],
    'satin': ['saten'],
    'panty': ['pantie', 'panties'],
    'chemise': ['shamise', 'chemice'],
    'teddy': ['tedy', 'tedi'],
  };
  
  // Check if term matches any corrections
  for (const [correct, typos] of Object.entries(corrections)) {
    if (typos.includes(term)) variations.push(correct);
    if (correct === term) variations.push(...typos);
  }
  
  return variations;
}

export class ProductService {
  private supabase = getSupabaseAdmin();

  async getProducts(filters?: {
    moods?: string[];
    sizes?: string[];
    colors?: string[];
    category?: string;
    priceRange?: [number, number];
    search?: string;
    featured?: boolean;
  }): Promise<Product[]> {
    try {
      let query = this.supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.category) {
        query = query.ilike('category', filters.category);
      }

      if (filters?.featured !== undefined) {
        query = query.eq('featured', filters.featured);
      }

      if (filters?.search) {
        // Improved search: split search terms and search across multiple fields
        const searchTerms = filters.search.toLowerCase().trim().split(/\s+/);
        
        // Build OR conditions for each term (including typo variations)
        const allSearchTerms = searchTerms.flatMap(term => getSearchVariations(term));
        const searchConditions = allSearchTerms.map(term => 
          `name.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%,tags.cs.{${term}}`
        ).join(',');
        
        query = query.or(searchConditions);
      }

      if (filters?.priceRange) {
        const [min, max] = filters.priceRange;
        query = query.gte('price', min).lte('price', max);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      let products = data || [];

      // Apply array filters that can't be done at DB level
      if (filters?.moods?.length) {
        products = products.filter((p) => {
          const moods = (p.moods || []).map((m: string) => m.toLowerCase());
          return filters.moods!.some((mood) => moods.includes(mood.toLowerCase()));
        });
      }

      if (filters?.sizes?.length) {
        products = products.filter((p) => {
          const sizes = (p.sizes || []).map((s: string) => s.toLowerCase());
          return filters.sizes!.some((size) => sizes.includes(size.toLowerCase()));
        });
      }

      if (filters?.colors?.length) {
        products = products.filter((p) => {
          const colors = (p.colors || []).map((c: string) => c.toLowerCase());
          return filters.colors!.some((color) => colors.includes(color.toLowerCase()));
        });
      }

      // Improved relevance ranking for search results
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        products = products.map(p => {
          let relevance = 0;
          const nameLower = p.name.toLowerCase();
          const descLower = (p.description || '').toLowerCase();
          
          // Exact match in name = highest priority
          if (nameLower === searchLower) relevance += 100;
          // Name starts with search = high priority
          else if (nameLower.startsWith(searchLower)) relevance += 50;
          // Name contains search = medium priority
          else if (nameLower.includes(searchLower)) relevance += 25;
          
          // Description match = lower priority
          if (descLower.includes(searchLower)) relevance += 10;
          
          // Tag match = medium priority
          if (p.tags?.some((tag: string) => tag.toLowerCase().includes(searchLower))) relevance += 20;
          
          // Featured products get a small boost
          if (p.featured) relevance += 5;
          
          return { ...p, relevance };
        }).sort((a: any, b: any) => b.relevance - a.relevance);
      }

      return products;
    } catch (error) {
      console.error('Error in getProducts:', error);
      throw error;
    }
  }

  async getProduct(id: number): Promise<Product | null> {
    try {
      const { data, error } = await this.supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getProduct:', error);
      return null;
    }
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const { data, error } = await this.supabase
      .from('products')
      .insert([productData])
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return null;
    }

    return data;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const { error } = await this.supabase
      .from('products')
      .delete()
      .eq('id', id);

    return !error;
  }
}

export const productService = new ProductService();
