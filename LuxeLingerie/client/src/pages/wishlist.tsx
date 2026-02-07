import { useWishlist } from '@/hooks/use-wishlist';
import { useProducts } from '@/hooks/use-products';
import ProductCard from '@/components/product-card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import MobileNavigation from '@/components/mobile-navigation';
import QuickViewModal from '@/components/quick-view-modal';
import { Product } from '@shared/schema';
import Header from '@/components/header';

type ProductWithInStock = Product & { in_stock: boolean };

export default function WishlistPage() {
  const { guestWishlist, addToWishlist, isInWishlist } = useWishlist();
  const { data: allProducts = [] } = useProducts();
  const [adding, setAdding] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithInStock | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Ensure we have valid wishlist products
  const guestWishlistProducts = allProducts.filter((p) => guestWishlist.includes(p.id));

  // Recommend products not in wishlist, sorted by popularity or moods
  const recommended = allProducts
    .filter((p) => !isInWishlist(p.id))
    .slice(0, 6)
    .map((p) => ({ ...p, in_stock: (p as any).in_stock ?? (p as any).inStock ?? false }));

  // Ensure wishlistProducts have in_stock
  const wishlistProductsWithInStock = guestWishlistProducts.map((p: any) => ({ ...p, in_stock: p.in_stock ?? p.inStock ?? false }));

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 pb-32">
      <Header onSearchOpen={() => setSearchOpen(true)} onFilterOpen={() => setFiltersOpen(true)} />
      <h1 className="text-3xl font-bold mb-6">Your Wishlist</h1>
      {wishlistProductsWithInStock.length === 0 ? (
        <div className="text-muted-foreground mb-8">You have no items in your wishlist yet.</div>
      ) : (
        <div className="masonry-css-grid mb-12">
          {wishlistProductsWithInStock.map((product: ProductWithInStock) => (
            <div key={product.id} className="masonry-item">
              <ProductCard product={product} onQuickView={() => { setSelectedProduct(product); setQuickViewOpen(true); }} />
            </div>
          ))}
        </div>
      )}
      <h2 className="text-xl font-semibold mb-4">Recommended for you</h2>
      <div className="masonry-css-grid mb-12">
        {recommended.map((product: ProductWithInStock) => (
          <div key={product.id} className="masonry-item relative">
            <ProductCard product={product} onQuickView={() => { setSelectedProduct(product); setQuickViewOpen(true); }} />
            {!isInWishlist(product.id) && (
              <Button
                className="absolute top-4 left-4 z-10"
                size="sm"
                onClick={async () => {
                  setAdding(product.id);
                  await addToWishlist(product.id);
                  setAdding(null);
                }}
                disabled={adding === product.id}
              >
                {adding === product.id ? 'Adding...' : 'Add to Wishlist'}
              </Button>
            )}
          </div>
        ))}
      </div>
      <MobileNavigation onSearchOpen={() => setSearchOpen(true)} />
      <QuickViewModal product={selectedProduct} open={quickViewOpen} onClose={() => setQuickViewOpen(false)} />
    </div>
  );
} 