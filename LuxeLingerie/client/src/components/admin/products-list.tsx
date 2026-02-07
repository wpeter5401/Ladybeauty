import { useState } from "react";
import { Edit, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getProductStatus, formatPrice, truncateText, getDiscountPercentage } from "@/lib/admin-utils";
import type { Product } from "@shared/schema";

interface ProductsListProps {
  products: Product[];
  isLoading?: boolean;
  onEdit: (product: Product) => void;
  onDelete: (id: number) => void;
  isDeleting?: boolean;
}

export function ProductsList({
  products,
  isLoading,
  onEdit,
  onDelete,
  isDeleting = false
}: ProductsListProps) {
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array(5).fill(0).map((_, i) => (
          <Card key={i} className="h-24 animate-pulse bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products, descriptions, or categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11"
          />
        </div>
        <div className="text-xs text-muted-foreground">
          {filtered.length} result{filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground border border-dashed rounded-xl">
          <p className="text-sm">No products found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => {
            const status = getProductStatus(product);
            const discount = product.salePrice
              ? getDiscountPercentage(product.price, product.salePrice)
              : 0;

            return (
              <Card
                key={product.id}
                className="group p-4 rounded-xl border bg-background hover:shadow-md transition-all cursor-pointer"
                onClick={() => setSelectedProduct(product)}
              >
                <div className="flex gap-4">
                  {/* Image */}
                  {product.images?.[0] && (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                    />
                  )}

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm truncate">{product.name}</h4>
                        <p className="text-xs text-muted-foreground truncate">
                          {truncateText(product.description, 60)}
                        </p>
                      </div>
                      <Badge variant={status.variant} className="text-[11px] px-2">
                        {status.label}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between mt-3 gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold">{formatPrice(product.price)}</span>
                        {product.salePrice && (
                          <>
                            <span className="text-xs line-through text-muted-foreground">
                              {formatPrice(product.salePrice)}
                            </span>
                            <Badge variant="secondary" className="text-[11px]">
                              -{discount}%
                            </Badge>
                          </>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(product);
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm("Delete this product?")) {
                              onDelete(product.id);
                            }
                          }}
                          disabled={isDeleting}
                          className="h-8 w-8 p-0 text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Dialog */}
      {selectedProduct && (
        <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl">{selectedProduct.name}</DialogTitle>
              <DialogDescription>
                {selectedProduct.category} • {selectedProduct.images?.length || 0} images
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Images Grid */}
              {selectedProduct.images?.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedProduct.images.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`${selectedProduct.name} ${idx + 1}`}
                      className="w-full aspect-square rounded-lg object-cover"
                    />
                  ))}
                </div>
              )}

              {/* Details */}
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Description</p>
                  <p className="text-sm leading-relaxed">{selectedProduct.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Price</p>
                    <p className="text-sm font-semibold">{formatPrice(selectedProduct.price)}</p>
                  </div>
                  {selectedProduct.salePrice && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground">Sale Price</p>
                      <p className="text-sm font-semibold text-green-600">
                        {formatPrice(selectedProduct.salePrice)}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Attributes</p>
                  <div className="space-y-2">
                    <div className="flex gap-2 flex-wrap items-center">
                      <span className="text-xs text-muted-foreground">Sizes:</span>
                      {selectedProduct.sizes?.map(s => (
                        <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                    <div className="flex gap-2 flex-wrap items-center">
                      <span className="text-xs text-muted-foreground">Colors:</span>
                      {selectedProduct.colors?.map(c => (
                        <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                      ))}
                    </div>
                    <div className="flex gap-2 flex-wrap items-center">
                      <span className="text-xs text-muted-foreground">Moods:</span>
                      {selectedProduct.moods?.map(m => (
                        <Badge key={m} variant="outline" className="text-xs">{m}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setSelectedProduct(null)}
                >
                  Close
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    onEdit(selectedProduct);
                    setSelectedProduct(null);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
