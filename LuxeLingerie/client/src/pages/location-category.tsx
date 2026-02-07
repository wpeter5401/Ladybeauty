import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import ProductGrid from "@/components/product-grid";
import QuickViewModal from "@/components/quick-view-modal";
import { Product } from "@shared/schema";
import { setJsonLd, setShareMeta } from "@/lib/share";
import { useProducts } from "@/hooks/use-products";
import {
  buildCollectionSchema,
  buildLocationCategoryPath,
  buildProductUrl,
  titleCase,
} from "@shared/seo";

export default function LocationCategoryPage() {
  const params = useParams<{ location: string; category: string }>();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [sortBy, setSortBy] = useState("featured");

  const locationSlug = params?.location || "nairobi";
  const categorySlug = params?.category || "panties";
  const locationLabel = titleCase(locationSlug.replace(/-/g, " "));
  const categoryLabel = titleCase(categorySlug.replace(/-/g, " "));

  const filters = useMemo(() => ({ category: categorySlug }), [categorySlug]);
  const { data: schemaProducts = [] } = useProducts(filters);

  useEffect(() => {
    const title = `${categoryLabel} in ${locationLabel} | Lady Beauty Lingerie`;
    const description = `Shop ${categoryLabel.toLowerCase()} in ${locationLabel}, Kenya. Discreet delivery and premium innerwear from Lady Beauty.`;
    const url = new URL(buildLocationCategoryPath(locationSlug, categorySlug), window.location.origin).toString();

    setShareMeta({ title, description, url, type: "website" });
    setJsonLd(
      `location-category-${locationSlug}-${categorySlug}`,
      buildCollectionSchema(`${categoryLabel} in ${locationLabel}`, url, schemaProducts.map((p) => buildProductUrl(p, window.location.origin))) as any
    );
  }, [categoryLabel, locationLabel, locationSlug, categorySlug, schemaProducts]);

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => {}} onFilterOpen={() => {}} />
      <main className="max-w-7xl mx-auto px-4 py-10">
        <nav className="text-sm text-muted-foreground mb-6">
          <Link href="/" className="hover:underline">Home</Link> / {locationLabel} / {categoryLabel}
        </nav>
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold">{categoryLabel} in {locationLabel}</h1>
          <p className="text-muted-foreground mt-2">
            Discover premium {categoryLabel.toLowerCase()} in {locationLabel}, Kenya with discreet delivery and curated styles.
          </p>
          <div className="flex flex-wrap gap-3 text-sm mt-4">
            <Link href={`/location/${locationSlug}`} className="text-secondary hover:underline">Shop all in {locationLabel}</Link>
            <Link href={`/c/${categorySlug}`} className="text-secondary hover:underline">Browse {categoryLabel}</Link>
            <Link href="/fit-guide" className="text-secondary hover:underline">Fit Guide</Link>
          </div>
        </div>

        <ProductGrid
          filters={filters}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onProductQuickView={(product) => {
            setSelectedProduct(product);
            setQuickViewOpen(true);
          }}
        />
      </main>
      <Footer />
      <QuickViewModal
        product={selectedProduct ? { ...selectedProduct, in_stock: (selectedProduct as any).in_stock ?? (selectedProduct as any).inStock ?? false } : null}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
      />
    </div>
  );
}
