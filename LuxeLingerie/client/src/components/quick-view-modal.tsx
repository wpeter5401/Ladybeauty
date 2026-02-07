import { useState, useEffect } from "react";
import { Heart, Share, Star, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import CashierChatModal from "./cashier-chat-modal";
import { Product } from "@shared/schema";
import { buildProductShareLink, buildProductShareMessage, setShareMeta, shareProduct, toAbsoluteUrl } from "@/lib/share";

// If Product is imported from @shared/schema and does not include in_stock, add a local type:
type ProductWithInStock = Product & { in_stock: boolean };

interface QuickViewModalProps {
  product: ProductWithInStock | null;
  open: boolean;
  onClose: () => void;
  onChatOpen?: () => void;
}

export default function QuickViewModal({ product, open, onClose, onChatOpen }: QuickViewModalProps) {
  const isMobile = useIsMobile();
  const { addItem } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { toast } = useToast();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [settings, setSettings] = useState<any>(null);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings");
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

  if (!product) return null;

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
        description: "We couldn't update your wishlist. Please try again.",
        variant: "destructive" 
      });
    }
  };

  const handleSendToBae = () => {
    const productUrl = buildProductShareLink(product);
    const imageUrl = toAbsoluteUrl(product.images?.[0] || "/placeholder.jpg");
    const message = buildProductShareMessage(product.name, currentPrice, productUrl, imageUrl);

    setShareMeta({
      title: `${product.name} | Lady Beauty`,
      description: product.description || "Luxury lingerie from Lady Beauty.",
      url: productUrl,
      imageUrl,
      type: "product",
    });

    shareProduct({
      title: `${product.name} | Lady Beauty`,
      text: message,
      url: productUrl,
      imageUrl,
    });

    toast({ title: "Share ready", description: "Your product link and image are ready to send." });
  };

  const handleAddToCart = () => {
    if (!selectedSize) {
      toast({
        title: "Please select a size",
        variant: "destructive",
      });
      return;
    }

    if (!selectedColor) {
      toast({
        title: "Please select a color", 
        variant: "destructive",
      });
      return;
    }

    addItem(product, selectedSize, selectedColor);

    toast({
      title: "Added to cart! 🛍️",
      description: `${product.name} in ${selectedSize}, ${selectedColor}`,
    });

    // Auto-close modal after 2 seconds
        setTimeout(() => {
          onClose();
        }, 2000);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className={
          isMobile
            ? "w-[95vw] h-[92dvh] max-w-none max-h-[92dvh] rounded-xl p-0 flex flex-col"
            : "w-[95vw] max-h-[90vh] max-w-3xl lg:max-w-4xl flex flex-col p-0"
        }
        onInteractOutside={(event) => {
          if (chatOpen) {
            event.preventDefault();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (chatOpen) {
            event.preventDefault();
          }
        }}
      >
        <DialogTitle className="sr-only">Product Quick View</DialogTitle>

        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
          <h3 className="text-display text-xl sm:text-2xl font-semibold text-foreground">Quick View</h3>
        </div>

        <ScrollArea className={isMobile ? "flex-1" : "flex-1 overflow-hidden"}>
          <div className="px-4 pb-6 sm:px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Product Images */}
            <div className="space-y-4">
              <div className="aspect-square overflow-hidden rounded-xl">
                <img 
                  src={product.images[selectedImage]} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {product.images.length > 1 && (
                <div className="flex space-x-2 overflow-x-auto pb-1">
                  {product.images.map((image, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                        selectedImage === index ? 'border-primary' : 'border-border'
                      }`}
                    >
                      <img 
                        src={image} 
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="space-y-6">
              <div>
                <h4 className="text-display text-3xl font-semibold text-foreground mb-2">
                  {product.name}
                </h4>
                <p className="text-muted-foreground mb-4">{product.description}</p>

                <div className="flex items-center space-x-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-3xl text-secondary">
                      KSh {currentPrice}
                    </span>
                    {isOnSale && (
                      <span className="text-muted-foreground line-through text-xl">
                        KSh {originalPrice}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="flex text-yellow-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-muted-foreground text-sm">(24 reviews)</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-6">
                  {product.moods.map(mood => (
                    <Badge key={mood} variant="secondary" className="mood-tag">
                      {mood}
                    </Badge>
                  ))}
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-semibold ${product.in_stock ? 'text-green-600' : 'text-red-500'}`}>{product.in_stock ? 'In Stock' : 'Out of Stock'}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-2 flex items-center gap-1"
                    onClick={() => setChatOpen(true)}
                  >
                    <MessageCircle className="h-4 w-4" /> Chat with Mrs.L
                  </Button>
                </div>
              </div>

              {/* Size Selection */}
              <div>
                <h5 className="font-medium mb-3 text-foreground">Size</h5>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {product.sizes.map(size => (
                    <Button
                      key={size}
                      type="button"
                      variant={selectedSize === size ? "default" : "outline"}
                      className={`size-selector ${selectedSize === size ? 'active' : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Color Selection */}
              <div>
                <h5 className="font-medium mb-3 text-foreground">Color</h5>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map(color => (
                    <button
                      key={color}
                      type="button"
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 transition-all ${
                        selectedColor === color 
                          ? 'border-secondary scale-105 shadow-sm'
                          : 'border-gray-300'
                      } hover:border-gray-500`}
                      style={{ backgroundColor: color }}
                      onClick={() => setSelectedColor(color)}
                    />
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-4">
                <Button 
                  className="w-full btn-secondary py-4 text-lg"
                  onClick={handleAddToCart}
                  disabled={!product.in_stock}
                >
                  {!product.in_stock ? "Out of Stock" : `Add to Cart - KSh ${currentPrice}`}
                </Button>

                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline"
                    className="btn-outline"
                    onClick={handleWishlistToggle}
                  >
                    <Heart className={`h-4 w-4 mr-2 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                    {isWishlisted ? "Wishlisted" : "Wishlist"}
                  </Button>
                  <Button 
                    variant="outline"
                    className="btn-outline"
                    onClick={handleSendToBae}
                  >
                    <Share className="h-4 w-4 mr-2" />
                    Send to Bae
                  </Button>
                </div>
              </div>
            </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>

      {/* Cashier Chat Modal - nested inside quick view */}
      <CashierChatModal
        product={product}
        open={chatOpen && open}
        onClose={() => setChatOpen(false)}
        selectedSize={selectedSize}
        selectedColor={selectedColor}
      />
    </>
  );
}