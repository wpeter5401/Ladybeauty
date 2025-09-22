import { useState, useRef, useEffect } from "react";
import { Heart, Eye, Share, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@shared/schema";
import { useIsMobile } from '@/hooks/use-mobile';

type ProductWithInStock = Product & { in_stock: boolean };

interface ProductCardProps {
  product: ProductWithInStock;
  onQuickView: () => void;
  viewMode?: "grid" | "list";
}

export default function ProductCard({ product, onQuickView, viewMode = "grid" }: ProductCardProps) {
  const { toast } = useToast();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { addItem } = useCart();
  const isMobile = useIsMobile();
  const images = product.images?.length ? product.images : ['/placeholder.jpg'];
  const [currentImage, setCurrentImage] = useState(() => Math.floor(Math.random() * images.length));
  const touchStartX = useRef<number | null>(null);
  const [settings, setSettings] = useState<any>(null);

  const isWishlisted = isInWishlist(product.id);
  const currentPrice = product.salePrice || product.price;
  const originalPrice = product.price;
  const isOnSale = !!product.salePrice;

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) throw new Error("Failed to fetch settings");
        const data = await res.json();
        setSettings(data);
      } catch (err) {
        setSettings(null);
      }
    }
    fetchSettings();
  }, []);

  const whatsappNumber = settings?.whatsappNumber?.replace(/^\+/, "") || "254700000000";
  const adminWhatsappLink = `https://wa.me/${whatsappNumber}`;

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
    const message = `Check out this beautiful ${product.name} from Lady Beauty! KSh ${currentPrice} - ${window.location.origin}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    toast({ title: "Shared via WhatsApp!" });
  };

  // Image slider logic
  const goToImage = (idx: number) => setCurrentImage((idx + images.length) % images.length);
  const handlePrev = (e?: React.MouseEvent) => { e?.stopPropagation(); goToImage(currentImage - 1); };
  const handleNext = (e?: React.MouseEvent) => { e?.stopPropagation(); goToImage(currentImage + 1); };

  // Touch events for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handlePrev();
      else handleNext();
    }
    touchStartX.current = null;
  };

  // Responsive/compact card for grid/masonry
  return (
    <div className="card-luxury group p-2 sm:p-4 rounded-lg shadow-md bg-white flex flex-col">
      <div 
        className="relative overflow-hidden w-full"
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
      >
        <img
          src={images[currentImage]}
          alt={`${product.name} image ${currentImage + 1}`}
          className="w-full aspect-[3/4] object-cover rounded-lg"
          style={{ display: 'block' }}
        />
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex space-x-1 z-10">
            {images.map((_, idx) => (
              <button
                key={idx}
                className={`w-2 h-2 rounded-full ${currentImage === idx ? 'bg-secondary' : 'bg-muted-foreground/50'} border border-white`}
                onClick={e => { e.stopPropagation(); goToImage(idx); }}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        )}
        {!isMobile && images.length > 1 && (
          <>
            <button className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/70 rounded-full p-1 opacity-0 group-hover:opacity-100 transition" onClick={handlePrev} aria-label="Previous image">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/70 rounded-full p-1 opacity-0 group-hover:opacity-100 transition" onClick={handleNext} aria-label="Next image">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      <div className="flex flex-col gap-1 mt-2 px-1 sm:px-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-xs sm:text-base truncate max-w-[70%]">{product.name}</span>
          {product.featured && <Badge className="ml-1 px-1 py-0 text-[10px] sm:text-xs">Featured</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm sm:text-lg text-secondary">
            KSh {currentPrice}
          </span>
          {isOnSale && (
            <span className="text-muted-foreground line-through text-xs sm:text-sm">
              KSh {originalPrice}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {product.moods.slice(0, 2).map(mood => (
            <Badge key={mood} variant="secondary" className="text-[10px] sm:text-xs px-1 py-0">{mood}</Badge>
          ))}
        </div>
        <div className="flex items-center gap-1 mt-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={handleWishlistToggle}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={onQuickView}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={handleSendToBae}
          >
            <Share className="h-4 w-4" />
          </Button>
          <span className={`ml-auto text-xs ${product.in_stock ? 'text-green-600' : 'text-red-500'}`}>{product.in_stock ? "In Stock" : "Out of Stock"}</span>
        </div>
      </div>
    </div>
  );
}