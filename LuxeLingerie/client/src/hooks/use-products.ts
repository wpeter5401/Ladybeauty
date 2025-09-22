import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { Product } from "@shared/schema";

export interface ProductFilters {
  moods?: string[];
  sizes?: string[];
  colors?: string[];
  category?: string;
  priceRange?: [number, number];
  search?: string;
  featured?: boolean;
}

export function useProducts(filters?: ProductFilters) {
  const { data, ...rest } = useQuery<Product[]>({
    queryKey: ["/api/products", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      
      if (filters?.moods?.length) {
        params.set("moods", filters.moods.join(","));
      }
      if (filters?.sizes?.length) {
        params.set("sizes", filters.sizes.join(","));
      }
      if (filters?.colors?.length) {
        params.set("colors", filters.colors.join(","));
      }
      if (filters?.category) {
        params.set("category", filters.category);
      }
      if (filters?.search) {
        params.set("search", filters.search);
      }
      if (filters?.priceRange) {
        params.set("minPrice", filters.priceRange[0].toString());
        params.set("maxPrice", filters.priceRange[1].toString());
      }
      if (filters?.featured !== undefined) {
        params.set("featured", filters.featured.toString());
      }

      const response = await fetch(`/api/products?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }
      return response.json();
    },
  });
  // Always map inStock to in_stock for type safety
  const products = (data || []).map((p: any) => ({ ...p, in_stock: p.in_stock ?? p.inStock ?? false }));
  return { data: products, ...rest };
}

export function useProduct(id: number) {
  return useQuery<Product>({
    queryKey: ["/api/products", id],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch product");
      }
      return response.json();
    },
    enabled: !!id,
  });
}

export function useInfiniteProducts(filters?: ProductFilters) {
  return useInfiniteQuery({
    queryKey: ["/api/products", "infinite", filters],
    queryFn: async ({ pageParam = 0 }) => {
      const params = new URLSearchParams();
      
      if (filters?.moods?.length) {
        params.set("moods", filters.moods.join(","));
      }
      if (filters?.sizes?.length) {
        params.set("sizes", filters.sizes.join(","));
      }
      if (filters?.colors?.length) {
        params.set("colors", filters.colors.join(","));
      }
      if (filters?.category) {
        params.set("category", filters.category);
      }
      if (filters?.search) {
        params.set("search", filters.search);
      }
      if (filters?.priceRange) {
        params.set("minPrice", filters.priceRange[0].toString());
        params.set("maxPrice", filters.priceRange[1].toString());
      }
      if (filters?.featured !== undefined) {
        params.set("featured", filters.featured.toString());
      }
      
      // Add pagination
      params.set("offset", pageParam.toString());
      params.set("limit", "12");

      const response = await fetch(`/api/products?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }
      
      const data = await response.json();
      return data;
    },
    getNextPageParam: (lastPage, pages) => {
      // If we got a full page, there might be more
      return lastPage.length === 12 ? pages.length * 12 : undefined;
    },
    initialPageParam: 0,
  });
}

export function useFeaturedProducts() {
  return useProducts({ featured: true });
}

export function useProductsByCategory(category: string) {
  return useProducts({ category });
}

export function useProductsByMood(mood: string) {
  return useProducts({ moods: [mood] });
}
