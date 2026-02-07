import { useState, useRef, useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ProductCard from "./product-card";
import { ProductFilters } from "@/pages/home";
import { Product } from "@shared/schema";
import { Grid, List } from "lucide-react";

interface ProductGridProps {
  filters: ProductFilters;
  sortBy: string;
  onSortChange: (value: string) => void;
  onProductQuickView: (product: Product) => void;
}

export default function ProductGrid({ filters, sortBy, onSortChange, onProductQuickView }: ProductGridProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const useMasonry = viewMode === "grid" && !sortBy.startsWith("price");

  const { 
    data, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage, 
    isLoading 
  } = useInfiniteQuery({
    queryKey: ["/api/products", filters, sortBy],
    queryFn: async ({ pageParam = 0 }) => {
      const params = new URLSearchParams();
      
      if (filters.moods?.length) params.set("moods", filters.moods.join(","));
      if (filters.sizes?.length) params.set("sizes", filters.sizes.join(","));
      if (filters.colors?.length) params.set("colors", filters.colors.join(","));
      if (filters.category) params.set("category", filters.category);
      if (filters.search) params.set("search", filters.search);
      if (filters.priceRange) {
        params.set("minPrice", filters.priceRange[0].toString());
        params.set("maxPrice", filters.priceRange[1].toString());
      }
      
      // Add sorting and pagination
      params.set("sort", sortBy);
      params.set("offset", pageParam.toString());
      params.set("limit", "12");

      const response = await fetch(`/api/products?${params}`);
      if (!response.ok) throw new Error("Failed to fetch products");
      return response.json();
    },
    getNextPageParam: (lastPage, pages) => {
      return lastPage.length === 12 ? pages.length * 12 : undefined;
    },
    initialPageParam: 0,
  });

  const products = data?.pages.flat() || [];

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    if (!loadMoreRef.current) return;
    const observer = new window.IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        console.log("Intersecting! Fetching next page...");
        fetchNextPage();
      }
    }, { threshold: 0.1 });
    console.log("Observer attached to:", loadMoreRef.current);
      observer.observe(loadMoreRef.current);
    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
        console.log("Observer detached from:", loadMoreRef.current);
      }
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, sortBy, filters]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="masonry-css-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="masonry-item">
                <div className="card-luxury animate-pulse">
                  <div className="h-80 bg-muted"></div>
                  <div className="p-6 space-y-3">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                    <div className="h-6 bg-muted rounded w-1/4"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-display text-2xl font-semibold text-foreground">
          Editor's Picks
        </h3>
        <div className="flex items-center space-x-4">
          <Select value={sortBy} onValueChange={onSortChange}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Sort by: Featured</SelectItem>
              <SelectItem value="price-low">Price: Low to High</SelectItem>
              <SelectItem value="price-high">Price: High to Low</SelectItem>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="popular">Most Popular</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex space-x-2">
            <Button
              size="icon"
              variant={viewMode === "grid" ? "default" : "outline"}
              onClick={() => setViewMode("grid")}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant={viewMode === "list" ? "default" : "outline"}
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {products.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">No products found matching your criteria.</p>
          <p className="text-muted-foreground text-sm mt-2">Try adjusting your filters or search terms.</p>
        </div>
      ) : (
        <div
          className={
            viewMode === "grid"
              ? useMasonry
                ? "masonry-css-grid min-h-[60vh]"
                : "grid grid-cols-2 md:grid-cols-3 gap-4 min-h-[60vh]"
              : "space-y-4 min-h-[60vh]"
          }
        >
          {products.map((product) => (
            <div
              key={product.id}
              className={viewMode === "grid" && useMasonry ? "masonry-item" : ""}
            >
              <ProductCard 
                product={product} 
                onQuickView={() => onProductQuickView(product)}
                viewMode={viewMode}
              />
            </div>
          ))}
        </div>
      )}

      {/* Endless Scroll Loader */}
      {hasNextPage && (
        <div ref={loadMoreRef} className="text-center mt-12" style={{ minHeight: 40 }}>
          <span className="text-muted-foreground">{isFetchingNextPage ? "Loading more..." : "Scroll to load more products"}</span>
        </div>
      )}
    </div>
  );
}
