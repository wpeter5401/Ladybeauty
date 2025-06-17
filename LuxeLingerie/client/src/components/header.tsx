import { useState } from "react";
import { Search, Heart, User, ShoppingBag, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";

interface HeaderProps {
  onSearchOpen?: () => void;
  onChatOpen?: () => void;
}

export default function Header({ onSearchOpen, onChatOpen }: HeaderProps) {
  const { wishlistCount } = useWishlist();
  const { getTotalItems, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-primary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Search Icon */}
          <Button 
            variant="ghost" 
            size="icon"
            onClick={onSearchOpen}
            className="text-foreground hover:text-secondary"
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Logo */}
          <div className="flex-1 flex justify-center">
            <h1 className="text-display text-2xl font-semibold text-foreground tracking-wide">
              LADY BEAUTY
            </h1>
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={scrollToTop}
              className="text-muted-foreground hover:text-secondary"
              title="Home"
            >
              <Home className="h-5 w-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={onSearchOpen}
              className="text-muted-foreground hover:text-secondary"
              title="Search"
            >
              <Search className="h-5 w-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={scrollToProducts}
              className="text-muted-foreground hover:text-secondary relative"
              title="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <div className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {wishlistCount}
                </div>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={openCart}
              className="text-muted-foreground hover:text-secondary relative"
              title="Cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {getTotalItems() > 0 && (
                <div className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {getTotalItems()}
                </div>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-secondary"
              title="Profile"
            >
              <User className="h-5 w-5" />
            </Button>
          </div>
          </div>
        </div>
      </div>
    </header>
  );
}