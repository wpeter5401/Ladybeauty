import { Home, Search, ShoppingBag, Heart, Crown, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { useLocation } from "wouter";
import OrderTrackingModal from "./order-tracking-modal";
import { useState, useEffect } from "react";
import CartModal from './cart-modal';
import { supabase } from "@/lib/supabaseClient";

interface MobileNavigationProps {
  onSearchOpen: () => void;
}

function MobileNavigation({ onSearchOpen }: MobileNavigationProps) {
  const { items = [] } = useCart();
  const { guestWishlist = [] } = useWishlist();
  const [location, setLocation] = useLocation();
  const [orderTrackingOpen, setOrderTrackingOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [uncompletedOrdersCount, setUncompletedOrdersCount] = useState(0);

  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();
          const isAdminUser = profile?.is_admin ?? false;
          setIsAdmin(isAdminUser);
        } else {
          setIsAdmin(false);
        }
      } catch (e: any) {
        // Ignore AbortError (caused by React StrictMode unmounting)
        if (e?.name === 'AbortError') return;
        console.error('[MobileNavigation] Admin check error:', e);
        setIsAdmin(false);
      }
    };

    checkAdminStatus();

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('is_admin')
            .eq('id', session.user.id)
            .single();
          const isAdminUser = profile?.is_admin ?? false;
          setIsAdmin(isAdminUser);
        } catch (e: any) {
          if (e?.name !== 'AbortError') {
            console.error('[MobileNavigation] Profile fetch error:', e);
          }
        }
      } else {
        setIsAdmin(false);
      }
    });

    return () => subscription?.unsubscribe();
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

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleWishlistClick = () => {
    setLocation('/wishlist');
  };

  const handleTrackingClick = () => {
    setOrderTrackingOpen(true);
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
            className={`flex flex-col items-center gap-1 transition-all duration-200 ${
              location === '/' 
                ? 'text-secondary font-semibold' 
                : 'text-muted-foreground hover:text-secondary'
            }`}
            onClick={() => setLocation('/')}
          >
            <Home className="h-5 w-5" />
            <span className="text-xs">Home</span>
            {location === '/' && (
              <span className="w-1 h-1 bg-secondary rounded-full"></span>
            )}
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1 text-muted-foreground hover:text-secondary" 
            onClick={onSearchOpen}
          >
            <Search className="h-5 w-5" />
            <span className="text-xs">Search</span>
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className={`flex flex-col items-center gap-1 relative transition-all duration-200 ${
              location === '/wishlist'
                ? 'text-secondary font-semibold'
                : 'text-muted-foreground hover:text-secondary'
            }`}
            onClick={handleWishlistClick}
          >
            <Heart className="h-5 w-5" />
            <span className="text-xs">Wishlist</span>
            {location === '/wishlist' && (
              <span className="w-1 h-1 bg-secondary rounded-full absolute -bottom-0.5"></span>
            )}
            {guestWishlist.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs">
                {guestWishlist.length}
              </Badge>
            )}
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1 text-muted-foreground hover:text-secondary relative"
            onClick={handleTrackingClick}
          >
            <PackageSearch className="h-5 w-5" />
            <span className="text-xs">Track</span>
            {uncompletedOrdersCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs">
                {uncompletedOrdersCount}
              </Badge>
            )}
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className="flex flex-col items-center gap-1 relative text-muted-foreground hover:text-secondary" 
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

          {isAdmin && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-secondary"
              onClick={() => setLocation('/admin')}
              title="Admin Dashboard"
            >
              <Crown className="h-5 w-5" />
              <span className="text-xs">Admin</span>
            </Button>
          )}
        </div>
      </div>

      <OrderTrackingModal 
        open={orderTrackingOpen} 
        onClose={() => setOrderTrackingOpen(false)} 
      />
      <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

export default MobileNavigation;