import { useState, useEffect } from "react";
import { Search, Heart, User, ShoppingBag, Home, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import { ProfileModal } from "./profile-modal";
import { useLocation } from "wouter";
import CartModal from './cart-modal';
import AIAssistant from './ai-assistant';
import { Crown } from 'lucide-react';
import MobileNavigation from "./mobile-navigation";
import { supabase } from "@/lib/supabaseClient";

interface HeaderProps {
  onSearchOpen?: () => void;
  onChatOpen?: () => void;
  onFilterOpen?: () => void;
}

export default function Header({ onSearchOpen, onChatOpen, onFilterOpen }: HeaderProps) {
  const { wishlistCount } = useWishlist();
  const { getTotalItems, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [, setLocation] = useLocation();
  const [supabaseHealthy, setSupabaseHealthy] = useState(true);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    (async () => {
      try {
        // Try to fetch a single product as a health check
        const { data, error } = await supabase.from('products').select('id').limit(1);
        if (error) throw error;
        setSupabaseHealthy(true);
      } catch (e) {
        setSupabaseHealthy(false);
      }
    })();
  }, []);

  return (
    <>
      {!supabaseHealthy && (
        <div className="w-full bg-red-600 text-white text-center py-2 z-50">
          Supabase backend is not running or unreachable. Please start Supabase.
        </div>
      )}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-primary/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Search & Filter Icons */}
            <div className="flex items-center space-x-2">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={onSearchOpen}
                className="text-foreground hover:text-secondary"
                title="Search"
              >
                <Search className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onFilterOpen}
                className="text-foreground hover:text-secondary"
                title="Filter"
              >
                <Filter className="h-5 w-5" />
              </Button>
            </div>
            {/* Logo */}
            <div className="flex-1 flex justify-center">
              <h1 className="text-display text-2xl font-semibold text-foreground tracking-wide cursor-pointer" onClick={() => setLocation('/')}>LADY BEAUTY</h1>
            </div>
            {/* User Actions */}
            <div className="flex items-center space-x-4">
              {/* Desktop Navigation */}
              <div className="hidden lg:flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setLocation('/')}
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
                  onClick={() => setLocation('/wishlist')}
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
                  onClick={() => setCartOpen(true)}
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
                  onClick={() => setProfileModalOpen(true)}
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

      <ProfileModal 
        open={profileModalOpen} 
        onClose={() => setProfileModalOpen(false)} 
      />
      <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
      {/* Add mobile navigation for screens below lg */}
      <div className="block lg:hidden">
        <MobileNavigation onSearchOpen={onSearchOpen || (() => {})} />
      </div>
    </>
  );
}