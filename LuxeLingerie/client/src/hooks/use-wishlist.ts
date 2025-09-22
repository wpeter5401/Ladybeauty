import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Product } from "@shared/schema";

// Type definition that matches the actual database structure
interface WishlistItem {
  id: number;
  user_id: string;
  product_id: number;
  created_at: string;
}

type WishlistItemWithProduct = WishlistItem & { product: Product };

export function useWishlist() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Check authentication status with Supabase
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setIsAuthenticated(!!user);
        setUserId(user?.id || null);
      } catch (error) {
        console.error('Auth check error:', error);
        setIsAuthenticated(false);
        setUserId(null);
      }
    };
    
    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session?.user);
      setUserId(session?.user?.id || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Get wishlist items from Supabase
  const { data: wishlistItems = [], isLoading } = useQuery<WishlistItemWithProduct[]>({
    queryKey: ["wishlist", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      
      try {
        const { data, error } = await supabase
          .from('wishlist')
          .select(`
            *,
            product:products(*)
          `)
          .eq('user_id', userId);
        
        if (error) {
          console.error('Wishlist fetch error:', error);
          return [];
        }
        
        return data || [];
      } catch (error) {
        console.error('Wishlist fetch error:', error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Add to wishlist mutation
  const addToWishlistMutation = useMutation({
    mutationFn: async (productId: number) => {
      if (!userId) throw new Error("Authentication required");
      const { data, error } = await supabase
        .from('wishlist')
        .insert({ user_id: userId, product_id: productId })
        .select()
        .single();
      if (error) {
        // If it's a 409 conflict, treat as success (item already exists)
        if (error.code === '23505' || (error.message && error.message.toLowerCase().includes('duplicate'))) {
          return null;
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist", userId] });
    },
  });

  // Remove from wishlist mutation
  const removeFromWishlistMutation = useMutation({
    mutationFn: async (productId: number) => {
      if (!userId) throw new Error("Authentication required");
      
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist", userId] });
    },
  });

  // Helper functions
  const addToWishlist = async (productId: number) => {
    if (!isAuthenticated) {
      throw new Error("Authentication required");
    }
    return addToWishlistMutation.mutateAsync(productId);
  };

  const removeFromWishlist = async (productId: number) => {
    if (!isAuthenticated) {
      throw new Error("Authentication required");
    }
    return removeFromWishlistMutation.mutateAsync(productId);
  };

  const isInWishlist = (productId: number): boolean => {
    return wishlistItems.some(item => item.product_id === productId);
  };

  const toggleWishlist = async (productId: number) => {
    if (isInWishlist(productId)) {
      await removeFromWishlist(productId);
    } else {
      await addToWishlist(productId);
    }
  };

  return {
    wishlistItems: wishlistItems || [],
    wishlistProducts: wishlistItems?.map(item => item.product) || [],
    wishlistCount: wishlistItems?.length || 0,
    isLoading,
    isAuthenticated,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    isAddingToWishlist: addToWishlistMutation.isPending,
    isRemovingFromWishlist: removeFromWishlistMutation.isPending,
  };
}

// Hook for quick authentication via phone number (M-Pesa style)
export function usePhoneAuth() {
  const loginMutation = useMutation({
    mutationFn: async (phone: string) => {
      const response = await apiRequest("POST", "/api/auth/login", { phone });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  const login = async (phone: string) => {
    if (!phone.trim()) {
      throw new Error("Phone number is required");
    }
    
    // Ensure phone number starts with +254 for Kenya
    const formattedPhone = phone.startsWith("+254") 
      ? phone 
      : phone.startsWith("254") 
        ? `+${phone}` 
        : phone.startsWith("0") 
          ? `+254${phone.slice(1)}`
          : `+254${phone}`;
    
    return loginMutation.mutateAsync(formattedPhone);
  };

  return {
    login,
    isLoading: loginMutation.isPending,
    error: loginMutation.error,
  };
} 