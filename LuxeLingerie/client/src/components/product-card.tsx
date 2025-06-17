import { useState } from "react";
import { Heart, Eye, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@shared/schema";

interface ProductCardProps {
  product: Product;
  onQuickView: () => void;
  viewMode?: "grid" | "list";
}

export default function ProductCard({ product, onQuickView, viewMode = "grid" }: ProductCardProps) {
  const { toast } = useToast();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { addItem } = useCart();
  const [imageLoading, setImageLoading] = useState(true);

  const isWishlisted = isInWishlist(product.id);
  const currentPrice = product.salePrice || product.price;
  const originalPrice = product.price;
  const isOnSale = !!product.salePrice;

  const handleWishlistToggle = async () => {
    try {
      if (isWishlisted) {
        await removeFromWishlist(product.id);
        toast({ title: "Removed from wishlist" });
      } else {
        await addToWishlist(product.id);
        toast({ title: "Added to wishlist" });
      }
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Please login to manage your wishlist",
        variant: "destructive" 
      });
    }
  };

  const handleSendToBae = () => {
    const message = `Check out this beautiful ${product.name} from Lady Beauty! KSh ${currentPrice / 100} - ${window.location.origin}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    toast({ title: "Shared via WhatsApp!" });
  };

  if (viewMode === "list") {
    return (
      <div className="card-luxury flex flex-col md:flex-row overflow-hidden">
        <div className="md:w-1/3 relative">
          <img 
            src={product.images[0]} 
            alt={product.name}
            className="w-full h-64 md:h-full object-cover"
            onLoad={() => setImageLoading(false)}
          />
          {imageLoading && (
            <div className="absolute inset-0 bg-muted animate-pulse" />
          )}
          <div className="absolute top-4 right-4 flex flex-col space-y-2">
            <Button
              size="icon"
              variant="secondary"
              className="rounded-full"
              onClick={handleWishlistToggle}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="rounded-full"
              onClick={onQuickView}
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
          {isOnSale && (
            <div className="absolute bottom-4 right-4">
              <Badge className="bg-red-500">Sale</Badge>
            </div>
          )}
          {product.featured && (
            <div className="absolute bottom-4 left-4">
              <Badge className="bg-secondary">Featured</Badge>
            </div>
          )}
        </div>

        <div className="md:w-2/3 p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-lg font-medium text-foreground mb-2">{product.name}</h4>
            <p className="text-muted-foreground text-sm mb-4">{product.description}</p>

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-secondary text-xl">
                  KSh {currentPrice / 100}
                </span>
                {isOnSale && (
                  <span className="text-muted-foreground line-through text-sm">
                    KSh {originalPrice / 100}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {product.moods.map(mood => (
                <Badge key={mood} variant="secondary" className="mood-tag">
                  {mood}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex space-x-2">
            <Button 
              className="btn-primary flex-1"
              onClick={() => addItem(product)}
              disabled={!product.inStock}
            >
              {!product.inStock ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleSendToBae}
              className="flex items-center space-x-2"
            >
              <Share className="h-4 w-4" />
              <span>Send to Bae</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card-luxury group">
      <div className="relative overflow-hidden">
        <img 
          src={product.images[0]} 
          alt={product.name}
          className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-500"
          onLoad={() => setImageLoading(false)}
        />
        {imageLoading && (
          <div className="absolute inset-0 bg-muted animate-pulse" />
        )}

        <div className="absolute top-4 right-4 flex flex-col space-y-2">
          <Button
            size="icon"
            variant="secondary"
            className="rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleWishlistToggle}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={onQuickView}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>

        {isOnSale && (
          <div className="absolute bottom-4 right-4">
            <Badge className="bg-red-500">Sale</Badge>
          </div>
        )}
        {product.featured && !isOnSale && (
          <div className="absolute bottom-4 right-4">
            <Badge className="bg-secondary">Featured</Badge>
          </div>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Badge variant="destructive" className="text-lg px-4 py-2">Out of Stock</Badge>
          </div>
        )}
      </div>

      <div className="p-6">
        <h4 className="font-medium text-foreground mb-2">{product.name}</h4>
        <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{product.description}</p>

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-secondary text-lg">
              KSh {currentPrice / 100}
            </span>
            {isOnSale && (
              <span className="text-muted-foreground line-through text-sm">
                KSh {originalPrice / 100}
              </span>
            )}
          </div>
          <Button 
            size="sm"
            variant="outline" 
            onClick={handleSendToBae}
            className="text-xs"
          >
            Send to Bae
          </Button>
        </div>

        <div className="flex flex-wrap gap-1">
          {product.moods.slice(0, 2).map(mood => (
            <Badge key={mood} variant="secondary" className="mood-tag text-xs">
              {mood}
            </Badge>
          ))}
          {product.moods.length > 2 && (
            <Badge variant="secondary" className="mood-tag text-xs">
              +{product.moods.length - 2}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}