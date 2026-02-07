import { useState, useEffect } from "react";
import { Eye, Grid, List, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProducts, useProduct } from "@/hooks/use-products";
import { useCart } from "@/hooks/use-cart";
import { useQuery } from "@tanstack/react-query";
import { MOOD_OPTIONS } from "@/lib/constants";
import { Product, Banner } from "@shared/schema";

import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import FiltersSidebar from "@/components/filters-sidebar";
import ProductGrid from "@/components/product-grid";
import ProductCard from "@/components/product-card";
import QuickViewModal from "@/components/quick-view-modal";
import SearchOverlay from "@/components/search-overlay";
import AIAssistant from "@/components/ai-assistant";
import CartModal from "@/components/cart-modal";
import Footer from "@/components/footer";
import SeoLinkBlocks from "@/components/seo-link-blocks";

export interface ProductFilters {
  moods?: string[];
  sizes?: string[];
  colors?: string[];
  category?: string;
  priceRange?: [number, number];
  search?: string;
}

export default function Home() {
  const [filters, setFilters] = useState<ProductFilters>({});
  const [sortBy, setSortBy] = useState("featured");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [bannerProductId, setBannerProductId] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    const readFromUrl = () => {
      const param = new URLSearchParams(window.location.search).get("productId");
      setBannerProductId(param ? Number(param) : null);
    };

    const onBannerProduct = (event: Event) => {
      const detail = (event as CustomEvent<{ productId: string }>).detail;
      if (detail?.productId) {
        setBannerProductId(Number(detail.productId));
      }
    };

    readFromUrl();
    window.addEventListener("banner:product", onBannerProduct as EventListener);
    window.addEventListener("popstate", readFromUrl);

    return () => {
      window.removeEventListener("banner:product", onBannerProduct as EventListener);
      window.removeEventListener("popstate", readFromUrl);
    };
  }, []);

  const { data: bannerProduct } = useProduct(bannerProductId ?? 0);

  useEffect(() => {
    if (bannerProduct && bannerProductId) {
      setSelectedProduct(bannerProduct);
      setQuickViewOpen(true);
    }
  }, [bannerProduct, bannerProductId]);

  const handleFilterChange = (newFilters: ProductFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleProductQuickView = (product: Product) => {
    setSelectedProduct(product);
    setQuickViewOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => setSearchOpen(true)} onFilterOpen={() => setFiltersOpen(true)} />
      <HeroSection />
      {/* Filters Sidebar as modal on mobile, sidebar on desktop */}
      {filtersOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex lg:hidden" onClick={() => setFiltersOpen(false)}>
          <div className="bg-white w-4/5 max-w-xs h-full p-4 relative" onClick={e => e.stopPropagation()}>
            <Button className="absolute top-2 right-2" size="icon" variant="ghost" onClick={() => setFiltersOpen(false)} aria-label="Close Filters">✕</Button>
            <FiltersSidebar filters={filters} onFilterChange={handleFilterChange} sortBy={sortBy} onSortChange={setSortBy} />
            <Button className="mt-4 w-full" onClick={() => setFiltersOpen(false)}>Apply Filters</Button>
          </div>
        </div>
      )}
      <section id="products" className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="hidden lg:block lg:w-1/4">
              <FiltersSidebar filters={filters} onFilterChange={handleFilterChange} sortBy={sortBy} onSortChange={setSortBy} />
            </div>
            <div className="lg:w-3/4">
              <ProductGrid 
                filters={filters} 
                sortBy={sortBy}
                onSortChange={setSortBy}
                onProductQuickView={handleProductQuickView}
              />
            </div>
          </div>
        </div>
      </section>
      <SeoLinkBlocks />
      <Footer />
      <SearchOverlay 
        open={searchOpen} 
        onClose={() => setSearchOpen(false)}
        onSearch={(query) => handleFilterChange({ search: query })}
      />
      <QuickViewModal 
        product={selectedProduct ? { ...selectedProduct, in_stock: (selectedProduct as any).in_stock ?? (selectedProduct as any).inStock ?? false } : null}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        onChatOpen={() => setChatOpen(true)}
      />
    </div>
  );
}