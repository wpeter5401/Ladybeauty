import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useProduct } from "@/hooks/use-products";
import { useCart } from "@/hooks/use-cart";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { setJsonLd, setShareMeta, toAbsoluteUrl } from "@/lib/share";
import {
  buildProductDescription,
  buildProductPath,
  buildProductSchema,
  buildProductTitle,
  buildCategoryPath,
  buildMoodPath,
  buildColorPath,
  buildSizePath,
  buildLocationPath,
  titleCase,
} from "@shared/seo";

export default function ProductPage() {
  const params = useParams<{ category: string; slug: string }>();
  const slug = params?.slug || "";
  const idMatch = slug.match(/-(\d+)$/);
  const productId = idMatch ? Number(idMatch[1]) : 0;
  const { data: product } = useProduct(productId);
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");

  const productPath = product ? buildProductPath(product as any) : "";
  const productUrl = product ? new URL(productPath, window.location.origin).toString() : "";

  const seoTitle = product ? buildProductTitle(product) : "Lady Beauty";
  const seoDescription = product ? buildProductDescription(product) : "";

  useEffect(() => {
    if (!product) return;
    const imageUrl = toAbsoluteUrl(product.images?.[0] || "/placeholder.jpg");
    setShareMeta({
      title: seoTitle,
      description: seoDescription,
      url: productUrl,
      imageUrl,
      type: "product",
    });

    const schema = buildProductSchema(product, window.location.origin);
    setJsonLd(`product-${product.id}`, schema as any);
  }, [product, seoTitle, seoDescription, productUrl]);

  const relatedLinks = useMemo(() => {
    if (!product) return [] as { label: string; href: string }[];
    const links: { label: string; href: string }[] = [];
    links.push({ label: `${titleCase(product.category)} Lingerie`, href: buildCategoryPath(product.category) });
    product.moods?.slice(0, 3).forEach((mood) => links.push({ label: `${titleCase(mood)} Mood`, href: buildMoodPath(mood) }));
    product.colors?.slice(0, 3).forEach((color) => links.push({ label: `${titleCase(color)} Color`, href: buildColorPath(color) }));
    product.sizes?.slice(0, 3).forEach((size) => links.push({ label: `Size ${size}`, href: buildSizePath(size) }));
    links.push({ label: "Nairobi", href: buildLocationPath("nairobi") });
    return links;
  }, [product]);

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header onSearchOpen={() => {}} onFilterOpen={() => {}} />
        <div className="max-w-5xl mx-auto px-4 py-12">Loading product...</div>
        <Footer />
      </div>
    );
  }

  const currentPrice = product.salePrice || product.price;
  const isOnSale = !!product.salePrice;

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => {}} onFilterOpen={() => {}} />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <nav className="text-sm text-muted-foreground mb-6">
          <Link href="/" className="hover:underline">Home</Link> / {titleCase(product.category)} / {product.name}
        </nav>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <div className="aspect-[3/4] bg-muted rounded-2xl overflow-hidden">
              <img
                src={product.images?.[0] || "/placeholder.jpg"}
                alt={`${product.name} main image`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(product.images || []).slice(0, 4).map((image, idx) => (
                <img
                  key={`${image}-${idx}`}
                  src={image}
                  alt={`${product.name} ${idx + 1}`}
                  className="aspect-square object-cover rounded-lg"
                />
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-semibold">{product.name}</h1>
              <p className="text-muted-foreground mt-3">{product.description}</p>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-3xl font-bold text-secondary">KSh {currentPrice}</span>
              {isOnSale && (
                <span className="text-muted-foreground line-through text-lg">KSh {product.price}</span>
              )}
              <Badge variant="secondary">{product.in_stock ? "In Stock" : "Out of Stock"}</Badge>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Sizes</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <Button
                    key={size}
                    type="button"
                    size="sm"
                    variant={selectedSize === size ? "default" : "outline"}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Colors</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <Button
                    key={color}
                    type="button"
                    size="sm"
                    variant={selectedColor === color ? "default" : "outline"}
                    onClick={() => setSelectedColor(color)}
                  >
                    {titleCase(color)}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              size="lg"
              onClick={() => addItem(product as any, selectedSize || product.sizes[0], selectedColor || product.colors[0])}
            >
              Add to Cart
            </Button>

            <div>
              <p className="text-sm font-medium mb-2">Related searches</p>
              <div className="flex flex-wrap gap-2">
                {relatedLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="text-sm text-secondary hover:underline">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
