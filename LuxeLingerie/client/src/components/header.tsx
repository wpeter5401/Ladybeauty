import { useState, useEffect } from "react";
import { Search, Heart, ShoppingBag, Home, Filter, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import OrderTrackingModal from "./order-tracking-modal";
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
  const [orderTrackingOpen, setOrderTrackingOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const [supabaseHealthy, setSupabaseHealthy] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [uncompletedOrdersCount, setUncompletedOrdersCount] = useState(0);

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

  useEffect(() => {
    const fetchUncompletedOrders = async () => {
      try {
        const phone = typeof window !== "undefined" ? localStorage.getItem("lb_last_order_phone") : null;
        if (!phone) {
          setUncompletedOrdersCount(0);
          return;
        }

        const res = await fetch("/api/orders/guest-list", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone }),
        });

        if (!res.ok) {
          setUncompletedOrdersCount(0);
          return;
        }

        const data = await res.json();
        const orders = (data?.orders || []) as Array<{ status?: string }>;
        const count = orders.filter((order) => {
          const status = (order.status || "pending").toLowerCase();
          return !["delivered", "completed", "cancelled"].includes(status);
        }).length;
        setUncompletedOrdersCount(count);
      } catch {
        setUncompletedOrdersCount(0);
      }
    };

    fetchUncompletedOrders();
    const handleOrdersUpdated = () => fetchUncompletedOrders();
    window.addEventListener("lb:orders-updated", handleOrdersUpdated);
    return () => window.removeEventListener("lb:orders-updated", handleOrdersUpdated);
  }, []);

  // Check admin status whenever auth state changes
  useEffect(() => {
    let mounted = true;
    
    const checkAdminStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!mounted) return;
        
        if (user) {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();
          if (mounted) {
            const isAdminUser = profile?.is_admin ?? false;
            setIsAdmin(isAdminUser);
            console.log('[Header] Admin check:', { userId: user.id, isAdmin: isAdminUser });
          }
        } else {
          if (mounted) setIsAdmin(false);
        }
      } catch (e: any) {
        // Ignore AbortError (caused by React StrictMode unmounting)
        if (e?.name === 'AbortError') return;
        console.error('[Header] Admin check error:', e);
        if (mounted) setIsAdmin(false);
      }
    };

    checkAdminStatus();

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      console.log('[Header] Auth state changed:', { event, userId: session?.user?.id });
      if (session?.user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('is_admin')
          .eq('id', session.user.id)
          .single();
        if (mounted) {
          const isAdminUser = profile?.is_admin ?? false;
          setIsAdmin(isAdminUser);
          console.log('[Header] Updated admin status:', isAdminUser);
        }
      } else {
        if (mounted) setIsAdmin(false);
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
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
                  className={`transition-all duration-200 relative ${
                    location === '/'
                      ? 'text-secondary font-semibold'
                      : 'text-muted-foreground hover:text-secondary'
                  }`}
                  title="Home"
                >
                  <Home className="h-5 w-5" />
                  {location === '/' && (
                    <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-secondary rounded-full"></span>
                  )}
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
                  className={`transition-all duration-200 relative ${
                    location === '/wishlist'
                      ? 'text-secondary font-semibold'
                      : 'text-muted-foreground hover:text-secondary'
                  }`}
                  title="Wishlist"
                >
                  <Heart className="h-5 w-5" />
                  {location === '/wishlist' && (
                    <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-secondary rounded-full"></span>
                  )}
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
                  onClick={() => setOrderTrackingOpen(true)}
                  className="text-muted-foreground hover:text-secondary relative"
                  title="Track Order"
                >
                  <PackageSearch className="h-5 w-5" />
                  {uncompletedOrdersCount > 0 && (
                    <div className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {uncompletedOrdersCount}
                    </div>
                  )}
                </Button>

                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setLocation('/admin')}
                    className="text-muted-foreground hover:text-secondary"
                    title="Admin Dashboard"
                  >
                    <Crown className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <OrderTrackingModal 
        open={orderTrackingOpen} 
        onClose={() => setOrderTrackingOpen(false)} 
      />
      <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
      {/* Add mobile navigation for screens below lg */}
      <div className="block lg:hidden">
        <MobileNavigation onSearchOpen={onSearchOpen || (() => {})} />
      </div>
    </>
  );
}