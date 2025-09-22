import { Home, Search, ShoppingBag, Heart, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { Link, useLocation } from "wouter";
import { ProfileModal } from "./profile-modal";
import { useState } from "react";
import CartModal from './cart-modal';

interface MobileNavigationProps {
  onSearchOpen: () => void;
}

function MobileNavigation({ onSearchOpen }: MobileNavigationProps) {
  const { items = [], toggleCart } = useCart();
  const { wishlistItems = [] } = useWishlist();
  const [location, setLocation] = useLocation();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleWishlistClick = () => {
    setLocation('/wishlist');
  };

  const handleProfileClick = () => {
    setProfileModalOpen(true);
  };

  const handleCartClick = () => {
    setCartOpen(true);
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 lg:hidden">
        <div className="flex items-center justify-around py-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className={`flex flex-col items-center gap-1 ${location === '/' ? 'text-pink-600' : ''}`}
            onClick={() => setLocation('/')}
          >
            <Home className="h-5 w-5" />
            <span className="text-xs">Home</span>
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1" 
            onClick={onSearchOpen}
          >
            <Search className="h-5 w-5" />
            <span className="text-xs">Search</span>
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1 relative"
            onClick={handleWishlistClick}
          >
            <Heart className="h-5 w-5" />
            <span className="text-xs">Wishlist</span>
            {wishlistItems?.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs">
                {wishlistItems.length}
              </Badge>
            )}
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1"
            onClick={handleProfileClick}
          >
            <User className="h-5 w-5" />
            <span className="text-xs">Profile</span>
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1 relative" 
            onClick={handleCartClick}
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="text-xs">Cart</span>
            {totalItems > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs">
                {totalItems}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      <ProfileModal 
        open={profileModalOpen} 
        onClose={() => setProfileModalOpen(false)} 
      />
      <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

export default MobileNavigation;