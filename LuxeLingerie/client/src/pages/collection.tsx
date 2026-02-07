import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams, Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import ProductGrid from "@/components/product-grid";
import QuickViewModal from "@/components/quick-view-modal";
import { Product } from "@shared/schema";
import { setJsonLd, setShareMeta } from "@/lib/share";
import { useProducts } from "@/hooks/use-products";
import {
  buildCollectionDescription,
  buildCollectionSchema,
  buildCollectionTitle,
  buildProductUrl,
  titleCase,
} from "@shared/seo";

const typeToLabel: Record<string, string> = {
  c: "Category",
  m: "Mood",
  color: "Color",
  size: "Size",
  location: "Location",
};

const typeToFilters: Record<string, (value: string) => Record<string, any>> = {
  c: (value) => ({ category: value }),
  m: (value) => ({ moods: [value] }),
  color: (value) => ({ colors: [value] }),
  size: (value) => ({ sizes: [value] }),
  location: (_value) => ({}),
};

export default function CollectionPage() {
  const params = useParams<{ type: string; slug: string }>();
  const [location] = useLocation();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [sortBy, setSortBy] = useState("featured");

  const type = location.split("/")[1] || "c";
  const slug = params?.slug || "";
  const label = titleCase(slug.replace(/-/g, " "));

  const filters = useMemo(() => {
    const resolver = typeToFilters[type] || typeToFilters.c;
    return resolver(label.toLowerCase());
  }, [type, label]);

  const { data: schemaProducts = [] } = useProducts(filters);

  useEffect(() => {
    const title = buildCollectionTitle(label);
    const description = buildCollectionDescription(label);
    const url = new URL(`/${type}/${slug}`, window.location.origin).toString();

    setShareMeta({
      title,
      description,
      url,
      type: "website",
    });

    setJsonLd(
      `collection-${type}-${slug}`,
      buildCollectionSchema(label, url, schemaProducts.map((p) => buildProductUrl(p, window.location.origin))) as any
    );
  }, [label, slug, type, schemaProducts]);

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => {}} onFilterOpen={() => {}} />
      <main className="max-w-7xl mx-auto px-4 py-10">
        <nav className="text-sm text-muted-foreground mb-6">
          <Link href="/" className="hover:underline">Home</Link> / {typeToLabel[type] || "Collection"} / {label}
        </nav>
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold">{label} Lingerie</h1>
          <p className="text-muted-foreground mt-2">
            {buildCollectionDescription(label)}
          </p>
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
