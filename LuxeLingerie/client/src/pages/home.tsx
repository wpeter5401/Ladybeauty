import { useState } from "react";
import { Eye, Grid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProducts } from "@/hooks/use-products";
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
import MobileNavigation from "@/components/mobile-navigation";
import CartModal from "@/components/cart-modal";
import Footer from "@/components/footer";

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
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const handleFilterChange = (newFilters: ProductFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleProductQuickView = (product: Product) => {
    setSelectedProduct(product);
    setQuickViewOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => setSearchOpen(true)} />

      <HeroSection />

      <section id="products" className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="lg:w-1/4">
              <FiltersSidebar filters={filters} onFilterChange={handleFilterChange} />
            </div>
            <div className="lg:w-3/4">
              <ProductGrid 
                filters={filters} 
                onProductQuickView={handleProductQuickView}
              />
            </div>
          </div>
        </div>
      </section>

      <Footer />

      <AIAssistant />
      <MobileNavigation onSearchOpen={() => setSearchOpen(true)} />

      <SearchOverlay 
        open={searchOpen} 
        onClose={() => setSearchOpen(false)}
        onSearch={(query) => handleFilterChange({ search: query })}
      />

      <QuickViewModal 
        product={selectedProduct}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        onChatOpen={() => setChatOpen(true)}
      />
    </div>
  );
}