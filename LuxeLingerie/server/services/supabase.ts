import { createClient } from '@supabase/supabase-js';
import type { Product, InsertProduct } from '@shared/schema';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dtsfysvxixrhjyaxxede.supabase.co';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0c2Z5c3Z4aXhyaGp5YXh4ZWRlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDI1MjQxMywiZXhwIjoyMDY1ODI4NDEzfQ.nEDwe4mFRss-spBWfCpe0LzWRRnaT-kbfstrjaaQCck';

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
  }): Promise<Product[]> {
    try {
      let query = supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.category) {
        query = query.eq('category', filters.category);
      }

      if (filters?.featured !== undefined) {
        query = query.eq('featured', filters.featured);
      }

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      if (filters?.priceRange) {
        const [min, max] = filters.priceRange;
        query = query.gte('price', min).lte('price', max);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching products:', error);
        throw error;
      }

      let products = data || [];

      // Apply filters that can't be done at DB level
      if (filters?.moods?.length) {
        products = products.filter(p => 
          filters.moods!.some(mood => p.moods.includes(mood))
        );
      }

      if (filters?.sizes?.length) {
        products = products.filter(p => 
          filters.sizes!.some(size => p.sizes.includes(size))
        );
      }

      if (filters?.colors?.length) {
        products = products.filter(p => 
          filters.colors!.some(color => p.colors.includes(color))
        );
      }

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
}

export const supabaseProductService = new SupabaseProductService(); 